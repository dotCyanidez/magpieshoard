import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';

describe('Epic 0 — Health, OpenAPI Docs, and Physical-Dice-Only Guard', () => {
  const app = createApp();

  it('GET /api/health returns 200 with ok status, service name, and valid ISO timestamp', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      status: 'ok',
      service: expect.any(String),
      timestamp: expect.any(String),
    });
    expect(res.body.service.length).toBeGreaterThan(0);
    expect(Number.isNaN(Date.parse(res.body.timestamp))).toBe(false);
    expect(res.body.timestamp).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/,
    );
  });

  it('GET /api/docs.json returns 200 with OpenAPI 3.0.3 spec including core paths', async () => {
    const res = await request(app).get('/api/docs.json');

    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.paths).toBeDefined();
    expect(res.body.paths).toHaveProperty('/api/health');
    expect(res.body.paths).toHaveProperty('/api/characters');
    expect(res.body.paths).toHaveProperty('/api/homebrew');
  });

  it('GET /api/docs/ returns 200 with Swagger UI HTML', async () => {
    const res = await request(app).get('/api/docs/');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/i);
    expect(res.text).toContain('swagger-ui');
  });

  it('exposes no digital dice roller endpoints (/api/dice, /api/roll return 404)', async () => {
    const getDice = await request(app).get('/api/dice');
    const postDice = await request(app).post('/api/dice').send({ sides: 20 });
    const getRoll = await request(app).get('/api/roll');
    const postRoll = await request(app).post('/api/roll').send({ expression: '1d20' });

    expect(getDice.status).toBe(404);
    expect(postDice.status).toBe(404);
    expect(getRoll.status).toBe(404);
    expect(postRoll.status).toBe(404);
  });
});
