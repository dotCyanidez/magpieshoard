import { describe, expect, it } from 'vitest';
import { RestCalculator, type LiveStateDto, type RulesFeatureDto } from '../src/index.js';

const SAMPLE_FEATURES: readonly RulesFeatureDto[] = [
  {
    id: 'paladin-channel-divinity',
    name: 'Channel Divinity',
    summary: 'Recharges on Short Rest.',
    description: 'Channel divine energy.',
    levelRequired: 3,
    recharge: 'short_rest',
    maxUses: 2,
  },
  {
    id: 'paladin-lay-on-hands',
    name: 'Lay on Hands',
    summary: 'Recharges on Long Rest.',
    description: 'Healing pool.',
    levelRequired: 1,
    recharge: 'long_rest',
    maxUses: 1,
  },
  {
    id: 'human-skillful',
    name: 'Skillful',
    summary: 'Passive feature.',
    description: 'Always active.',
    recharge: null,
    maxUses: null,
  },
];

function makeLiveState(overrides: Partial<LiveStateDto> = {}): LiveStateDto {
  return {
    currentHp: 14,
    tempHp: 3,
    expendedHitDice: 1,
    deathSaves: { successes: 0, failures: 0 },
    expendedSpellSlots: { '1': 2, '2': 1 },
    expendedFeatures: {
      'paladin-channel-divinity': 2,
      'paladin-lay-on-hands': 1,
    },
    savingThrowProficiencyOverrides: { STR: true },
    currency: { pp: 2, gp: 23, sp: 5, cp: 10 },
    ...overrides,
  };
}

describe('RestCalculator (D&D 5e 2024 SRD 5.2 Short & Long Rest)', () => {
  const restCalc = new RestCalculator();

  describe('applyShortRest', () => {
    it('resets short_rest features, preserves long_rest features and long_rest spell slots, and applies manual physical Hit Dice healing', () => {
      const before = makeLiveState({ currentHp: 14, expendedHitDice: 1 });

      const after = restCalc.applyShortRest({
        liveState: before,
        maxHp: 36,
        level: 4,
        spellSlotRecovery: 'long_rest',
        features: SAMPLE_FEATURES,
        hitDiceSpent: 2,
        hitDiceHealed: 15,
      });

      // Physical dice healing added cleanly up to maxHp
      expect(after.currentHp).toBe(29);
      expect(after.expendedHitDice).toBe(3);

      // Short-rest feature cleared, long-rest feature preserved
      expect(after.expendedFeatures['paladin-channel-divinity'] ?? 0).toBe(0);
      expect(after.expendedFeatures['paladin-lay-on-hands']).toBe(1);

      // Standard long_rest spell slots are NOT recovered on a Short Rest
      expect(after.expendedSpellSlots).toEqual({ '1': 2, '2': 1 });
      expect(after.currency).toEqual({ pp: 2, gp: 23, sp: 5, cp: 10 });
      expect(after.savingThrowProficiencyOverrides).toEqual({ STR: true });
    });

    it('restores Warlock Pact Magic spell slots when spellSlotRecovery is short_rest', () => {
      const warlockState = makeLiveState({
        currentHp: 20,
        expendedSpellSlots: { '3': 2 },
      });

      const after = restCalc.applyShortRest({
        liveState: warlockState,
        maxHp: 30,
        level: 5,
        spellSlotRecovery: 'short_rest',
        features: SAMPLE_FEATURES,
        hitDiceSpent: 0,
        hitDiceHealed: 0,
      });

      expect(after.expendedSpellSlots).toEqual({});
      expect(after.currentHp).toBe(20);
    });

    it('caps Short Rest healing at maxHp, caps expendedHitDice at character level, and clears deathSaves when healed above 0', () => {
      const downed = makeLiveState({
        currentHp: 0,
        expendedHitDice: 2,
        deathSaves: { successes: 2, failures: 1 },
      });

      const after = restCalc.applyShortRest({
        liveState: downed,
        maxHp: 24,
        level: 3,
        spellSlotRecovery: 'none',
        features: SAMPLE_FEATURES,
        hitDiceSpent: 5, // exceeds remaining Hit Dice
        hitDiceHealed: 40, // exceeds maxHp
      });

      expect(after.currentHp).toBe(24);
      expect(after.expendedHitDice).toBe(3);
      expect(after.deathSaves).toEqual({ successes: 0, failures: 0 });
    });

    it('does not heal HP when hitDiceSpent is 0 or when 0 Hit Dice remain', () => {
      const zeroSpent = restCalc.applyShortRest({
        liveState: makeLiveState({ currentHp: 10, expendedHitDice: 0 }),
        maxHp: 30,
        level: 3,
        spellSlotRecovery: 'none',
        features: SAMPLE_FEATURES,
        hitDiceSpent: 0,
        hitDiceHealed: 12,
      });
      expect(zeroSpent.currentHp).toBe(10);
      expect(zeroSpent.expendedHitDice).toBe(0);

      const noDiceLeft = restCalc.applyShortRest({
        liveState: makeLiveState({ currentHp: 10, expendedHitDice: 3 }),
        maxHp: 30,
        level: 3,
        spellSlotRecovery: 'none',
        features: SAMPLE_FEATURES,
        hitDiceSpent: 2,
        hitDiceHealed: 15,
      });
      expect(noDiceLeft.currentHp).toBe(10);
      expect(noDiceLeft.expendedHitDice).toBe(3);
    });
  });

  describe('applyLongRest', () => {
    it('restores full HP, clears tempHp & Death Saves, resets all Hit Dice (2024 rules), clears spell slots, and resets all rest features', () => {
      const battered = makeLiveState({
        currentHp: 0,
        tempHp: 5,
        expendedHitDice: 4,
        deathSaves: { successes: 1, failures: 2 },
        expendedSpellSlots: { '1': 4, '2': 2 },
        expendedFeatures: {
          'paladin-channel-divinity': 2,
          'paladin-lay-on-hands': 1,
        },
      });

      const after = restCalc.applyLongRest({
        liveState: battered,
        maxHp: 44,
        features: SAMPLE_FEATURES,
      });

      expect(after.currentHp).toBe(44);
      expect(after.tempHp).toBe(0);
      expect(after.deathSaves).toEqual({ successes: 0, failures: 0 });
      // D&D 5e (2024) SRD 5.2: Long Rest restores ALL spent Hit Dice
      expect(after.expendedHitDice).toBe(0);
      expect(after.expendedSpellSlots).toEqual({});
      expect(after.expendedFeatures['paladin-channel-divinity'] ?? 0).toBe(0);
      expect(after.expendedFeatures['paladin-lay-on-hands'] ?? 0).toBe(0);
      // Preserves player currency & save overrides
      expect(after.currency).toEqual({ pp: 2, gp: 23, sp: 5, cp: 10 });
      expect(after.savingThrowProficiencyOverrides).toEqual({ STR: true });
    });
  });
});
