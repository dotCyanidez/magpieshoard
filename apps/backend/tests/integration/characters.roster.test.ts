import crypto from 'node:crypto';
import type { Express } from 'express';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

const DEMO_EMAIL = 'rowan.demo@magpieshoard.local';
const DEMO_PASSWORD = 'RowanDemo123!';
const ROWAN_CHARACTER_ID = '00000000-0000-4000-8000-000000000001';

const ISO_8601_PREFIX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

/** Shape of a `GET /api/characters` item per the MH-203 contract (CharacterSummaryDto). */
interface RosterSummaryBody {
  id: string;
  name: string;
  speciesId: string;
  speciesName: string;
  classId: string;
  className: string;
  level: number;
  backgroundId: string;
  backgroundName: string;
  createdAt: string;
  updatedAt: string;
}

function uniqueEmail(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}@magpies-hoard.test`;
}

function isValidDateString(value: unknown): boolean {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function buildValidCharacterPayload(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Lyra Dawnblade',
    speciesId: 'human',
    classId: 'paladin',
    level: 1,
    backgroundId: 'soldier',
    choices: {
      speciesChoices: { 'human-skill': ['perception'] },
      classChoices: { 'paladin-skill': ['persuasion'] },
      backgroundChoices: { 'soldier-ability-bonus': ['str-2-con-1'] },
      subclassId: null,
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
      useAlignment: false,
      alignment: null,
      hair: 'Auburn',
      skin: 'Warm bronze',
      eyes: 'Amber',
      height: '5\'8"',
      age: '24',
      gender: 'Female',
      backstory: 'Swore an oath to guard the eastern pass.',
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
    ],
    spells: {
      knownSpellIds: ['bless', 'cure-wounds'],
      preparedSpellIds: ['bless', 'cure-wounds'],
    },
    ...overrides,
  };
}

describe('MH-203 — GET /api/characters roster summary contract (backgroundName + createdAt)', () => {
  let app: Express;

  beforeAll(() => {
    process.env.JWT_SECRET = 'test-jwt-secret';
    app = createApp();
  });

  it('returns 401 for an unauthenticated roster request', async () => {
    const res = await request(app).get('/api/characters');
    expect(res.status).toBe(401);
  });

  it('includes display names for species, class and background plus a valid createdAt for the seeded Rowan Halstead', async () => {
    const demoAgent = request.agent(app);

    const loginRes = await demoAgent
      .post('/api/auth/login')
      .send({ email: DEMO_EMAIL, password: DEMO_PASSWORD });
    expect(loginRes.status).toBe(200);

    const listRes = await demoAgent.get('/api/characters');
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body)).toBe(true);

    const summaries = listRes.body as RosterSummaryBody[];
    const rowan = summaries.find((c) => c.id === ROWAN_CHARACTER_ID);
    expect(rowan).toBeDefined();
    expect(rowan).toMatchObject({
      id: ROWAN_CHARACTER_ID,
      name: 'Rowan Halstead',
      speciesId: 'human',
      speciesName: 'Human',
      classId: 'paladin',
      className: 'Paladin',
      backgroundId: 'soldier',
      backgroundName: 'Soldier',
      level: 1,
    });

    expect(typeof rowan!.createdAt).toBe('string');
    expect(isValidDateString(rowan!.createdAt)).toBe(true);
    expect(rowan!.createdAt).toMatch(ISO_8601_PREFIX);
    expect(isValidDateString(rowan!.updatedAt)).toBe(true);
    expect(Date.parse(rowan!.createdAt)).toBeLessThanOrEqual(Date.parse(rowan!.updatedAt));

    // Every summary in the roster carries the two new required fields
    for (const summary of summaries) {
      expect(typeof summary.backgroundName).toBe('string');
      expect(summary.backgroundName.length).toBeGreaterThan(0);
      expect(isValidDateString(summary.createdAt)).toBe(true);
    }
  });

  it('returns backgroundName and createdAt for a freshly created character, with createdAt <= updatedAt', async () => {
    const agent = request.agent(app);
    const regRes = await agent.post('/api/auth/register').send({
      email: uniqueEmail('roster-summary'),
      password: 'HoardPassword123!',
      displayName: 'Roster Tester',
    });
    expect(regRes.status).toBe(201);

    const createRes = await agent.post('/api/characters').send(buildValidCharacterPayload());
    expect(createRes.status).toBe(201);
    const createdId: string = createRes.body.id;
    expect(createdId).toBeTruthy();

    const listRes = await agent.get('/api/characters');
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body)).toBe(true);

    const summaries = listRes.body as RosterSummaryBody[];
    expect(summaries).toHaveLength(1);

    const summary = summaries[0]!;
    expect(summary).toMatchObject({
      id: createdId,
      name: 'Lyra Dawnblade',
      speciesId: 'human',
      speciesName: 'Human',
      classId: 'paladin',
      className: 'Paladin',
      backgroundId: 'soldier',
      backgroundName: 'Soldier',
      level: 1,
    });

    expect(typeof summary.createdAt).toBe('string');
    expect(isValidDateString(summary.createdAt)).toBe(true);
    expect(summary.createdAt).toMatch(ISO_8601_PREFIX);
    expect(isValidDateString(summary.updatedAt)).toBe(true);
    expect(Date.parse(summary.createdAt)).toBeLessThanOrEqual(Date.parse(summary.updatedAt));

    // The summary's createdAt is the character's creation time (same instant as the detail DTO)
    expect(Date.parse(summary.createdAt)).toBe(Date.parse(createRes.body.createdAt as string));
  });

  it('keeps createdAt stable across an update while updatedAt never precedes it', async () => {
    const agent = request.agent(app);
    const regRes = await agent.post('/api/auth/register').send({
      email: uniqueEmail('roster-update'),
      password: 'HoardPassword123!',
      displayName: 'Roster Updater',
    });
    expect(regRes.status).toBe(201);

    const createRes = await agent.post('/api/characters').send(buildValidCharacterPayload());
    expect(createRes.status).toBe(201);
    const createdId: string = createRes.body.id;

    const beforeList = await agent.get('/api/characters');
    expect(beforeList.status).toBe(200);
    const before = (beforeList.body as RosterSummaryBody[]).find((c) => c.id === createdId);
    expect(before).toBeDefined();

    const putRes = await agent
      .put(`/api/characters/${createdId}`)
      .send(buildValidCharacterPayload({ name: 'Lyra Revised' }));
    expect(putRes.status).toBe(200);

    const afterList = await agent.get('/api/characters');
    expect(afterList.status).toBe(200);
    const after = (afterList.body as RosterSummaryBody[]).find((c) => c.id === createdId);
    expect(after).toBeDefined();

    expect(after!.name).toBe('Lyra Revised');
    expect(after!.backgroundName).toBe('Soldier');
    expect(Date.parse(after!.createdAt)).toBe(Date.parse(before!.createdAt));
    expect(Date.parse(after!.createdAt)).toBeLessThanOrEqual(Date.parse(after!.updatedAt));
  });
});
