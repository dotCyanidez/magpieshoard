import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

const BASE_ABILITIES = {
  STR: { base: 14, bonus: 2, otherModifier: 0, overrideScore: null },
  DEX: { base: 12, bonus: 0, otherModifier: 0, overrideScore: null },
  CON: { base: 14, bonus: 1, otherModifier: 0, overrideScore: null },
  INT: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
  WIS: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
  CHA: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
};

async function registerUser(app: ReturnType<typeof createApp>, email: string) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email, password: 'Password123!', displayName: email.split('@')[0] });
  expect(res.status).toBe(201);
  return res.body.token as string;
}

describe('Characters + Private Homebrew Species & Classes Integration', () => {
  it('allows an owner to create, list, fetch, and live-patch a character using their own homebrew species and class', async () => {
    const app = createApp();
    const tokenA = await registerUser(app, 'hb-owner@example.com');

    const hbSpeciesRes = await request(app)
      .post('/api/homebrew')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'species',
        name: 'Moonkin',
        description: 'Nocturnal forest folk.',
        payload: {
          size: 'Medium',
          speedFt: 35,
          creatureType: 'Fey',
          traits: [{ id: 'moon-sight', name: 'Moon Sight', description: 'See in dim light.' }],
        },
      });
    expect(hbSpeciesRes.status).toBe(201);
    const hbSpeciesId = hbSpeciesRes.body.id as string;

    const hbClassRes = await request(app)
      .post('/api/homebrew')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'class',
        name: 'Stormblade',
        description: 'Tempest-infused warrior.',
        payload: {
          hitDie: 'd10',
          spellcasting: 'Half Caster (CHA)',
          keyStats: 'STR, CHA',
          savingThrows: 'STR, CON',
          features: [{ id: 'gale-cut', name: 'Gale Cut', level: 1, description: 'Wind strike.' }],
        },
      });
    expect(hbClassRes.status).toBe(201);
    const hbClassId = hbClassRes.body.id as string;

    const createCharRes = await request(app)
      .post('/api/characters')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: 'Lyra Storm',
        speciesId: hbSpeciesId,
        classId: hbClassId,
        level: 3,
        backgroundId: 'soldier',
        choices: { speciesChoices: {}, classChoices: {}, backgroundChoices: {} },
        abilityScores: BASE_ABILITIES,
        story: { useAlignment: false },
        equipment: [],
        spells: { knownSpellIds: [], preparedSpellIds: [] },
      });

    expect(createCharRes.status).toBe(201);
    expect(createCharRes.body.speciesId).toBe(hbSpeciesId);
    expect(createCharRes.body.classId).toBe(hbClassId);
    expect(createCharRes.body.derived.speedFt).toBe(35);
    // Level 3 d10 with CON 15 (+2): L1 = 10+2=12, L2..3 = 2*(6+2)=16 -> 28 HP
    expect(createCharRes.body.derived.maxHp).toBe(28);

    const listRes = await request(app)
      .get('/api/characters')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body[0]?.speciesName).toBe('Moonkin');
    expect(listRes.body[0]?.className).toBe('Stormblade');

    const patchRes = await request(app)
      .patch(`/api/characters/${createCharRes.body.id}/live-state`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ liveState: { currentHp: 20 } });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.liveState.currentHp).toBe(20);
  });

  it('blocks User B from creating a character with User A private homebrew species or class', async () => {
    const app = createApp();
    const tokenA = await registerUser(app, 'alice-hb@example.com');
    const tokenB = await registerUser(app, 'bob-hb@example.com');

    const hbSpeciesRes = await request(app)
      .post('/api/homebrew')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'species',
        name: 'Alice Secret Kin',
        description: 'Private.',
        payload: { size: 'Medium', speedFt: 30, traits: [] },
      });
    const hbClassRes = await request(app)
      .post('/api/homebrew')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'class',
        name: 'Alice Secret Class',
        description: 'Private.',
        payload: { hitDie: 'd8', spellcasting: 'None', features: [] },
      });

    const badSpeciesAttempt = await request(app)
      .post('/api/characters')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({
        name: 'Bob Intruder',
        speciesId: hbSpeciesRes.body.id,
        classId: 'fighter',
        level: 1,
        backgroundId: 'soldier',
        choices: { speciesChoices: {}, classChoices: {}, backgroundChoices: {} },
        abilityScores: BASE_ABILITIES,
        story: { useAlignment: false },
        equipment: [],
        spells: { knownSpellIds: [], preparedSpellIds: [] },
      });
    expect(badSpeciesAttempt.status).toBe(400);

    const badClassAttempt = await request(app)
      .post('/api/characters')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({
        name: 'Bob Intruder 2',
        speciesId: 'human',
        classId: hbClassRes.body.id,
        level: 1,
        backgroundId: 'soldier',
        choices: { speciesChoices: {}, classChoices: {}, backgroundChoices: {} },
        abilityScores: BASE_ABILITIES,
        story: { useAlignment: false },
        equipment: [],
        spells: { knownSpellIds: [], preparedSpellIds: [] },
      });
    expect(badClassAttempt.status).toBe(400);
  });
});
