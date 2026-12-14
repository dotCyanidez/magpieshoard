import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';

const VALID_ITEM_CATEGORIES = ['weapon', 'armor', 'shield', 'gear', 'pack', 'tool'] as const;

interface ItemDto {
  id: string;
  name: string;
  category: (typeof VALID_ITEM_CATEGORIES)[number];
  weightLb: number;
  costGp: number;
  summary: string;
  source: string;
}

describe('MH-105 — GET /api/rules/items (SRD 5.2 Equipment & Items Catalog)', () => {
  const app = createApp();

  it('returns 200 with at least 10 SRD 5.2 items including chain-mail, shield, and longsword', async () => {
    const res = await request(app).get('/api/rules/items');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);

    const items = res.body as ItemDto[];
    expect(items.length).toBeGreaterThanOrEqual(10);

    const ids = items.map((item) => item.id);
    expect(ids).toEqual(expect.arrayContaining(['chain-mail', 'shield', 'longsword']));

    for (const item of items) {
      expect(typeof item.id).toBe('string');
      expect(item.id.length).toBeGreaterThan(0);

      expect(typeof item.name).toBe('string');
      expect(item.name.length).toBeGreaterThan(0);

      expect(VALID_ITEM_CATEGORIES).toContain(item.category);

      expect(typeof item.weightLb).toBe('number');
      expect(item.weightLb).toBeGreaterThanOrEqual(0);

      expect(typeof item.costGp).toBe('number');
      expect(item.costGp).toBeGreaterThanOrEqual(0);

      expect(typeof item.summary).toBe('string');
      expect(item.summary.length).toBeGreaterThan(0);

      expect(item.source).toBe('srd-2024');
    }
  });

  it('filters items by category=armor and returns only armor items', async () => {
    const res = await request(app).get('/api/rules/items?category=armor');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);

    const items = res.body as ItemDto[];
    expect(items.length).toBeGreaterThan(0);

    for (const item of items) {
      expect(item.category).toBe('armor');
      expect(item.source).toBe('srd-2024');
    }
    expect(items.map((item) => item.id)).toContain('chain-mail');
  });

  it('filters items by category=weapon and returns only weapon items', async () => {
    const res = await request(app).get('/api/rules/items?category=weapon');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);

    const items = res.body as ItemDto[];
    expect(items.length).toBeGreaterThan(0);

    for (const item of items) {
      expect(item.category).toBe('weapon');
      expect(item.source).toBe('srd-2024');
    }
    expect(items.map((item) => item.id)).toContain('longsword');
  });
});
