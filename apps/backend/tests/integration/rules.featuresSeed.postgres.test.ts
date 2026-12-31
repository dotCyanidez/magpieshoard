import type { ClassDto } from '@magpies-hoard/domain';
import type { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AppDb } from '../../src/db/client.js';
import { initializeDatabase, seedDatabase } from '../../src/db/migrate.js';
import { JsonRulesRepository } from '../../src/repositories/rulesRepository.js';

/**
 * Spec 004 FR-007 — `seedDatabase` upserts `features` rows by `index` so an existing
 * database picks up corrected levels/texts (e.g. evoker-sculpt-spells -> level 6)
 * without duplicating rows. Gated on DATABASE_URL like characters.postgres.test.ts.
 */

const DATABASE_URL = process.env.DATABASE_URL;

interface FeatureRow {
  index: string;
  name: string;
  class_index: string | null;
  level: number;
  recharge: string;
  max_uses: number | null;
  summary: string;
}

interface ExpectedFeatureRow {
  index: string;
  name: string;
  classIndex: string;
  level: number;
  recharge: string;
  maxUses: number | null;
  summary: string;
}

const CORRUPTED_IDS = ['evoker-sculpt-spells', 'fighter-second-wind'] as const;

function expectedClassFeatureRows(classList: readonly ClassDto[]): ExpectedFeatureRow[] {
  return classList.flatMap((c) => [
    ...c.features.map((f) => ({
      index: f.id,
      name: f.name,
      classIndex: c.id,
      level: f.levelRequired ?? 1,
      recharge: f.recharge ?? 'passive',
      maxUses: f.maxUses ?? null,
      summary: f.summary,
    })),
    ...c.subclasses.flatMap((sc) =>
      sc.features.map((f) => ({
        index: f.id,
        name: f.name,
        classIndex: c.id,
        level: f.levelRequired ?? sc.unlockLevel,
        recharge: f.recharge ?? 'passive',
        maxUses: f.maxUses ?? null,
        summary: f.summary,
      })),
    ),
  ]);
}

async function countFeatures(pool: Pool): Promise<number> {
  const res = await pool.query<{ count: string }>('SELECT count(*)::text AS count FROM features');
  return Number(res.rows[0]!.count);
}

async function readFeature(pool: Pool, index: string): Promise<FeatureRow | undefined> {
  const res = await pool.query<FeatureRow>(
    'SELECT index, name, class_index, level, recharge, max_uses, summary FROM features WHERE index = $1',
    [index],
  );
  return res.rows[0];
}

describe.skipIf(!DATABASE_URL)('Spec 004 FR-007 — features seed upsert (PostgreSQL)', () => {
  const rulesRepo = new JsonRulesRepository();
  let db: AppDb;
  let pool: Pool;
  let expected: ExpectedFeatureRow[] = [];
  const originalRows = new Map<string, FeatureRow>();
  let countAfterFirstSeed = 0;
  let countAfterSecondSeed = 0;

  beforeAll(async () => {
    const init = await initializeDatabase(DATABASE_URL!, { rulesRepo });
    db = init.db;
    pool = init.pool;
    expected = expectedClassFeatureRows(await rulesRepo.findClasses());

    for (const id of CORRUPTED_IDS) {
      const row = await readFeature(pool, id);
      if (row) originalRows.set(id, row);
    }

    countAfterFirstSeed = await countFeatures(pool);

    // Simulate a database seeded from an older classes.json.
    await pool.query(
      "UPDATE features SET level = 3, summary = 'stale' WHERE index = 'evoker-sculpt-spells'",
    );
    await pool.query(
      "UPDATE features SET name = 'Stale Name', class_index = 'wizard', level = 7, recharge = 'long_rest', max_uses = 9, summary = 'stale' WHERE index = 'fighter-second-wind'",
    );

    await seedDatabase(db, rulesRepo);
    countAfterSecondSeed = await countFeatures(pool);
  });

  afterAll(async () => {
    if (!pool) return;
    try {
      // Never leave the shared dev database corrupted, even when the upsert is missing.
      for (const [id, row] of originalRows) {
        const current = await readFeature(pool, id);
        if (current?.summary === 'stale') {
          await pool.query(
            'UPDATE features SET name = $2, class_index = $3, level = $4, recharge = $5, max_uses = $6, summary = $7 WHERE index = $1',
            [id, row.name, row.class_index, row.level, row.recharge, row.max_uses, row.summary],
          );
        }
      }
    } finally {
      await pool.end();
    }
  });

  it('re-seeding restores the JSON level and summary of a stale row (evoker-sculpt-spells -> 6)', async () => {
    const json = expected.find((r) => r.index === 'evoker-sculpt-spells');
    expect(json).toBeDefined();
    const row = await readFeature(pool, 'evoker-sculpt-spells');
    expect(row).toBeDefined();
    expect(row!.level).toBe(6);
    expect(row!.level).toBe(json!.level);
    expect(row!.summary).toBe(json!.summary);
    expect(row!.name).toBe(json!.name);
    expect(row!.class_index).toBe('wizard');
  });

  it('re-seeding updates name, class_index, level, recharge and max_uses of an existing row', async () => {
    const json = expected.find((r) => r.index === 'fighter-second-wind');
    expect(json).toBeDefined();
    const row = await readFeature(pool, 'fighter-second-wind');
    expect(row).toEqual({
      index: 'fighter-second-wind',
      name: json!.name,
      class_index: 'fighter',
      level: json!.level,
      recharge: json!.recharge,
      max_uses: json!.maxUses,
      summary: json!.summary,
    });
  });

  it('re-seeding is idempotent: the features row count does not change', () => {
    expect(countAfterFirstSeed).toBeGreaterThan(0);
    expect(countAfterSecondSeed).toBe(countAfterFirstSeed);
  });

  it('every class and subclass feature from classes.json exists exactly once and matches the JSON', async () => {
    const ids = expected.map((r) => r.index);
    const res = await pool.query<FeatureRow>(
      'SELECT index, name, class_index, level, recharge, max_uses, summary FROM features WHERE index = ANY($1::varchar[])',
      [ids],
    );
    expect(res.rows).toHaveLength(new Set(ids).size);

    const byIndex = new Map(res.rows.map((r) => [r.index, r]));
    const mismatches: string[] = [];
    for (const exp of expected) {
      const row = byIndex.get(exp.index);
      if (!row) {
        mismatches.push(`${exp.index}: missing`);
        continue;
      }
      if (row.name !== exp.name) mismatches.push(`${exp.index}: name`);
      if (row.class_index !== exp.classIndex) mismatches.push(`${exp.index}: class_index`);
      if (row.level !== exp.level) mismatches.push(`${exp.index}: level ${row.level}`);
      if (row.recharge !== exp.recharge) mismatches.push(`${exp.index}: recharge`);
      if (row.max_uses !== exp.maxUses) mismatches.push(`${exp.index}: max_uses`);
      if (row.summary !== exp.summary) mismatches.push(`${exp.index}: summary`);
    }
    expect(mismatches).toEqual([]);
  });

  it('a third seeding still changes nothing (stable upsert)', async () => {
    await seedDatabase(db, rulesRepo);
    expect(await countFeatures(pool)).toBe(countAfterFirstSeed);
    const row = await readFeature(pool, 'evoker-sculpt-spells');
    expect(row?.level).toBe(6);
  });
});
