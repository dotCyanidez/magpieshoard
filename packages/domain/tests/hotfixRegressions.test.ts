import { describe, expect, it } from 'vitest';
import {
  CombatCalculator,
  MAX_CURRENCY_AMOUNT,
  RestCalculator,
  calculateArmorClass,
  createCharacterRequestSchema,
  createCharacterSchema,
  currencySchema,
  validatePointBuy,
  type EquipmentEntry,
  type LiveStateDto,
} from '../src/index.js';

describe('QA Audit Hotfix Regressions (Domain)', () => {
  const validScores = [
    { ability: 'STR' as const, baseScore: 15, bonus: 2, otherModifier: 0, overrideScore: null },
    { ability: 'DEX' as const, baseScore: 10, bonus: 0, otherModifier: 0, overrideScore: null },
    { ability: 'CON' as const, baseScore: 14, bonus: 1, otherModifier: 0, overrideScore: null },
    { ability: 'INT' as const, baseScore: 8, bonus: 0, otherModifier: 0, overrideScore: null },
    { ability: 'WIS' as const, baseScore: 10, bonus: 0, otherModifier: 0, overrideScore: null },
    { ability: 'CHA' as const, baseScore: 14, bonus: 0, otherModifier: 0, overrideScore: null },
  ];

  it('H1: allows base scores 3..18 when abilityMode is manual, rejects them in point-buy', () => {
    const manualScores = validScores.map((s, idx) =>
      idx === 0 ? { ...s, baseScore: 18 } : idx === 3 ? { ...s, baseScore: 6 } : s,
    );
    const basePayload = {
      name: 'Rolled Hero',
      level: 1,
      speciesIndex: 'human',
      classIndex: 'paladin',
      backgroundIndex: 'soldier',
      abilityScores: manualScores,
    };

    expect(createCharacterSchema.safeParse({ ...basePayload, abilityMode: 'manual' }).success).toBe(
      true,
    );
    expect(
      createCharacterSchema.safeParse({ ...basePayload, abilityMode: 'point-buy' }).success,
    ).toBe(false);

    const requestPayload = {
      name: 'Rolled Hero',
      speciesId: 'human',
      classId: 'paladin',
      level: 1,
      backgroundId: 'soldier',
      choices: { speciesChoices: {}, classChoices: {}, backgroundChoices: {}, subclassId: null },
      abilityScores: {
        STR: { base: 18, bonus: 2, otherModifier: 0, overrideScore: null },
        DEX: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
        CON: { base: 14, bonus: 1, otherModifier: 0, overrideScore: null },
        INT: { base: 6, bonus: 0, otherModifier: 0, overrideScore: null },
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
      currency: { pp: 0, gp: 23, sp: 0, cp: 0 },
    };

    expect(
      createCharacterRequestSchema.safeParse({ ...requestPayload, abilityMode: 'manual' }).success,
    ).toBe(true);
    expect(
      createCharacterRequestSchema.safeParse({ ...requestPayload, abilityMode: 'point-buy' })
        .success,
    ).toBe(false);
  });

  it('H2: rejects duplicate ability keys and > +3 total background bonuses', () => {
    const duplicateKeys = Array.from({ length: 6 }, () => ({
      ability: 'STR' as const,
      baseScore: 10,
      bonus: 0,
      otherModifier: 0,
      overrideScore: null,
    }));
    expect(validatePointBuy(duplicateKeys).valid).toBe(false);
    expect(
      createCharacterSchema.safeParse({
        name: 'Dup',
        level: 1,
        speciesIndex: 'human',
        classIndex: 'paladin',
        backgroundIndex: 'soldier',
        abilityScores: duplicateKeys,
      }).success,
    ).toBe(false);

    const excessBonus = validScores.map((s) => ({ ...s, bonus: 2 }));
    expect(
      createCharacterSchema.safeParse({
        name: 'Excess Bonus',
        level: 1,
        speciesIndex: 'human',
        classIndex: 'paladin',
        backgroundIndex: 'soldier',
        abilityScores: excessBonus,
      }).success,
    ).toBe(false);
  });

  it('H3 & H4: Monk Unarmored Defense ignores WIS with a shield and shield with category armor is not double-counted', () => {
    expect(
      calculateArmorClass({
        dexModifier: 3,
        wisModifier: 4,
        hasShield: true,
        unarmoredDefenseAbility: 'WIS',
      }),
    ).toBe(15); // 10 + 3 DEX + 2 shield (no WIS)

    const calc = new CombatCalculator();
    const weirdShield: EquipmentEntry[] = [
      {
        itemId: 'shield',
        name: 'Shield',
        quantity: 1,
        equipped: true,
        category: 'armor',
        weightLb: 6,
        acBase: 2,
        armorType: 'shield',
      },
    ];
    expect(calc.calculateArmorClass(3, 1, 1, weirdShield, null)).toBe(15); // 10 + 3 DEX + 2 shield, NOT 4
  });

  it('Short Rest enforces minimum 1 HP per spent Hit Die when hitDiceHealed is 0', () => {
    const restCalc = new RestCalculator();
    const state: LiveStateDto = {
      currentHp: 5,
      tempHp: 0,
      expendedHitDice: 0,
      deathSaves: { successes: 0, failures: 0 },
      expendedSpellSlots: {},
      expendedFeatures: {},
      savingThrowProficiencyOverrides: {},
      currency: { pp: 0, gp: 0, sp: 0, cp: 0 },
    };
    const after = restCalc.applyShortRest({
      liveState: state,
      maxHp: 20,
      level: 3,
      spellSlotRecovery: 'none',
      features: [],
      hitDiceSpent: 2,
      hitDiceHealed: 0,
    });
    expect(after.currentHp).toBe(7);
    expect(after.expendedHitDice).toBe(2);
  });

  it('requires non-negative 32-bit integer pp in currencySchema alongside gp, sp, cp', () => {
    expect(currencySchema.safeParse({ pp: 0, gp: 23, sp: 0, cp: 0 }).success).toBe(true);
    expect(currencySchema.safeParse({ pp: 5, gp: 10, sp: 2, cp: 1 }).success).toBe(true);
    expect(currencySchema.safeParse({ pp: MAX_CURRENCY_AMOUNT, gp: 0, sp: 0, cp: 0 }).success).toBe(
      true,
    );
    expect(
      currencySchema.safeParse({ pp: MAX_CURRENCY_AMOUNT + 1, gp: 0, sp: 0, cp: 0 }).success,
    ).toBe(false);
    expect(currencySchema.safeParse({ gp: 23, sp: 0, cp: 0 }).success).toBe(false);
    expect(currencySchema.safeParse({ pp: -1, gp: 0, sp: 0, cp: 0 }).success).toBe(false);
    expect(currencySchema.safeParse({ pp: 1.5, gp: 0, sp: 0, cp: 0 }).success).toBe(false);
  });
});
