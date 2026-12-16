import { describe, expect, it } from 'vitest';
import { AbilityCalculator, SpellcastingCalculator, type AbilityScoresMap } from '../src/index.js';

const CASTER_SCORES: AbilityScoresMap = {
  STR: { base: 8, bonus: 0, otherModifier: 0, overrideScore: null },
  DEX: { base: 14, bonus: 0, otherModifier: 0, overrideScore: null },
  CON: { base: 14, bonus: 0, otherModifier: 0, overrideScore: null },
  INT: { base: 15, bonus: 2, otherModifier: 0, overrideScore: null }, // 17 (+3)
  WIS: { base: 12, bonus: 0, otherModifier: 0, overrideScore: null }, // 12 (+1)
  CHA: { base: 14, bonus: 1, otherModifier: 0, overrideScore: null }, // 15 (+2)
};

describe('SpellcastingCalculator (D&D 5e 2024 SRD 5.2)', () => {
  const abilityCalc = new AbilityCalculator();
  const spellCalc = new SpellcastingCalculator();
  const derivedAbilities = abilityCalc.deriveAbilities(CASTER_SCORES);

  describe('getSpellSlotsForClass', () => {
    it('computes 2024 SRD 5.2 half-caster slots starting at Level 1 for Paladin and Ranger', () => {
      expect(spellCalc.getSpellSlotsForClass('paladin', 1)).toEqual({ '1': 2 });
      expect(spellCalc.getSpellSlotsForClass('ranger', 1)).toEqual({ '1': 2 });
      expect(spellCalc.getSpellSlotsForClass('paladin', 5)).toEqual({ '1': 4, '2': 2 });
      expect(spellCalc.getSpellSlotsForClass('paladin', 20)).toEqual({
        '1': 4,
        '2': 3,
        '3': 3,
        '4': 3,
        '5': 2,
      });
    });

    it('computes full-caster spell slot progression for Wizard, Cleric, Druid, Bard, and Sorcerer', () => {
      expect(spellCalc.getSpellSlotsForClass('wizard', 1)).toEqual({ '1': 2 });
      expect(spellCalc.getSpellSlotsForClass('wizard', 5)).toEqual({ '1': 4, '2': 3, '3': 2 });
      expect(spellCalc.getSpellSlotsForClass('cleric', 9)).toEqual({
        '1': 4,
        '2': 3,
        '3': 3,
        '4': 3,
        '5': 1,
      });
      expect(spellCalc.getSpellSlotsForClass('wizard', 20)).toEqual({
        '1': 4,
        '2': 3,
        '3': 3,
        '4': 3,
        '5': 3,
        '6': 2,
        '7': 2,
        '8': 1,
        '9': 1,
      });
    });

    it('computes Warlock Pact Magic slots accurately across levels', () => {
      expect(spellCalc.getSpellSlotsForClass('warlock', 1)).toEqual({ '1': 1 });
      expect(spellCalc.getSpellSlotsForClass('warlock', 2)).toEqual({ '1': 2 });
      expect(spellCalc.getSpellSlotsForClass('warlock', 5)).toEqual({ '3': 2 });
      expect(spellCalc.getSpellSlotsForClass('warlock', 11)).toEqual({ '5': 3 });
      expect(spellCalc.getSpellSlotsForClass('warlock', 17)).toEqual({ '5': 4 });
    });

    it('returns an empty slot map for non-spellcasting martial classes', () => {
      expect(spellCalc.getSpellSlotsForClass('fighter', 1)).toEqual({});
      expect(spellCalc.getSpellSlotsForClass('fighter', 20)).toEqual({});
      expect(spellCalc.getSpellSlotsForClass('barbarian', 5)).toEqual({});
      expect(spellCalc.getSpellSlotsForClass('monk', 10)).toEqual({});
      expect(spellCalc.getSpellSlotsForClass('rogue', 7)).toEqual({});
    });

    it('supports data-driven spellcastingProgression for custom homebrew classes without hardcoded IDs', () => {
      expect(spellCalc.getSpellSlotsForClass('homebrew-chronomancer', 5, 'full')).toEqual({
        '1': 4,
        '2': 3,
        '3': 2,
      });
      expect(spellCalc.getSpellSlotsForClass('homebrew-spellblade', 5, 'half')).toEqual({
        '1': 4,
        '2': 2,
      });
      expect(spellCalc.getSpellSlotsForClass('homebrew-hexweaver', 5, 'pact')).toEqual({
        '3': 2,
      });
      expect(spellCalc.getSpellSlotsForClass('homebrew-brawler', 5, 'none')).toEqual({});
    });
  });

  describe('calculateSpellSaveDc & calculateSpellAttackBonus', () => {
    it('returns null when class has no spellcasting ability', () => {
      expect(spellCalc.calculateSpellSaveDc(null, derivedAbilities, 2)).toBeNull();
      expect(spellCalc.calculateSpellAttackBonus(null, derivedAbilities, 2)).toBeNull();
    });

    it('computes Spell Save DC as 8 + PB + spellcasting modifier and Attack Bonus as PB + modifier', () => {
      // INT (+3), Level 5 (PB +3) -> Save DC 14, Attack +6
      expect(spellCalc.calculateSpellSaveDc('INT', derivedAbilities, 3)).toBe(14);
      expect(spellCalc.calculateSpellAttackBonus('INT', derivedAbilities, 3)).toBe(6);

      // WIS (+1), Level 1 (PB +2) -> Save DC 11, Attack +3
      expect(spellCalc.calculateSpellSaveDc('WIS', derivedAbilities, 2)).toBe(11);
      expect(spellCalc.calculateSpellAttackBonus('WIS', derivedAbilities, 2)).toBe(3);

      // CHA (+2), Level 9 (PB +4) -> Save DC 14, Attack +6
      expect(spellCalc.calculateSpellSaveDc('CHA', derivedAbilities, 4)).toBe(14);
      expect(spellCalc.calculateSpellAttackBonus('CHA', derivedAbilities, 4)).toBe(6);
    });
  });
});
