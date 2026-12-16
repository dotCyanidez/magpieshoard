import crypto from 'node:crypto';
import type { Express } from 'express';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}@magpies-hoard.test`;
}

function getSetCookies(headers: Record<string, unknown>): string[] {
  const raw = headers['set-cookie'];
  if (Array.isArray(raw)) {
    return raw.map(String);
  }
  return typeof raw === 'string' ? [raw] : [];
}

describe('Spec 003 — Backend Auth Cookie Consent Enforcement', () => {
  let app: Express;

  beforeAll(() => {
    process.env.OAUTH_MOCK_ENABLED = 'true';
    process.env.JWT_SECRET = 'test-jwt-secret';
    app = createApp();
  });

  describe('POST /api/auth/register', () => {
    it('returns 403 with cookie consent error and zero Set-Cookie headers when X-Cookie-Consent is declined', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .set('X-Cookie-Consent', 'declined')
        .send({
          email: uniqueEmail('consent-reg-declined'),
          password: 'HoardPassword123!',
          displayName: 'DeclinedUser',
        });

      expect(res.status).toBe(403);
      expect(res.body).toMatchObject({
        error: expect.stringMatching(/cookie/i),
        message: expect.stringMatching(/cookie/i),
      });
      expect(getSetCookies(res.headers)).toEqual([]);
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns 403 and zero Set-Cookie headers when X-Cookie-Consent is declined even for valid credentials', async () => {
      const email = uniqueEmail('consent-login-declined');
      const password = 'HoardPassword123!';

      const regRes = await request(app)
        .post('/api/auth/register')
        .send({ email, password, displayName: 'ConsentTester' });
      expect(regRes.status).toBe(201);

      const loginRes = await request(app)
        .post('/api/auth/login')
        .set('X-Cookie-Consent', 'declined')
        .send({ email, password });

      expect(loginRes.status).toBe(403);
      expect(loginRes.body).toMatchObject({
        error: expect.stringMatching(/cookie/i),
        message: expect.stringMatching(/cookie/i),
      });
      expect(getSetCookies(loginRes.headers)).toEqual([]);
    });
  });

  describe('GET /api/auth/oauth/google', () => {
    it('returns 403 and zero Set-Cookie headers when X-Cookie-Consent header is declined', async () => {
      const res = await request(app)
        .get('/api/auth/oauth/google?returnTo=/characters')
        .set('X-Cookie-Consent', 'declined');

      expect(res.status).toBe(403);
      expect(res.body).toMatchObject({
        error: expect.stringMatching(/cookie/i),
        message: expect.stringMatching(/cookie/i),
      });
      expect(getSetCookies(res.headers)).toEqual([]);
    });

    it('returns 403 and zero Set-Cookie headers when query cookieConsent=declined is supplied', async () => {
      const res = await request(app).get(
        '/api/auth/oauth/google?returnTo=/characters&cookieConsent=declined',
      );

      expect(res.status).toBe(403);
      expect(res.body).toMatchObject({
        error: expect.stringMatching(/cookie/i),
        message: expect.stringMatching(/cookie/i),
      });
      expect(getSetCookies(res.headers)).toEqual([]);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns 403 when X-Cookie-Consent is declined even with a valid Bearer token', async () => {
      const email = uniqueEmail('consent-me-declined');
      const password = 'HoardPassword123!';

      const regRes = await request(app)
        .post('/api/auth/register')
        .send({ email, password, displayName: 'MeDeclinedUser' });
      expect(regRes.status).toBe(201);

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${regRes.body.token}`)
        .set('X-Cookie-Consent', 'declined');

      expect(meRes.status).toBe(403);
      expect(meRes.body).toMatchObject({
        error: expect.stringMatching(/cookie/i),
        message: expect.stringMatching(/cookie/i),
      });
      expect(getSetCookies(meRes.headers)).toEqual([]);
    });
  });

  describe('GET /api/auth/oauth/google/callback', () => {
    it('returns 403 and zero Set-Cookie headers when X-Cookie-Consent or cookieConsent query is declined', async () => {
      const headerRes = await request(app)
        .get('/api/auth/oauth/google/callback?code=mock-code&state=mock-state')
        .set('X-Cookie-Consent', 'declined');

      expect(headerRes.status).toBe(403);
      expect(headerRes.body).toMatchObject({
        error: expect.stringMatching(/cookie/i),
        message: expect.stringMatching(/cookie/i),
      });
      expect(getSetCookies(headerRes.headers)).toEqual([]);

      const queryRes = await request(app).get(
        '/api/auth/oauth/google/callback?code=mock-code&state=mock-state&cookieConsent=declined',
      );

      expect(queryRes.status).toBe(403);
      expect(getSetCookies(queryRes.headers)).toEqual([]);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('still returns 204, clears mh_session cookie, and invalidates subsequent GET /api/auth/me even with X-Cookie-Consent: declined', async () => {
      const agent = request.agent(app);
      const email = uniqueEmail('consent-logout-declined');
      const password = 'HoardPassword123!';

      const regRes = await agent
        .post('/api/auth/register')
        .send({ email, password, displayName: 'RevokeUser' });
      expect(regRes.status).toBe(201);

      const meBefore = await agent.get('/api/auth/me');
      expect(meBefore.status).toBe(200);

      const logoutRes = await agent.post('/api/auth/logout').set('X-Cookie-Consent', 'declined');

      expect(logoutRes.status).toBe(204);
      const cookies = getSetCookies(logoutRes.headers);
      expect(cookies.some((c) => c.startsWith('mh_session=;'))).toBe(true);

      const meAfter = await agent.get('/api/auth/me');
      expect(meAfter.status).toBe(401);
    });
  });
});
