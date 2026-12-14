import crypto from 'node:crypto';
import type { Express } from 'express';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}@magpies-hoard.test`;
}

function makeCharacterPayload(classId: 'paladin' | 'warlock', level = 5) {
  return {
    name: classId === 'warlock' ? 'Vesper Pactbound' : 'Garrick Dawnshield',
    speciesId: 'human',
    classId,
    level,
    backgroundId: 'soldier',
    choices: {
      speciesChoices: { 'human-skill': ['perception'] },
      classChoices: {},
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
      hair: 'Black',
      skin: 'Pale',
      eyes: 'Gray',
      height: '6\'0"',
      age: '29',
      gender: 'Non-binary',
      backstory: 'Rested by campfire under northern stars.',
    },
    equipment: [],
    spells: {
      knownSpellIds: [],
      preparedSpellIds: [],
    },
  };
}

describe('MH-401 — POST /api/characters/:id/rest (Short & Long Rest)', () => {
  let app: Express;

  beforeAll(() => {
    process.env.JWT_SECRET = 'test-jwt-secret';
    app = createApp();
  });

  it('returns 401 when unauthenticated and 404 when another user invokes rest', async () => {
    const owner = request.agent(app);
    const intruder = request.agent(app);

    await owner.post('/api/auth/register').send({
      email: uniqueEmail('rest-owner'),
      password: 'HoardPassword123!',
    });
    await intruder.post('/api/auth/register').send({
      email: uniqueEmail('rest-intruder'),
      password: 'HoardPassword123!',
    });

    const created = await owner.post('/api/characters').send(makeCharacterPayload('paladin', 5));
    expect(created.status).toBe(201);
    const charId: string = created.body.id;

    const unauthRes = await request(app)
      .post(`/api/characters/${charId}/rest`)
      .send({ restType: 'long' });
    expect(unauthRes.status).toBe(401);

    const intruderRes = await intruder
      .post(`/api/characters/${charId}/rest`)
      .send({ restType: 'long' });
    expect(intruderRes.status).toBe(404);
  });

  it('executes Short Rest with physical-dice hitDiceSpent/hitDiceHealed, resets short_rest features, and preserves long_rest resources', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      email: uniqueEmail('rest-short'),
      password: 'HoardPassword123!',
    });

    const created = await agent.post('/api/characters').send(makeCharacterPayload('paladin', 5));
    expect(created.status).toBe(201);
    const charId: string = created.body.id;
    const maxHp: number = created.body.derived.maxHp; // 44

    // Expend HP, spell slots, and both short-rest & long-rest features
    await agent.patch(`/api/characters/${charId}/live-state`).send({
      liveState: {
        currentHp: 18,
        expendedHitDice: 1,
        expendedSpellSlots: { '1': 2, '2': 1 },
        expendedFeatures: {
          'paladin-channel-divinity': 2,
          'paladin-lay-on-hands': 1,
        },
      },
    });

    const shortRestRes = await agent.post(`/api/characters/${charId}/rest`).send({
      restType: 'short',
      hitDiceSpent: 2,
      hitDiceHealed: 14,
    });

    expect(shortRestRes.status).toBe(200);
    expect(shortRestRes.body.liveState.currentHp).toBe(32); // 18 + 14 <= 44
    expect(shortRestRes.body.liveState.expendedHitDice).toBe(3); // 1 + 2
    expect(shortRestRes.body.liveState.expendedFeatures['paladin-channel-divinity'] ?? 0).toBe(0);
    expect(shortRestRes.body.liveState.expendedFeatures['paladin-lay-on-hands']).toBe(1);
    expect(shortRestRes.body.liveState.expendedSpellSlots).toEqual({ '1': 2, '2': 1 });

    // Confirm Short Rest persisted on subsequent GET
    const persisted = await agent.get(`/api/characters/${charId}`);
    expect(persisted.status).toBe(200);
    expect(persisted.body.liveState.currentHp).toBe(32);
    expect(persisted.body.derived.maxHp).toBe(maxHp);
  });

  it('recovers Warlock Pact Magic spell slots on Short Rest', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      email: uniqueEmail('rest-warlock'),
      password: 'HoardPassword123!',
    });

    const created = await agent.post('/api/characters').send(makeCharacterPayload('warlock', 5));
    expect(created.status).toBe(201);
    const charId: string = created.body.id;

    await agent.patch(`/api/characters/${charId}/live-state`).send({
      liveState: {
        expendedSpellSlots: { '3': 2 },
      },
    });

    const restRes = await agent.post(`/api/characters/${charId}/rest`).send({
      restType: 'short',
      hitDiceSpent: 0,
      hitDiceHealed: 0,
    });

    expect(restRes.status).toBe(200);
    expect(restRes.body.liveState.expendedSpellSlots).toEqual({});
  });

  it('executes Long Rest restoring full HP, clearing Death Saves, resetting all Hit Dice (2024 rules), spell slots, and features', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      email: uniqueEmail('rest-long'),
      password: 'HoardPassword123!',
    });

    const created = await agent.post('/api/characters').send(makeCharacterPayload('paladin', 5));
    expect(created.status).toBe(201);
    const charId: string = created.body.id;
    const maxHp: number = created.body.derived.maxHp;

    await agent.patch(`/api/characters/${charId}/live-state`).send({
      liveState: {
        currentHp: 0,
        expendedHitDice: 4,
        deathSaves: { successes: 2, failures: 2 },
        expendedSpellSlots: { '1': 4, '2': 2 },
        expendedFeatures: {
          'paladin-channel-divinity': 2,
          'paladin-lay-on-hands': 1,
        },
      },
    });

    const longRestRes = await agent
      .post(`/api/characters/${charId}/rest`)
      .send({ restType: 'long' });

    expect(longRestRes.status).toBe(200);
    expect(longRestRes.body.liveState.currentHp).toBe(maxHp);
    expect(longRestRes.body.liveState.deathSaves).toEqual({ successes: 0, failures: 0 });
    expect(longRestRes.body.liveState.expendedHitDice).toBe(0);
    expect(longRestRes.body.liveState.expendedSpellSlots).toEqual({});
    expect(longRestRes.body.liveState.expendedFeatures['paladin-channel-divinity'] ?? 0).toBe(0);
    expect(longRestRes.body.liveState.expendedFeatures['paladin-lay-on-hands'] ?? 0).toBe(0);

    // Verify Long Rest state persisted
    const afterReload = await agent.get(`/api/characters/${charId}`);
    expect(afterReload.status).toBe(200);
    expect(afterReload.body.liveState.currentHp).toBe(maxHp);
    expect(afterReload.body.liveState.expendedHitDice).toBe(0);
  });

  it('rejects free healing when hitDiceSpent is 0 and resets unlocked subclass short_rest features on Short Rest', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      email: uniqueEmail('rest-subclass'),
      password: 'HoardPassword123!',
    });

    const payload = makeCharacterPayload('paladin', 5);
    payload.choices.subclassId = 'oath-of-devotion';
    const created = await agent.post('/api/characters').send(payload);
    expect(created.status).toBe(201);
    const charId: string = created.body.id;

    await agent.patch(`/api/characters/${charId}/live-state`).send({
      liveState: {
        currentHp: 15,
        expendedFeatures: { 'devotion-sacred-weapon': 1 },
      },
    });

    const restRes = await agent.post(`/api/characters/${charId}/rest`).send({
      restType: 'short',
      hitDiceSpent: 0,
      hitDiceHealed: 25,
    });

    expect(restRes.status).toBe(200);
    // 0 hit dice spent -> HP must NOT increase
    expect(restRes.body.liveState.currentHp).toBe(15);
    // Subclass short_rest feature (Sacred Weapon) resets on Short Rest
    expect(restRes.body.liveState.expendedFeatures['devotion-sacred-weapon'] ?? 0).toBe(0);
  });
});
