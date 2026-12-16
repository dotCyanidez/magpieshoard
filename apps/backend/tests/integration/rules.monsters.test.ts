import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

describe('GET /api/rules/monsters', () => {
  it('returns the full SRD 5.2 monsters catalog with actions', async () => {
    const app = createApp();
    const res = await request(app).get('/api/rules/monsters');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(200);
    const aboleth = res.body.find((m: { monsterId: string }) => m.monsterId === 'aboleth');
    expect(aboleth).toBeDefined();
    expect(aboleth.name).toBe('Aboleth');
    expect(Array.isArray(aboleth.actions)).toBe(true);
    expect(aboleth.actions.length).toBeGreaterThan(0);
  });
});
