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

function assertNoPasswordLeak(body: unknown, rawPassword?: string): void {
  const serialized = JSON.stringify(body);
  expect(serialized).not.toMatch(/"passwordHash"/i);
  expect(serialized).not.toMatch(/"password"/i);
  if (rawPassword) {
    expect(serialized).not.toContain(rawPassword);
  }
}

describe('MH-201 — Google OAuth 2.0 (+ PKCE), Email/Password Auth & Session', () => {
  let app: Express;

  beforeAll(() => {
    process.env.OAUTH_MOCK_ENABLED = 'true';
    process.env.JWT_SECRET = 'test-jwt-secret';
    app = createApp();
  });

  describe('POST /api/auth/register', () => {
    it('returns 201, sets HttpOnly mh_session cookie, returns UserDto + token, and never leaks password fields', async () => {
      const email = uniqueEmail('register-ok');
      const password = 'HoardPassword123!';
      const displayName = 'Corvus';

      const res = await request(app)
        .post('/api/auth/register')
        .send({ email, password, displayName });

      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        user: {
          id: expect.any(String),
          email,
          displayName,
          linkedProviders: [],
          createdAt: expect.any(String),
        },
        token: expect.any(String),
      });
      expect(res.body.user.id.length).toBeGreaterThan(0);
      expect(res.body.token.length).toBeGreaterThan(0);
      expect(Number.isNaN(Date.parse(res.body.user.createdAt))).toBe(false);
      assertNoPasswordLeak(res.body, password);

      const cookies = getSetCookies(res.headers);
      const sessionCookie = cookies.find((c) => c.startsWith('mh_session='));
      expect(sessionCookie).toBeDefined();
      expect(sessionCookie).toMatch(/HttpOnly/i);
    });

    it('returns 409 when registering a duplicate email', async () => {
      const email = uniqueEmail('register-dup');
      const password = 'HoardPassword123!';

      const first = await request(app)
        .post('/api/auth/register')
        .send({ email, password, displayName: 'First' });
      expect(first.status).toBe(201);

      const second = await request(app)
        .post('/api/auth/register')
        .send({ email, password, displayName: 'Duplicate' });
      expect(second.status).toBe(409);
      expect(second.body).toMatchObject({
        error: expect.any(String),
        message: expect.any(String),
      });
    });

    it('returns 400 for an invalid email or a password shorter than 8 characters', async () => {
      const badEmailRes = await request(app)
        .post('/api/auth/register')
        .send({ email: 'not-an-email', password: 'ValidPassword123!' });
      expect(badEmailRes.status).toBe(400);

      const shortPasswordRes = await request(app)
        .post('/api/auth/register')
        .send({ email: uniqueEmail('short-pw'), password: 'short7!' });
      expect(shortPasswordRes.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns 200 with { user, token } and sets HttpOnly mh_session cookie for valid credentials', async () => {
      const email = uniqueEmail('login-ok');
      const password = 'LoginSecret123!';

      const regRes = await request(app)
        .post('/api/auth/register')
        .send({ email, password, displayName: 'Magpie' });
      expect(regRes.status).toBe(201);

      const loginRes = await request(app).post('/api/auth/login').send({ email, password });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body).toEqual({
        user: {
          id: regRes.body.user.id,
          email,
          displayName: 'Magpie',
          linkedProviders: [],
          createdAt: expect.any(String),
        },
        token: expect.any(String),
      });
      expect(loginRes.body.token.length).toBeGreaterThan(0);
      assertNoPasswordLeak(loginRes.body, password);

      const cookies = getSetCookies(loginRes.headers);
      const sessionCookie = cookies.find((c) => c.startsWith('mh_session='));
      expect(sessionCookie).toBeDefined();
      expect(sessionCookie).toMatch(/HttpOnly/i);
    });

    it('returns 401 for a wrong password', async () => {
      const email = uniqueEmail('login-bad-pw');
      const password = 'CorrectPassword123!';

      const regRes = await request(app).post('/api/auth/register').send({ email, password });
      expect(regRes.status).toBe(201);

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email, password: 'WrongPassword999!' });

      expect(loginRes.status).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns 401 when unauthenticated', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    it('returns 200 with UserDto when authenticated via HttpOnly mh_session cookie', async () => {
      const agent = request.agent(app);
      const email = uniqueEmail('me-cookie');
      const password = 'CookiePassword123!';

      const regRes = await agent
        .post('/api/auth/register')
        .send({ email, password, displayName: 'CookieUser' });
      expect(regRes.status).toBe(201);

      const meRes = await agent.get('/api/auth/me');
      expect(meRes.status).toBe(200);
      expect(meRes.body).toEqual({
        id: regRes.body.user.id,
        email,
        displayName: 'CookieUser',
        linkedProviders: [],
        createdAt: expect.any(String),
      });
      assertNoPasswordLeak(meRes.body, password);
    });

    it('returns 200 with UserDto when authenticated via Authorization Bearer token', async () => {
      const email = uniqueEmail('me-bearer');
      const password = 'BearerPassword123!';

      const regRes = await request(app)
        .post('/api/auth/register')
        .send({ email, password, displayName: 'BearerUser' });
      expect(regRes.status).toBe(201);

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${regRes.body.token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body).toEqual({
        id: regRes.body.user.id,
        email,
        displayName: 'BearerUser',
        linkedProviders: [],
        createdAt: expect.any(String),
      });
      assertNoPasswordLeak(meRes.body, password);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('returns 204 and clears mh_session so subsequent GET /api/auth/me returns 401', async () => {
      const agent = request.agent(app);
      const email = uniqueEmail('logout-flow');
      const password = 'LogoutPassword123!';

      const regRes = await agent
        .post('/api/auth/register')
        .send({ email, password, displayName: 'LogoutUser' });
      expect(regRes.status).toBe(201);

      const meBefore = await agent.get('/api/auth/me');
      expect(meBefore.status).toBe(200);

      const logoutRes = await agent.post('/api/auth/logout');
      expect(logoutRes.status).toBe(204);

      const meAfter = await agent.get('/api/auth/me');
      expect(meAfter.status).toBe(401);
    });
  });

  describe('Google OAuth 2.0 + PKCE flow', () => {
    it('returns 400 for an unsupported OAuth provider', async () => {
      const res = await request(app).get('/api/auth/oauth/unsupported');
      expect(res.status).toBe(400);
    });

    it('returns 400 for an open-redirect returnTo attempt', async () => {
      const res = await request(app).get('/api/auth/oauth/google?returnTo=https://evil.com');
      expect(res.status).toBe(400);
    });

    it('initiates PKCE redirect with HttpOnly state cookie, completes callback, sets mh_session, and links google provider', async () => {
      const agent = request.agent(app);

      const startRes = await agent.get('/api/auth/oauth/google?returnTo=/characters');
      expect(startRes.status).toBe(302);

      const startLocation = startRes.headers['location'];
      expect(typeof startLocation).toBe('string');
      expect(startLocation).toContain('code_challenge=');
      expect(startLocation).toContain('code_challenge_method=S256');
      expect(startLocation).toContain('state=');

      const startCookies = getSetCookies(startRes.headers);
      expect(startCookies.some((c) => /HttpOnly/i.test(c))).toBe(true);

      const parsedLocation = new URL(startLocation, 'http://localhost');
      const state = parsedLocation.searchParams.get('state');
      expect(state).toBeTruthy();

      const callbackRes = await agent.get(
        `/api/auth/oauth/google/callback?code=mock-google-code&state=${encodeURIComponent(state!)}`,
      );
      expect(callbackRes.status).toBe(302);

      const callbackLocation = callbackRes.headers['location'];
      expect(typeof callbackLocation).toBe('string');
      expect(callbackLocation === '/characters' || callbackLocation.endsWith('/characters')).toBe(
        true,
      );

      const callbackCookies = getSetCookies(callbackRes.headers);
      const sessionCookie = callbackCookies.find((c) => c.startsWith('mh_session='));
      expect(sessionCookie).toBeDefined();
      expect(sessionCookie).toMatch(/HttpOnly/i);

      const meRes = await agent.get('/api/auth/me');
      expect(meRes.status).toBe(200);
      expect(meRes.body.linkedProviders).toContain('google');
      assertNoPasswordLeak(meRes.body);
    });

    it('returns 400 when callback receives a tampered state', async () => {
      const agent = request.agent(app);

      const startRes = await agent.get('/api/auth/oauth/google?returnTo=/characters');
      expect(startRes.status).toBe(302);

      const tamperedRes = await agent.get(
        '/api/auth/oauth/google/callback?code=mock-google-code&state=tampered-state',
      );
      expect(tamperedRes.status).toBe(400);
    });
  });
});
