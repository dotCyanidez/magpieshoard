import type { Express } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

async function registerUser(app: Express, email: string): Promise<string> {
  const res = await request(app).post('/api/auth/register').send({
    email,
    password: 'TestPassword123!',
    displayName: 'HP Tester',
  });
  expect(res.status).toBe(201);
  return res.body.token as string;
}

function makePayload(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Tordek Ironwall',
    speciesId: 'human',
    classId: 'paladin',
    level: 4,
    backgroundId: 'soldier',
    hpMode: 'rolled',
    hpRolls: { '2': 9, '3': 3, '4': 10 },
    choices: {
      speciesChoices: { 'human-skill': ['perception'] },
      classChoices: { 'paladin-skill': ['persuasion'] },
      backgroundChoices: { 'soldier-ability-bonus': ['str-2-con-1'] },
      subclassId: null,
    },
    abilityScores: {
      STR: { base: 14, bonus: 0, otherModifier: 0, overrideScore: null },
      DEX: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
      CON: { base: 14, bonus: 0, otherModifier: 0, overrideScore: null }, // +2
      INT: { base: 8, bonus: 0, otherModifier: 0, overrideScore: null },
      WIS: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
      CHA: { base: 14, bonus: 0, otherModifier: 0, overrideScore: null },
    },
    story: {
      useAlignment: false,
      alignment: null,
      hair: '',
      skin: '',
      eyes: '',
      height: '',
      age: '',
      gender: '',
      backstory: '',
    },
    equipment: [],
    spells: { knownSpellIds: [], preparedSpellIds: [] },
    ...overrides,
  };
}

describe('Characters — HP Calculation Mode (Fixed vs. Rolled per Level)', () => {
  it('persists rolled HP mode & per-level rolls on POST, preserves them on live-state PATCH, and recalculates on PUT to fixed', async () => {
    const app = createApp();
    const token = await registerUser(app, 'hp-mode-tester@example.com');

    // Paladin d10, Lv 4, CON 14 (+2), rolled {2: 9, 3: 3, 4: 10} -> 12 + 11 + 5 + 12 = 40
    const createRes = await request(app)
      .post('/api/characters')
      .set('Authorization', `Bearer ${token}`)
      .send(makePayload());

    expect(createRes.status).toBe(201);
    expect(createRes.body.hpMode).toBe('rolled');
    expect(createRes.body.hpRolls).toEqual({ '2': 9, '3': 3, '4': 10 });
    expect(createRes.body.derived.maxHp).toBe(40);
    expect(createRes.body.liveState.currentHp).toBe(40);

    const charId = createRes.body.id as string;

    const patchRes = await request(app)
      .patch(`/api/characters/${charId}/live-state`)
      .set('Authorization', `Bearer ${token}`)
      .send({ liveState: { currentHp: 38 } });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.derived.maxHp).toBe(40);
    expect(patchRes.body.liveState.currentHp).toBe(38);

    // Switch back to fixed via PUT -> 12 + 3 * (6 + 2) = 36, currentHp clamped to 36
    const updateRes = await request(app)
      .put(`/api/characters/${charId}`)
      .set('Authorization', `Bearer ${token}`)
      .send(makePayload({ hpMode: 'fixed' }));
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.hpMode).toBe('fixed');
    expect(updateRes.body.derived.maxHp).toBe(36);
    expect(updateRes.body.liveState.currentHp).toBe(36);
  });
});
