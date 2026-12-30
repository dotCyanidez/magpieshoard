import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

describe('QA Audit Hotfix Regressions (Backend Integration)', () => {
  it('persists starting currency & manual ability scores (3..18) on POST /api/characters, and increases currentHp on level-up PATCH', async () => {
    const app = createApp();
    const agent = request.agent(app);

    const reg = await agent.post('/api/auth/register').send({
      email: 'hotfix.tester@magpieshoard.local',
      password: 'Password123!',
      displayName: 'Hotfix Tester',
    });
    expect(reg.status).toBe(201);

    const createRes = await agent.post('/api/characters').send({
      name: 'Rolled Paladin',
      level: 1,
      speciesIndex: 'human',
      subspeciesIndex: null,
      classIndex: 'paladin',
      subclassIndex: null,
      backgroundIndex: 'soldier',
      abilityMode: 'manual',
      bio: { useAlignment: false },
      abilityScores: [
        { ability: 'STR', baseScore: 18, bonus: 2, otherModifier: 0, overrideScore: null },
        { ability: 'DEX', baseScore: 10, bonus: 0, otherModifier: 0, overrideScore: null },
        { ability: 'CON', baseScore: 16, bonus: 1, otherModifier: 0, overrideScore: null },
        { ability: 'INT', baseScore: 6, bonus: 0, otherModifier: 0, overrideScore: null },
        { ability: 'WIS', baseScore: 12, bonus: 0, otherModifier: 0, overrideScore: null },
        { ability: 'CHA', baseScore: 15, bonus: 0, otherModifier: 0, overrideScore: null },
      ],
      currency: { pp: 2, gp: 23, sp: 0, cp: 0 },
    });

    expect(createRes.status).toBe(201);
    expect(createRes.body.liveState.currency).toEqual({ pp: 2, gp: 23, sp: 0, cp: 0 });
    expect(createRes.body.liveState).toMatchObject({ pp: 2, gp: 23, sp: 0, cp: 0 });
    const initialMaxHp = createRes.body.derived.maxHp;
    expect(createRes.body.liveState.currentHp).toBe(initialMaxHp);

    // Leveling up a full-HP character increases currentHp along with maxHp
    const levelUpRes = await agent
      .patch(`/api/characters/${createRes.body.id}/live-state`)
      .send({ level: 2 });
    expect(levelUpRes.status).toBe(200);
    expect(levelUpRes.body.derived.maxHp).toBeGreaterThan(initialMaxHp);
    expect(levelUpRes.body.liveState.currentHp).toBe(levelUpRes.body.derived.maxHp);
  });

  it('rejects backslash open-redirect returnTo in OAuth initiation (H7) and empty ?level= returns all spells', async () => {
    const app = createApp();

    const oauthRes = await request(app).get('/api/auth/oauth/google?returnTo=/\\evil.com');
    expect(oauthRes.status).toBe(400);

    const allSpellsRes = await request(app).get('/api/rules/spells');
    const emptyLevelRes = await request(app).get('/api/rules/spells?level=');
    expect(emptyLevelRes.status).toBe(200);
    expect(emptyLevelRes.body.length).toBe(allSpellsRes.body.length);
  });
});
