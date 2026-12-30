import crypto from 'node:crypto';
import type { Express } from 'express';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

const DEMO_EMAIL = 'rowan.demo@magpieshoard.local';
const DEMO_PASSWORD = 'RowanDemo123!';
const ROWAN_CHARACTER_ID = '00000000-0000-4000-8000-000000000001';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}@magpies-hoard.test`;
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

describe('MH-203 — Character CRUD, Demo Seed & Strict Ownership Isolation', () => {
  let app: Express;

  beforeAll(() => {
    process.env.JWT_SECRET = 'test-jwt-secret';
    app = createApp();
  });

  describe('Authentication Enforcement (401)', () => {
    it('returns 401 for unauthenticated requests to character endpoints', async () => {
      const listRes = await request(app).get('/api/characters');
      expect(listRes.status).toBe(401);

      const createRes = await request(app)
        .post('/api/characters')
        .send(buildValidCharacterPayload());
      expect(createRes.status).toBe(401);

      const detailRes = await request(app).get(`/api/characters/${ROWAN_CHARACTER_ID}`);
      expect(detailRes.status).toBe(401);

      const updateRes = await request(app)
        .put(`/api/characters/${ROWAN_CHARACTER_ID}`)
        .send(buildValidCharacterPayload());
      expect(updateRes.status).toBe(401);

      const deleteRes = await request(app).delete(`/api/characters/${ROWAN_CHARACTER_ID}`);
      expect(deleteRes.status).toBe(401);
    });
  });

  describe('Seeded Demo Account (Rowan Halstead)', () => {
    it('allows demo account login and lists + fetches seeded character Rowan Halstead', async () => {
      const demoAgent = request.agent(app);

      const loginRes = await demoAgent
        .post('/api/auth/login')
        .send({ email: DEMO_EMAIL, password: DEMO_PASSWORD });
      expect(loginRes.status).toBe(200);

      const listRes = await demoAgent.get('/api/characters');
      expect(listRes.status).toBe(200);
      expect(Array.isArray(listRes.body)).toBe(true);

      const rowanSummary = listRes.body.find((c: { id: string }) => c.id === ROWAN_CHARACTER_ID);
      expect(rowanSummary).toMatchObject({
        id: ROWAN_CHARACTER_ID,
        name: 'Rowan Halstead',
        speciesId: 'human',
        classId: 'paladin',
        level: 1,
        backgroundId: 'soldier',
      });

      const detailRes = await demoAgent.get(`/api/characters/${ROWAN_CHARACTER_ID}`);
      expect(detailRes.status).toBe(200);
      expect(detailRes.body).toMatchObject({
        id: ROWAN_CHARACTER_ID,
        name: 'Rowan Halstead',
        level: 1,
        speciesId: 'human',
        classId: 'paladin',
        backgroundId: 'soldier',
      });
      expect(detailRes.body.derived.maxHp).toBe(12);
      expect(detailRes.body.derived.proficiencyBonus).toBe(2);
      expect(detailRes.body.equipment.length).toBeGreaterThan(0);
    });
  });

  describe('POST /api/characters & Validation', () => {
    it('creates a character with computed derived stats and initialized liveState, and rejects Point Buy > 27 with 400', async () => {
      const agent = request.agent(app);
      const regRes = await agent.post('/api/auth/register').send({
        email: uniqueEmail('char-create'),
        password: 'HoardPassword123!',
        displayName: 'Creator',
      });
      expect(regRes.status).toBe(201);

      // Fresh user starts with empty roster
      const emptyList = await agent.get('/api/characters');
      expect(emptyList.status).toBe(200);
      expect(emptyList.body).toEqual([]);

      // Over-budget Point Buy (> 27) must fail with 400
      const invalidPayload = buildValidCharacterPayload({
        abilityScores: {
          STR: { base: 15, bonus: 0, otherModifier: 0, overrideScore: null },
          DEX: { base: 15, bonus: 0, otherModifier: 0, overrideScore: null },
          CON: { base: 15, bonus: 0, otherModifier: 0, overrideScore: null },
          INT: { base: 15, bonus: 0, otherModifier: 0, overrideScore: null },
          WIS: { base: 15, bonus: 0, otherModifier: 0, overrideScore: null },
          CHA: { base: 15, bonus: 0, otherModifier: 0, overrideScore: null },
        },
      });
      const badRes = await agent.post('/api/characters').send(invalidPayload);
      expect(badRes.status).toBe(400);

      // Valid character creation returns 201 with derived + liveState
      const createRes = await agent.post('/api/characters').send(buildValidCharacterPayload());
      expect(createRes.status).toBe(201);
      expect(createRes.body.id).toBeTruthy();
      expect(createRes.body.userId).toBe(regRes.body.user.id);
      expect(createRes.body.derived.maxHp).toBe(12);
      expect(createRes.body.derived.proficiencyBonus).toBe(2);
      expect(createRes.body.liveState.currentHp).toBe(12);
      expect(createRes.body.liveState.deathSaves).toEqual({ successes: 0, failures: 0 });

      // Invalid or cross-class subclassId returns 400
      const badSubclassRes = await agent.post('/api/characters').send(
        buildValidCharacterPayload({
          choices: {
            speciesChoices: { 'human-skill': ['perception'] },
            classChoices: { 'paladin-skill': ['persuasion'] },
            backgroundChoices: { 'soldier-ability-bonus': ['str-2-con-1'] },
            subclassId: 'evoker', // Wizard subclass on a Paladin
          },
        }),
      );
      expect(badSubclassRes.status).toBe(400);

      // Unknown creature monsterId returns 400
      const badCreatureRes = await agent.post('/api/characters').send(
        buildValidCharacterPayload({
          creatures: [
            {
              monsterId: 'non-existent-dragon',
              name: 'Mystery',
              role: 'companion',
              size: 'Medium',
              creatureType: 'Beast',
              armorClass: 12,
              hitPoints: 10,
              speed: '30 ft.',
              challengeRating: '1/4',
              isFavorite: false,
            },
          ],
        }),
      );
      expect(badCreatureRes.status).toBe(400);

      // Duplicate equipment itemIds merge quantities & duplicate choices are deduplicated
      const dupPayload = buildValidCharacterPayload({
        name: 'Merged Hoard',
        choices: {
          speciesChoices: { 'human-skill': ['perception', 'perception'] },
          classChoices: { 'paladin-skill': ['persuasion', 'persuasion'] },
          backgroundChoices: { 'soldier-ability-bonus': ['str-2-con-1'] },
          subclassId: 'oath-of-devotion',
        },
        equipment: [
          {
            itemId: 'javelin',
            name: 'Javelin',
            quantity: 2,
            equipped: false,
            category: 'weapon',
            weightLb: 2,
          },
          {
            itemId: 'javelin',
            name: 'Javelin',
            quantity: 3,
            equipped: true,
            category: 'weapon',
            weightLb: 2,
          },
        ],
      });
      const dupRes = await agent.post('/api/characters').send(dupPayload);
      expect(dupRes.status).toBe(201);
      expect(dupRes.body.choices.speciesChoices['human-skill']).toEqual(['perception']);
      expect(dupRes.body.choices.classChoices['paladin-skill']).toEqual(['persuasion']);
      expect(dupRes.body.equipment).toHaveLength(1);
      expect(dupRes.body.equipment[0]).toMatchObject({
        itemId: 'javelin',
        quantity: 5,
        equipped: true,
      });
    });
  });

  describe('Strict Ownership Isolation & PUT/DELETE Behavior', () => {
    it('prevents User B from viewing, editing, or deleting User A characters (404), preserves liveState with HP clamping on PUT, and deletes cleanly on DELETE', async () => {
      const userA = request.agent(app);
      const userB = request.agent(app);

      await userA.post('/api/auth/register').send({
        email: uniqueEmail('owner-a'),
        password: 'HoardPassword123!',
        displayName: 'User A',
      });
      await userB.post('/api/auth/register').send({
        email: uniqueEmail('intruder-b'),
        password: 'HoardPassword123!',
        displayName: 'User B',
      });

      const createRes = await userA
        .post('/api/characters')
        .send(buildValidCharacterPayload({ name: 'Aeloria', level: 3 }));
      expect(createRes.status).toBe(201);
      const charId: string = createRes.body.id;
      const level3MaxHp: number = createRes.body.derived.maxHp;
      expect(level3MaxHp).toBeGreaterThan(12);

      // User B must NOT see User A's character in list
      const listB = await userB.get('/api/characters');
      expect(listB.status).toBe(200);
      expect(listB.body.find((c: { id: string }) => c.id === charId)).toBeUndefined();

      // User B gets 404 on GET, PUT, and DELETE without leaking character metadata
      const getB = await userB.get(`/api/characters/${charId}`);
      expect(getB.status).toBe(404);
      expect(JSON.stringify(getB.body)).not.toContain('Aeloria');

      const putB = await userB
        .put(`/api/characters/${charId}`)
        .send(buildValidCharacterPayload({ name: 'Hijacked' }));
      expect(putB.status).toBe(404);

      const delB = await userB.delete(`/api/characters/${charId}`);
      expect(delB.status).toBe(404);

      // Modify liveState currency, expendedFeatures & keep full level-3 HP, then PUT back to level 1
      // -> HP & expendedFeatures clamp cleanly while preserving currency/tempHp, and spells are normalized
      const patchRes = await userA.patch(`/api/characters/${charId}/live-state`).send({
        liveState: {
          currency: { pp: 5, gp: 42, sp: 7, cp: 3 },
          tempHp: 4,
          expendedFeatures: {
            'paladin-channel-divinity': 2,
            'paladin-lay-on-hands': 1,
          },
        },
      });
      expect(patchRes.status).toBe(200);
      expect(patchRes.body.liveState.expendedFeatures).toEqual({
        'paladin-channel-divinity': 2,
        'paladin-lay-on-hands': 1,
      });

      const putA = await userA.put(`/api/characters/${charId}`).send(
        buildValidCharacterPayload({
          name: 'Aeloria Revised',
          level: 1,
          spells: {
            knownSpellIds: ['bless', 'bless'],
            preparedSpellIds: ['cure-wounds', 'cure-wounds'],
          },
        }),
      );
      expect(putA.status).toBe(200);
      expect(putA.body.name).toBe('Aeloria Revised');
      expect(putA.body.derived.maxHp).toBe(12);
      // currentHp was level3MaxHp (> 12), so PUT must clamp it to new maxHp (12) while preserving currency & tempHp
      expect(putA.body.liveState.currentHp).toBe(12);
      expect(putA.body.liveState.currency).toEqual({ pp: 5, gp: 42, sp: 7, cp: 3 });
      expect(putA.body.liveState.tempHp).toBe(4);
      // Channel Divinity (level 3) must be dropped from expendedFeatures at level 1 while Lay on Hands (level 1) remains
      expect(putA.body.liveState.expendedFeatures).toEqual({ 'paladin-lay-on-hands': 1 });
      // Spells normalized: deduplicated and prepared spells included in knownSpellIds
      expect(putA.body.spells).toEqual({
        knownSpellIds: ['bless', 'cure-wounds'],
        preparedSpellIds: ['cure-wounds'],
      });

      // Owner deletes character -> 204, subsequent GET -> 404
      const delA = await userA.delete(`/api/characters/${charId}`);
      expect(delA.status).toBe(204);

      const getAfterDelete = await userA.get(`/api/characters/${charId}`);
      expect(getAfterDelete.status).toBe(404);
    });
  });
});
