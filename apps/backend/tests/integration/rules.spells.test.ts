import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';

interface SpellDto {
  id: string;
  name: string;
  level: number;
  school: string;
  castingTime: string;
  range: string;
  duration: string;
  components: string;
  classIds: string[];
  description: string;
  source: string;
}

describe('MH-102 — GET /api/rules/spells (SRD 5.2 Spells Catalog)', () => {
  const app = createApp();

  it('returns 200 with a non-empty array of SpellDto entries conforming to the OpenAPI schema', async () => {
    const res = await request(app).get('/api/rules/spells');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);

    const spells = res.body as SpellDto[];
    expect(spells.length).toBeGreaterThan(0);

    for (const spell of spells) {
      expect(typeof spell.id).toBe('string');
      expect(spell.id.length).toBeGreaterThan(0);

      expect(typeof spell.name).toBe('string');
      expect(spell.name.length).toBeGreaterThan(0);

      expect(Number.isInteger(spell.level)).toBe(true);
      expect(spell.level).toBeGreaterThanOrEqual(0);
      expect(spell.level).toBeLessThanOrEqual(9);

      expect(typeof spell.school).toBe('string');
      expect(spell.school.length).toBeGreaterThan(0);

      expect(typeof spell.castingTime).toBe('string');
      expect(spell.castingTime.length).toBeGreaterThan(0);

      expect(typeof spell.range).toBe('string');
      expect(spell.range.length).toBeGreaterThan(0);

      expect(typeof spell.duration).toBe('string');
      expect(spell.duration.length).toBeGreaterThan(0);

      expect(typeof spell.components).toBe('string');
      expect(spell.components.length).toBeGreaterThan(0);

      expect(Array.isArray(spell.classIds)).toBe(true);
      expect(spell.classIds.length).toBeGreaterThan(0);

      expect(typeof spell.description).toBe('string');
      expect(spell.description.length).toBeGreaterThan(0);

      expect(spell.source).toBe('srd-2024');
    }
  });

  it('filters by classId=wizard&level=0 returning only wizard cantrips', async () => {
    const res = await request(app).get('/api/rules/spells?classId=wizard&level=0');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);

    const cantrips = res.body as SpellDto[];
    expect(cantrips.length).toBeGreaterThan(0);

    for (const spell of cantrips) {
      expect(spell.level).toBe(0);
      expect(spell.classIds).toContain('wizard');
    }
  });
});
