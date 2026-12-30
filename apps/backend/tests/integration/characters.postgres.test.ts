import crypto from 'node:crypto';
import type { Express } from 'express';
import type { Pool } from 'pg';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { initializeDatabase } from '../../src/db/migrate.js';
import { PgCharacterRepository } from '../../src/repositories/characterRepository.js';
import { JsonRulesRepository } from '../../src/repositories/rulesRepository.js';
import { PgUserRepository } from '../../src/repositories/userRepository.js';

const DATABASE_URL = process.env.DATABASE_URL;
const DEMO_EMAIL = 'rowan.demo@magpieshoard.local';
const DEMO_PASSWORD = 'RowanDemo123!';
const ROWAN_CHARACTER_ID = '00000000-0000-4000-8000-000000000001';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}@magpies-hoard.test`;
}

function makePayload(overrides: Record<string, unknown> = {}) {
  return {
    name: 'PostgreSQL Paladin',
    speciesId: 'human',
    classId: 'paladin',
    level: 5,
    backgroundId: 'soldier',
    choices: {
      speciesChoices: { 'human-skill': ['perception', 'perception'] },
      classChoices: { 'paladin-skill': ['persuasion'] },
      backgroundChoices: { 'soldier-ability-bonus': ['str-2-con-1'] },
      subclassId: 'oath-of-devotion',
    },
    abilityScores: {
      STR: { base: 15, bonus: 2, otherModifier: 0, overrideScore: null },
      DEX: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
      CON: { base: 14, bonus: 1, otherModifier: 0, overrideScore: null },
      INT: { base: 8, bonus: 0, otherModifier: 0, overrideScore: null },
      WIS: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
      CHA: { base: 14, bonus: 0, otherModifier: 0, overrideScore: null },
    },
    story: {
      useAlignment: true,
      alignment: 'LG',
      hair: 'Silver',
      skin: 'Olive',
      eyes: 'Amber',
      height: '6\'0"',
      age: '31',
      gender: 'Female',
      backstory: 'Sworn protector of the northern archive.',
    },
    equipment: [
      {
        itemId: 'chain-mail',
        name: 'Chain Mail',
        quantity: 1,
        equipped: true,
        category: 'armor',
        weightLb: 55,
      },
      {
        itemId: 'shield',
        name: 'Shield',
        quantity: 1,
        equipped: true,
        category: 'shield',
        weightLb: 6,
      },
      {
        itemId: 'dart',
        name: 'Dart',
        quantity: 2,
        equipped: false,
        category: 'weapon',
        weightLb: 0.25,
      },
      {
        itemId: 'dart',
        name: 'Dart',
        quantity: 2,
        equipped: false,
        category: 'weapon',
        weightLb: 0.25,
      },
    ],
    spells: {
      knownSpellIds: ['bless', 'bless'],
      preparedSpellIds: ['cure-wounds'],
    },
    creatures: [
      {
        monsterId: 'riding-horse',
        name: 'Riding Horse',
        role: 'companion',
        size: 'Large',
        creatureType: 'Beast',
        armorClass: 11,
        hitPoints: 13,
        speed: '60 ft.',
        challengeRating: '1/4',
        isFavorite: false,
      },
    ],
    ...overrides,
  };
}

describe.skipIf(!DATABASE_URL)('PostgreSQL 16 — 3NF Migration, Persistence & Ownership E2E', () => {
  let app: Express;
  let pool: Pool;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'pg-integration-test-secret';
    const rulesRepo = new JsonRulesRepository();
    const first = await initializeDatabase(DATABASE_URL!, { seedDemo: true, rulesRepo });
    await first.pool.end();

    // Verify idempotent re-initialization
    const second = await initializeDatabase(DATABASE_URL!, { seedDemo: true, rulesRepo });
    pool = second.pool;

    app = createApp({
      userRepo: new PgUserRepository(second.db),
      characterRepo: new PgCharacterRepository(second.db),
      rulesRepo,
    });
  });

  afterAll(async () => {
    if (pool) {
      await pool.end();
    }
  });

  it('hydrates seeded demo user and Rowan Halstead from PostgreSQL 3NF tables', async () => {
    const demoAgent = request.agent(app);
    const loginRes = await demoAgent
      .post('/api/auth/login')
      .send({ email: DEMO_EMAIL, password: DEMO_PASSWORD });
    expect(loginRes.status).toBe(200);

    const listRes = await demoAgent.get('/api/characters');
    expect(listRes.status).toBe(200);
    expect(listRes.body.some((c: { id: string }) => c.id === ROWAN_CHARACTER_ID)).toBe(true);

    const detailRes = await demoAgent.get(`/api/characters/${ROWAN_CHARACTER_ID}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body).toMatchObject({
      id: ROWAN_CHARACTER_ID,
      name: 'Rowan Halstead',
      level: 1,
    });
    expect(detailRes.body.equipment.length).toBeGreaterThanOrEqual(5);
    expect(detailRes.body.creatures.length).toBeGreaterThanOrEqual(2);
  });

  it('validates FK references (400), deduplicates equipment/choices, persists live-state & rest, and enforces ownership', async () => {
    const owner = request.agent(app);
    const intruder = request.agent(app);

    await owner.post('/api/auth/register').send({
      email: uniqueEmail('pg-owner'),
      password: 'HoardPassword123!',
      displayName: 'PG Owner',
    });
    await intruder.post('/api/auth/register').send({
      email: uniqueEmail('pg-intruder'),
      password: 'HoardPassword123!',
      displayName: 'PG Intruder',
    });

    // Invalid subclassId returns 400 (never Postgres 500 FK crash)
    const badSubclassRes = await owner.post('/api/characters').send(
      makePayload({
        choices: {
          speciesChoices: {},
          classChoices: {},
          backgroundChoices: {},
          subclassId: 'not-a-paladin-subclass',
        },
      }),
    );
    expect(badSubclassRes.status).toBe(400);

    // Invalid creature monsterId returns 400 (never Postgres 500 FK crash)
    const badCreatureRes = await owner.post('/api/characters').send(
      makePayload({
        creatures: [
          {
            monsterId: 'unknown-monster-id',
            name: 'Ghost',
            role: 'familiar',
            size: 'Tiny',
            creatureType: 'Undead',
            armorClass: 11,
            hitPoints: 1,
            speed: '30 ft.',
            challengeRating: '0',
            isFavorite: false,
          },
        ],
      }),
    );
    expect(badCreatureRes.status).toBe(400);

    // Create with duplicate choices, duplicate fractional-weight darts, subclass, and creature
    const createRes = await owner.post('/api/characters').send(makePayload());
    expect(createRes.status).toBe(201);
    const charId: string = createRes.body.id;

    expect(createRes.body.choices.speciesChoices['human-skill']).toEqual(['perception']);
    expect(createRes.body.choices.subclassId).toBe('oath-of-devotion');
    expect(createRes.body.spells).toEqual({
      knownSpellIds: ['bless', 'cure-wounds'],
      preparedSpellIds: ['cure-wounds'],
    });
    const dart = createRes.body.equipment.find((e: { itemId: string }) => e.itemId === 'dart');
    expect(dart).toMatchObject({ itemId: 'dart', quantity: 4, weightLb: 0.25 });
    expect(createRes.body.derived.totalWeightLb).toBe(62); // 55 + 6 + 4*0.25

    // Intruder gets 404 on GET, PATCH, POST rest, DELETE
    expect((await intruder.get(`/api/characters/${charId}`)).status).toBe(404);
    expect(
      (
        await intruder
          .patch(`/api/characters/${charId}/live-state`)
          .send({ liveState: { currentHp: 1 } })
      ).status,
    ).toBe(404);
    expect(
      (await intruder.post(`/api/characters/${charId}/rest`).send({ restType: 'long' })).status,
    ).toBe(404);
    expect((await intruder.delete(`/api/characters/${charId}`)).status).toBe(404);

    // PATCH live-state (HP, slots, features, currency, creature favorites) & verify reload
    const patchRes = await owner.patch(`/api/characters/${charId}/live-state`).send({
      liveState: {
        currentHp: 18,
        tempHp: 5,
        expendedHitDice: 1,
        expendedSpellSlots: { '1': 2 },
        expendedFeatures: {
          'paladin-channel-divinity': 1,
          'devotion-sacred-weapon': 1,
          'paladin-lay-on-hands': 1,
        },
        savingThrowProficiencyOverrides: { STR: 'proficient', DEX: 'half' },
        skillProficiencyOverrides: { stealth: 'expertise' },
        currency: { pp: 4, gp: 50, sp: 4, cp: 9 },
        creatureFavorites: { 'riding-horse': true },
      },
    });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.liveState.currentHp).toBe(18);
    expect(patchRes.body.creatures[0].isFavorite).toBe(true);

    // Short Rest resets short_rest features and heals via physical Hit Dice
    const shortRestRes = await owner.post(`/api/characters/${charId}/rest`).send({
      restType: 'short',
      hitDiceSpent: 1,
      hitDiceHealed: 8,
    });
    expect(shortRestRes.status).toBe(200);
    expect(shortRestRes.body.liveState.currentHp).toBe(26);
    expect(shortRestRes.body.liveState.expendedHitDice).toBe(2);
    expect(shortRestRes.body.liveState.expendedFeatures['paladin-channel-divinity'] ?? 0).toBe(0);
    expect(shortRestRes.body.liveState.expendedFeatures['devotion-sacred-weapon'] ?? 0).toBe(0);
    expect(shortRestRes.body.liveState.expendedFeatures['paladin-lay-on-hands']).toBe(1);

    // Long Rest restores full HP, clears temp HP, resets all Hit Dice, slots, and features
    const longRestRes = await owner
      .post(`/api/characters/${charId}/rest`)
      .send({ restType: 'long' });
    expect(longRestRes.status).toBe(200);
    expect(longRestRes.body.liveState.currentHp).toBe(44);
    expect(longRestRes.body.liveState.tempHp).toBe(0);
    expect(longRestRes.body.liveState.expendedHitDice).toBe(0);
    expect(longRestRes.body.liveState.expendedSpellSlots).toEqual({});
    expect(longRestRes.body.liveState.expendedFeatures).toEqual({});

    // Reload from Postgres confirms persistence of all child tables
    const reloadRes = await owner.get(`/api/characters/${charId}`);
    expect(reloadRes.status).toBe(200);
    expect(reloadRes.body.liveState.currentHp).toBe(44);
    expect(reloadRes.body.liveState.currency).toEqual({ pp: 4, gp: 50, sp: 4, cp: 9 });
    expect(reloadRes.body.liveState.savingThrowProficiencyOverrides).toEqual({
      STR: 'proficient',
      DEX: 'half',
    });
    expect(reloadRes.body.liveState.skillProficiencyOverrides).toEqual({
      stealth: 'expertise',
    });
    expect(reloadRes.body.creatures[0].isFavorite).toBe(true);

    // Clean delete cascades all child rows
    const delRes = await owner.delete(`/api/characters/${charId}`);
    expect(delRes.status).toBe(204);
    expect((await owner.get(`/api/characters/${charId}`)).status).toBe(404);
  });
});
