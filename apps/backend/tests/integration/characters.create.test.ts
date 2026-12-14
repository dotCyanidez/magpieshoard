import crypto from 'node:crypto';
import type { Express } from 'express';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}@magpies-hoard.test`;
}

const VALID_POINT_BUY_SCORES = [
  { ability: 'STR', baseScore: 15, bonus: 2, otherModifier: 0, overrideScore: null },
  { ability: 'DEX', baseScore: 10, bonus: 0, otherModifier: 0, overrideScore: null },
  { ability: 'CON', baseScore: 14, bonus: 1, otherModifier: 0, overrideScore: null },
  { ability: 'INT', baseScore: 8, bonus: 0, otherModifier: 0, overrideScore: null },
  { ability: 'WIS', baseScore: 12, bonus: 0, otherModifier: 0, overrideScore: null },
  { ability: 'CHA', baseScore: 13, bonus: 0, otherModifier: 0, overrideScore: null },
];

const OVER_BUDGET_POINT_BUY_SCORES = [
  { ability: 'STR', baseScore: 15, bonus: 0, otherModifier: 0, overrideScore: null },
  { ability: 'DEX', baseScore: 15, bonus: 0, otherModifier: 0, overrideScore: null },
  { ability: 'CON', baseScore: 15, bonus: 0, otherModifier: 0, overrideScore: null },
  { ability: 'INT', baseScore: 15, bonus: 0, otherModifier: 0, overrideScore: null },
  { ability: 'WIS', baseScore: 8, bonus: 0, otherModifier: 0, overrideScore: null },
  { ability: 'CHA', baseScore: 8, bonus: 0, otherModifier: 0, overrideScore: null },
];

const VALID_CHARACTER_PAYLOAD = {
  name: 'Rowan Halstead',
  level: 1,
  speciesIndex: 'human',
  classIndex: 'paladin',
  backgroundIndex: 'soldier',
  abilityScores: VALID_POINT_BUY_SCORES,
};

describe('MH-202 — POST /api/characters (Save Builder Draft & Validation)', () => {
  let app: Express;

  beforeAll(() => {
    process.env.JWT_SECRET = 'test-jwt-secret';
    app = createApp();
  });

  async function registerAndGetAuth(): Promise<{ token: string; userId: string }> {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: uniqueEmail('char-create'),
        password: 'HoardPassword123!',
        displayName: 'Rowan',
      });
    expect(res.status).toBe(201);
    return { token: res.body.token as string, userId: res.body.user.id as string };
  }

  it('returns 401 when unauthenticated', async () => {
    const res = await request(app).post('/api/characters').send(VALID_CHARACTER_PAYLOAD);
    expect(res.status).toBe(401);
  });

  it('returns 201 with persisted character, 6 abilityScores, and initialized liveState for a valid payload', async () => {
    const { token, userId } = await registerAndGetAuth();

    const res = await request(app)
      .post('/api/characters')
      .set('Authorization', `Bearer ${token}`)
      .send(VALID_CHARACTER_PAYLOAD);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(String),
      userId,
      name: 'Rowan Halstead',
      level: 1,
      speciesIndex: 'human',
      classIndex: 'paladin',
      backgroundIndex: 'soldier',
    });
    expect(res.body.id.length).toBeGreaterThan(0);
    expect(Array.isArray(res.body.abilityScores)).toBe(true);
    expect(res.body.abilityScores).toHaveLength(6);
    expect(res.body.liveState).toMatchObject({
      deathSaveSuccesses: 0,
      deathSaveFailures: 0,
    });
    expect(res.body.liveState.currentHp).toBeGreaterThan(0);
  });

  it('returns 400 when Point Buy budget exceeds 27 points (e.g. four 15s = 36 points)', async () => {
    const { token } = await registerAndGetAuth();

    const res = await request(app)
      .post('/api/characters')
      .set('Authorization', `Bearer ${token}`)
      .send({
        ...VALID_CHARACTER_PAYLOAD,
        abilityMode: 'point-buy',
        abilityScores: OVER_BUDGET_POINT_BUY_SCORES,
      });

    expect(res.status).toBe(400);
  });

  it('returns 400 when name is blank or abilityScores does not have length 6', async () => {
    const { token } = await registerAndGetAuth();

    const blankNameRes = await request(app)
      .post('/api/characters')
      .set('Authorization', `Bearer ${token}`)
      .send({
        ...VALID_CHARACTER_PAYLOAD,
        name: '   ',
      });
    expect(blankNameRes.status).toBe(400);

    const shortAbilitiesRes = await request(app)
      .post('/api/characters')
      .set('Authorization', `Bearer ${token}`)
      .send({
        ...VALID_CHARACTER_PAYLOAD,
        abilityScores: VALID_POINT_BUY_SCORES.slice(0, 4),
      });
    expect(shortAbilitiesRes.status).toBe(400);
  });

  it('persists species/class/background choices, spells, and equipment from builder create payload and returns them on GET', async () => {
    const { token } = await registerAndGetAuth();

    const createRes = await request(app)
      .post('/api/characters')
      .set('Authorization', `Bearer ${token}`)
      .send({
        ...VALID_CHARACTER_PAYLOAD,
        classIndex: 'fighter',
        choices: {
          speciesChoices: {
            'human-skill': ['perception'],
            'human-origin-feat': ['tough'],
          },
          classChoices: {
            'fighter-fighting-style': ['dueling'],
          },
          backgroundChoices: {
            'soldier-ability-bonus': ['str-2-con-1'],
          },
          subclassId: null,
        },
        spells: {
          knownSpellIds: ['bless'],
          preparedSpellIds: ['bless'],
        },
        equipment: [
          {
            itemId: 'longsword',
            name: 'Longsword',
            quantity: 1,
            equipped: true,
            category: 'weapon',
            weightLb: 3,
          },
        ],
      });

    expect(createRes.status).toBe(201);
    const createdId = createRes.body.id as string;

    const getRes = await request(app)
      .get(`/api/characters/${createdId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(getRes.status).toBe(200);
    expect(getRes.body.choices).toEqual({
      speciesChoices: {
        'human-skill': ['perception'],
        'human-origin-feat': ['tough'],
      },
      classChoices: {
        'fighter-fighting-style': ['dueling'],
      },
      backgroundChoices: {
        'soldier-ability-bonus': ['str-2-con-1'],
      },
      subclassId: null,
    });
    expect(getRes.body.spells).toEqual({
      knownSpellIds: ['bless'],
      preparedSpellIds: ['bless'],
    });
    expect(getRes.body.equipment).toEqual(
      expect.arrayContaining([expect.objectContaining({ itemId: 'longsword', quantity: 1 })]),
    );
  });
});
