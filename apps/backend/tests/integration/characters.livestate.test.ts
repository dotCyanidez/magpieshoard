import crypto from 'node:crypto';
import type { Express } from 'express';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}@magpies-hoard.test`;
}

function makePaladinPayload(name = 'Ser Rowan') {
  return {
    name,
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
      hair: 'Dark brown',
      skin: 'Tan',
      eyes: 'Hazel',
      height: '5\'11"',
      age: '26',
      gender: 'Male',
      backstory: 'Watchman of the misty road.',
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
      {
        itemId: 'longsword',
        name: 'Longsword',
        quantity: 1,
        equipped: true,
        category: 'weapon',
        weightLb: 3,
      },
    ],
    spells: {
      knownSpellIds: ['bless', 'cure-wounds'],
      preparedSpellIds: ['bless', 'cure-wounds'],
    },
  };
}

describe('MH-301/MH-302/MH-303 — PATCH /api/characters/:id/live-state', () => {
  let app: Express;

  beforeAll(() => {
    process.env.JWT_SECRET = 'test-jwt-secret';
    app = createApp();
  });

  it('rejects unauthenticated requests (401) and cross-user patches (404)', async () => {
    const owner = request.agent(app);
    const other = request.agent(app);

    await owner.post('/api/auth/register').send({
      email: uniqueEmail('live-owner'),
      password: 'HoardPassword123!',
    });
    await other.post('/api/auth/register').send({
      email: uniqueEmail('live-other'),
      password: 'HoardPassword123!',
    });

    const created = await owner.post('/api/characters').send(makePaladinPayload());
    expect(created.status).toBe(201);
    const charId: string = created.body.id;

    const unauthRes = await request(app)
      .patch(`/api/characters/${charId}/live-state`)
      .send({ liveState: { currentHp: 5 } });
    expect(unauthRes.status).toBe(401);

    const otherRes = await other
      .patch(`/api/characters/${charId}/live-state`)
      .send({ liveState: { currentHp: 5 } });
    expect(otherRes.status).toBe(404);
  });

  it('clamps HP to 0..maxHp, tracks Death Saves at 0 HP, and auto-clears Death Saves when healed above 0', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      email: uniqueEmail('live-hp'),
      password: 'HoardPassword123!',
    });

    const created = await agent.post('/api/characters').send(makePaladinPayload());
    expect(created.status).toBe(201);
    const charId: string = created.body.id;
    expect(created.body.derived.maxHp).toBe(12);

    // Setting HP above maxHp clamps to maxHp (12)
    const overMaxRes = await agent.patch(`/api/characters/${charId}/live-state`).send({
      liveState: { currentHp: 99, tempHp: 5 },
    });
    expect(overMaxRes.status).toBe(200);
    expect(overMaxRes.body.liveState.currentHp).toBe(12);
    expect(overMaxRes.body.liveState.tempHp).toBe(5);

    // Dropping to 0 HP and marking Death Saves
    const downedRes = await agent.patch(`/api/characters/${charId}/live-state`).send({
      liveState: {
        currentHp: 0,
        tempHp: 0,
        deathSaves: { successes: 2, failures: 1 },
      },
    });
    expect(downedRes.status).toBe(200);
    expect(downedRes.body.liveState.currentHp).toBe(0);
    expect(downedRes.body.liveState.deathSaves).toEqual({ successes: 2, failures: 1 });

    // Healing above 0 HP automatically clears Death Saves
    const healedRes = await agent.patch(`/api/characters/${charId}/live-state`).send({
      liveState: { currentHp: 4 },
    });
    expect(healedRes.status).toBe(200);
    expect(healedRes.body.liveState.currentHp).toBe(4);
    expect(healedRes.body.liveState.deathSaves).toEqual({ successes: 0, failures: 0 });
  });

  it('persists saving throw overrides, level scaling, equipment toggles, spell slots, currency, and creature favorites', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      email: uniqueEmail('live-full'),
      password: 'HoardPassword123!',
    });

    const created = await agent.post('/api/characters').send(makePaladinPayload('Scaling Hero'));
    expect(created.status).toBe(201);
    const charId: string = created.body.id;

    // 1. Toggle STR Saving Throw override -> proficient becomes true and bonus increases by PB (+2)
    const saveOverrideRes = await agent.patch(`/api/characters/${charId}/live-state`).send({
      liveState: {
        savingThrowProficiencyOverrides: { STR: true },
      },
    });
    expect(saveOverrideRes.status).toBe(200);
    expect(saveOverrideRes.body.derived.savingThrows.STR).toMatchObject({
      bonus: 5, // +3 STR +2 PB
      proficient: true,
      proficiencyLevel: 'proficient',
    });

    // 1b. Override saving throw & skill to half proficiency and expertise at Level 1 (PB = +2 -> half = +1, exp = +4)
    const multiTierRes = await agent.patch(`/api/characters/${charId}/live-state`).send({
      liveState: {
        savingThrowProficiencyOverrides: { DEX: 'half' },
        skillProficiencyOverrides: { stealth: 'expertise', acrobatics: 'half' },
      },
    });
    expect(multiTierRes.status).toBe(200);
    expect(multiTierRes.body.derived.savingThrows.DEX).toMatchObject({
      bonus: 1,
      proficient: false,
      halfProficient: true,
      proficiencyLevel: 'half',
    });
    expect(multiTierRes.body.derived.skills.stealth).toMatchObject({
      bonus: 4,
      proficient: true,
      expertise: true,
      proficiencyLevel: 'expertise',
    });
    expect(multiTierRes.body.derived.skills.acrobatics).toMatchObject({
      bonus: 1,
      proficient: false,
      halfProficient: true,
      proficiencyLevel: 'half',
    });

    // 2. Unequip Shield -> AC drops by 2 while total weight remains unchanged
    const initialAc: number = saveOverrideRes.body.derived.armorClass;
    const unequippedShield = saveOverrideRes.body.equipment.map(
      (item: { itemId: string; equipped: boolean }) =>
        item.itemId === 'shield' ? { ...item, equipped: false } : item,
    );
    const equipRes = await agent.patch(`/api/characters/${charId}/live-state`).send({
      equipment: unequippedShield,
    });
    expect(equipRes.status).toBe(200);
    expect(equipRes.body.derived.armorClass).toBe(initialAc - 2);
    expect(equipRes.body.derived.totalWeightLb).toBe(64);

    // 3. Level up from 1 -> 5 and update spell slots, currency, and creature favorites
    const levelUpRes = await agent.patch(`/api/characters/${charId}/live-state`).send({
      level: 5,
      liveState: {
        expendedSpellSlots: { '1': 1 },
        expendedFeatures: { 'paladin-lay-on-hands': 1 },
        currency: { pp: 3, gp: 55, sp: 12, cp: 8 },
        creatureFavorites: { 'riding-horse': true },
      },
    });
    expect(levelUpRes.status).toBe(200);
    expect(levelUpRes.body.level).toBe(5);
    expect(levelUpRes.body.derived.proficiencyBonus).toBe(3);
    expect(levelUpRes.body.derived.maxHp).toBe(44); // 12 + 4 * (6 + 2)
    expect(levelUpRes.body.derived.spellSlotsMax).toEqual({ '1': 4, '2': 2 });

    // 4. Reload via GET /api/characters/:id and verify complete persistence
    const reloadRes = await agent.get(`/api/characters/${charId}`);
    expect(reloadRes.status).toBe(200);
    expect(reloadRes.body.level).toBe(5);
    expect(reloadRes.body.liveState.expendedSpellSlots).toEqual({ '1': 1 });
    expect(reloadRes.body.liveState.expendedFeatures).toEqual({ 'paladin-lay-on-hands': 1 });
    expect(reloadRes.body.liveState.currency).toEqual({ pp: 3, gp: 55, sp: 12, cp: 8 });
    expect(reloadRes.body.liveState.savingThrowProficiencyOverrides).toEqual({
      STR: true,
      DEX: 'half',
    });
    expect(reloadRes.body.liveState.skillProficiencyOverrides).toEqual({
      stealth: 'expertise',
      acrobatics: 'half',
    });
    // At Level 5, PB = +3 -> half proficiency adds floor(3/2) = +1; expertise adds 2*3 = +6
    expect(reloadRes.body.derived.skills.acrobatics.bonus).toBe(1);
    expect(reloadRes.body.derived.skills.stealth.bonus).toBe(6);
    expect(reloadRes.body.liveState.creatureFavorites).toEqual({ 'riding-horse': true });

    // 5. Expended spell slots are clamped to spellSlotsMax for the character's level
    const overSlotRes = await agent.patch(`/api/characters/${charId}/live-state`).send({
      liveState: {
        expendedSpellSlots: { '1': 99, '9': 2 },
      },
    });
    expect(overSlotRes.status).toBe(200);
    expect(overSlotRes.body.liveState.expendedSpellSlots).toEqual({ '1': 4 });

    // 6. Expended features clamp to unlocked maxUses and drop unknown feature IDs
    const overFeatRes = await agent.patch(`/api/characters/${charId}/live-state`).send({
      liveState: {
        expendedFeatures: { 'paladin-lay-on-hands': 99, 'unknown-feature-id': 5 },
      },
    });
    expect(overFeatRes.status).toBe(200);
    expect(overFeatRes.body.liveState.expendedFeatures).toEqual({ 'paladin-lay-on-hands': 1 });

    // 7. Death saves cannot be set while currentHp > 0
    const deathSaveWhileConscious = await agent.patch(`/api/characters/${charId}/live-state`).send({
      liveState: {
        deathSaves: { successes: 2, failures: 3 },
      },
    });
    expect(deathSaveWhileConscious.status).toBe(200);
    expect(deathSaveWhileConscious.body.liveState.deathSaves).toEqual({
      successes: 0,
      failures: 0,
    });

    // 8. Malformed non-UUID character ID returns 400
    const badUuidRes = await agent
      .patch('/api/characters/not-a-valid-uuid/live-state')
      .send({ liveState: { currentHp: 5 } });
    expect(badUuidRes.status).toBe(400);

    // 8b. Currency payload missing required pp, negative pp, fractional pp, or INT4 overflow returns 400
    const missingPpRes = await agent
      .patch(`/api/characters/${charId}/live-state`)
      .send({ liveState: { currency: { gp: 10, sp: 0, cp: 0 } } });
    expect(missingPpRes.status).toBe(400);

    const negativePpRes = await agent
      .patch(`/api/characters/${charId}/live-state`)
      .send({ liveState: { currency: { pp: -1, gp: 10, sp: 0, cp: 0 } } });
    expect(negativePpRes.status).toBe(400);

    const fractionalPpRes = await agent
      .patch(`/api/characters/${charId}/live-state`)
      .send({ liveState: { currency: { pp: 2.5, gp: 10, sp: 0, cp: 0 } } });
    expect(fractionalPpRes.status).toBe(400);

    const overflowPpRes = await agent
      .patch(`/api/characters/${charId}/live-state`)
      .send({ liveState: { currency: { pp: 2_147_483_648, gp: 10, sp: 0, cp: 0 } } });
    expect(overflowPpRes.status).toBe(400);

    // 8c. Short and Long Rest preserve platinum currency alongside gp/sp/cp
    const shortRestRes = await agent
      .post(`/api/characters/${charId}/rest`)
      .send({ restType: 'short', hitDiceSpent: 0, hitDiceHealed: 0 });
    expect(shortRestRes.status).toBe(200);
    expect(shortRestRes.body.liveState.currency).toEqual({ pp: 3, gp: 55, sp: 12, cp: 8 });

    const longRestRes = await agent
      .post(`/api/characters/${charId}/rest`)
      .send({ restType: 'long' });
    expect(longRestRes.status).toBe(200);
    expect(longRestRes.body.liveState.currency).toEqual({ pp: 3, gp: 55, sp: 12, cp: 8 });

    // 9. Spellbook updates: deduplicate IDs, ensure prepared spells are included in knownSpellIds, and persist
    const spellPatchRes = await agent.patch(`/api/characters/${charId}/live-state`).send({
      spells: {
        knownSpellIds: ['bless', 'bless', 'divine-smite'],
        preparedSpellIds: ['divine-smite', 'cure-wounds', 'cure-wounds'],
      },
    });
    expect(spellPatchRes.status).toBe(200);
    expect(spellPatchRes.body.spells).toEqual({
      knownSpellIds: ['bless', 'divine-smite', 'cure-wounds'],
      preparedSpellIds: ['divine-smite', 'cure-wounds'],
    });

    const spellReloadRes = await agent.get(`/api/characters/${charId}`);
    expect(spellReloadRes.status).toBe(200);
    expect(spellReloadRes.body.spells).toEqual({
      knownSpellIds: ['bless', 'divine-smite', 'cure-wounds'],
      preparedSpellIds: ['divine-smite', 'cure-wounds'],
    });

    // 10. Rules endpoints: invalid item category returns 400; /api/rules/feats returns 21 SRD 5.2 feats
    const badCatRes = await request(app).get('/api/rules/items?category=invalid-category');
    expect(badCatRes.status).toBe(400);

    const featsRes = await request(app).get('/api/rules/feats');
    expect(featsRes.status).toBe(200);
    expect(Array.isArray(featsRes.body)).toBe(true);
    expect(featsRes.body).toHaveLength(21);
    expect(featsRes.body.every((f: { source: string }) => f.source === 'srd-2024')).toBe(true);
  });
});
