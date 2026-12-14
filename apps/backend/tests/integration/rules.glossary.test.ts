import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';

interface GlossaryEntry {
  id: string;
  name: string;
  category: string;
  subtitle: string;
  stats: Array<{ label: string; value: string }>;
  summary: string;
  description: string;
  source: string;
}

describe('Rules Encyclopedia — GET /api/rules/glossary (SRD 5.2)', () => {
  const app = createApp();

  it('returns 200 with SRD 5.2 weapon properties, damage types, skills, conditions, and core rules', async () => {
    const res = await request(app).get('/api/rules/glossary');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);

    const entries = res.body as GlossaryEntry[];
    expect(entries.length).toBeGreaterThanOrEqual(40);

    const ids = entries.map((e) => e.id);
    expect(ids).toContain('prop-thrown');
    expect(ids).toContain('prop-finesse');
    expect(ids).toContain('prop-versatile');
    expect(ids).toContain('damage-slashing');
    expect(ids).toContain('damage-piercing');
    expect(ids).toContain('damage-bludgeoning');
    expect(ids).toContain('cond-grappled');
    expect(ids).toContain('rule-long-rest');
    expect(ids).toContain('skill-athletics');

    for (const entry of entries) {
      expect(entry.source).toBe('srd-2024');
      expect(typeof entry.name).toBe('string');
      expect(entry.name.length).toBeGreaterThan(0);
      expect(Array.isArray(entry.stats)).toBe(true);
    }
  });

  it('filters glossary entries by valid category query parameter', async () => {
    const res = await request(app).get('/api/rules/glossary?category=property');

    expect(res.status).toBe(200);
    const entries = res.body as GlossaryEntry[];
    expect(entries.length).toBeGreaterThanOrEqual(5);
    for (const entry of entries) {
      expect(entry.category).toBe('property');
    }
  });

  it('returns 400 when given an invalid glossary category', async () => {
    const res = await request(app).get('/api/rules/glossary?category=invalid_cat');
    expect(res.status).toBe(400);
  });

  it('exposes weaponProficiencies and armorTraining on playable SRD classes', async () => {
    const res = await request(app).get('/api/rules/classes');
    expect(res.status).toBe(200);
    const classes = res.body as Array<{
      id: string;
      weaponProficiencies?: string[];
      armorTraining?: string[];
    }>;
    const paladin = classes.find((c) => c.id === 'paladin');
    expect(paladin?.weaponProficiencies).toEqual(['Simple Weapons', 'Martial Weapons']);
    expect(paladin?.armorTraining).toContain('Heavy Armor');
  });
});
