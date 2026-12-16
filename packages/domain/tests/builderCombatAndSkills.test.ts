import { describe, expect, it } from 'vitest';
import {
  ALL_SKILLS,
  calculateArmorClass,
  calculateCarryCapacityLb,
  calculateInitiative,
  calculateMaxHp,
  calculateProficiencyBonus,
  calculateTotalWeightLb,
  createDefaultAbilityScores,
  deriveAllAbilityScores,
  deriveCharacterSummary,
  derivePassiveSenses,
  deriveSavingThrows,
  deriveSkills,
} from '../src/index.js';

describe('Domain Combat, Skills & Character Summary Derivation (MH-105)', () => {
  describe('calculateProficiencyBonus', () => {
    it('returns the exact D&D 5e proficiency bonus across levels 1..20', () => {
      expect(calculateProficiencyBonus(1)).toBe(2);
      expect(calculateProficiencyBonus(4)).toBe(2);
      expect(calculateProficiencyBonus(5)).toBe(3);
      expect(calculateProficiencyBonus(8)).toBe(3);
      expect(calculateProficiencyBonus(9)).toBe(4);
      expect(calculateProficiencyBonus(12)).toBe(4);
      expect(calculateProficiencyBonus(13)).toBe(5);
      expect(calculateProficiencyBonus(16)).toBe(5);
      expect(calculateProficiencyBonus(17)).toBe(6);
      expect(calculateProficiencyBonus(20)).toBe(6);
    });
  });

  describe('calculateMaxHp', () => {
    it('calculates L1 Paladin HP (hitDie 10, CON +2) as 12 and 14 with Tough (+2/level)', () => {
      expect(
        calculateMaxHp({
          hitDie: 10,
          conModifier: 2,
          level: 1,
        }),
      ).toBe(12);

      expect(
        calculateMaxHp({
          hitDie: 10,
          conModifier: 2,
          level: 1,
          bonusPerLevel: 2,
        }),
      ).toBe(14);
    });

    it('calculates L5 Paladin HP using fixed average hit die per level after L1 (12 + 4 * (6 + 2) = 44)', () => {
      expect(
        calculateMaxHp({
          hitDie: 10,
          conModifier: 2,
          level: 5,
        }),
      ).toBe(44);
    });

    it('clamps HP gain to at least 1 HP per level even with severely negative CON modifier', () => {
      expect(
        calculateMaxHp({
          hitDie: 6,
          conModifier: -5,
          level: 1,
        }),
      ).toBe(1);

      expect(
        calculateMaxHp({
          hitDie: 6,
          conModifier: -5,
          level: 3,
        }),
      ).toBe(3);
    });
  });

  describe('calculateArmorClass', () => {
    it('calculates Heavy Armor (Chain Mail AC 16) + Shield (+2) ignoring DEX (+3) -> 18', () => {
      expect(
        calculateArmorClass({
          dexModifier: 3,
          equippedArmor: { armorType: 'heavy', baseAc: 16 },
          hasShield: true,
        }),
      ).toBe(18);
    });

    it('calculates Medium Armor (Scale Mail AC 14) capping DEX (+4 -> +2) -> 16', () => {
      expect(
        calculateArmorClass({
          dexModifier: 4,
          equippedArmor: { armorType: 'medium', baseAc: 14 },
          hasShield: false,
        }),
      ).toBe(16);
    });

    it('calculates Light Armor (Leather AC 11) + full DEX (+3) + Shield (+2) -> 16', () => {
      expect(
        calculateArmorClass({
          dexModifier: 3,
          equippedArmor: { armorType: 'light', baseAc: 11 },
          hasShield: true,
        }),
      ).toBe(16);
    });

    it('calculates default unarmored AC (10 + DEX +2) -> 12', () => {
      expect(
        calculateArmorClass({
          dexModifier: 2,
          equippedArmor: null,
          hasShield: false,
        }),
      ).toBe(12);
    });

    it('calculates Barbarian Unarmored Defense (10 + DEX +2 + CON +3 + Shield +2) -> 17', () => {
      expect(
        calculateArmorClass({
          dexModifier: 2,
          equippedArmor: null,
          hasShield: true,
          unarmoredDefenseAbility: 'CON',
          unarmoredAbilityModifier: 3,
        }),
      ).toBe(17);
    });

    it('calculates Monk Unarmored Defense (10 + DEX +3 + WIS +3, no shield) -> 16', () => {
      expect(
        calculateArmorClass({
          dexModifier: 3,
          equippedArmor: null,
          hasShield: false,
          unarmoredDefenseAbility: 'WIS',
          unarmoredAbilityModifier: 3,
        }),
      ).toBe(16);
    });
  });

  describe('calculateInitiative, calculateCarryCapacityLb, and calculateTotalWeightLb', () => {
    it('calculates initiative from DEX modifier plus optional bonus', () => {
      expect(calculateInitiative(0)).toBe(0);
      expect(calculateInitiative(3)).toBe(3);
      expect(calculateInitiative(-1)).toBe(-1);
      expect(calculateInitiative(2, 5)).toBe(7);
    });

    it('calculates carrying capacity as STR score * 15 lb (STR 17 -> 255 lb)', () => {
      expect(calculateCarryCapacityLb(17)).toBe(255);
      expect(calculateCarryCapacityLb(10)).toBe(150);
      expect(calculateCarryCapacityLb(8)).toBe(120);
    });

    it('sums total inventory weight across quantities', () => {
      expect(calculateTotalWeightLb([])).toBe(0);
      expect(
        calculateTotalWeightLb([
          { weightLb: 55, quantity: 1 },
          { weightLb: 6, quantity: 1 },
          { weightLb: 3, quantity: 1 },
          { weightLb: 2, quantity: 4 },
        ]),
      ).toBe(72);
    });
  });

  describe('ALL_SKILLS, deriveSavingThrows, deriveSkills, and derivePassiveSenses', () => {
    it('defines all 18 official D&D 5e skills with their governing abilities', () => {
      expect(ALL_SKILLS).toHaveLength(18);

      const skillIds = ALL_SKILLS.map((s) => s.id);
      expect(skillIds).toEqual(
        expect.arrayContaining([
          'acrobatics',
          'animal-handling',
          'arcana',
          'athletics',
          'deception',
          'history',
          'insight',
          'intimidation',
          'investigation',
          'medicine',
          'nature',
          'perception',
          'performance',
          'persuasion',
          'religion',
          'sleight-of-hand',
          'stealth',
          'survival',
        ]),
      );
    });

    it('adds proficiency bonus only to proficient saving throws', () => {
      const raw = createDefaultAbilityScores();
      raw.STR.baseScore = 15;
      raw.STR.bonus = 2; // 17 (+3)
      raw.DEX.baseScore = 10; // 10 (+0)
      raw.CON.baseScore = 14;
      raw.CON.bonus = 1; // 15 (+2)
      raw.INT.baseScore = 8; // 8 (-1)
      raw.WIS.baseScore = 10; // 10 (+0)
      raw.CHA.baseScore = 14; // 14 (+2)

      const derivedAbilities = deriveAllAbilityScores(raw);
      const saves = deriveSavingThrows(derivedAbilities, ['WIS', 'CHA'], 2);

      expect(saves.STR.proficient).toBe(false);
      expect(saves.STR.modifier).toBe(3);

      expect(saves.DEX.proficient).toBe(false);
      expect(saves.DEX.modifier).toBe(0);

      expect(saves.CON.proficient).toBe(false);
      expect(saves.CON.modifier).toBe(2);

      expect(saves.INT.proficient).toBe(false);
      expect(saves.INT.modifier).toBe(-1);

      expect(saves.WIS.proficient).toBe(true);
      expect(saves.WIS.modifier).toBe(2);

      expect(saves.CHA.proficient).toBe(true);
      expect(saves.CHA.modifier).toBe(4);
    });

    it('derives all 18 skills with proficiency (+PB), expertise (+2*PB), and passive senses', () => {
      const raw = createDefaultAbilityScores();
      raw.STR.baseScore = 15;
      raw.STR.bonus = 2; // 17 (+3)
      raw.INT.baseScore = 12; // 12 (+1)
      raw.WIS.baseScore = 14; // 14 (+2)
      raw.CHA.baseScore = 10; // 10 (+0)

      const derivedAbilities = deriveAllAbilityScores(raw);
      const skills = deriveSkills(
        derivedAbilities,
        ['athletics', 'perception', 'investigation'],
        2,
        ['perception'],
      );

      expect(skills).toHaveLength(18);

      const athletics = skills.find((s) => s.id === 'athletics');
      const perception = skills.find((s) => s.id === 'perception');
      const investigation = skills.find((s) => s.id === 'investigation');
      const insight = skills.find((s) => s.id === 'insight');
      const stealth = skills.find((s) => s.id === 'stealth');

      expect(athletics?.proficient).toBe(true);
      expect(athletics?.expertise).toBe(false);
      expect(athletics?.modifier).toBe(5); // +3 STR + 2 PB

      expect(perception?.proficient).toBe(true);
      expect(perception?.expertise).toBe(true);
      expect(perception?.modifier).toBe(6); // +2 WIS + 4 Expertise

      expect(investigation?.proficient).toBe(true);
      expect(investigation?.modifier).toBe(3); // +1 INT + 2 PB

      expect(insight?.proficient).toBe(false);
      expect(insight?.modifier).toBe(2); // +2 WIS

      expect(stealth?.proficient).toBe(false);
      expect(stealth?.modifier).toBe(-1); // -1 DEX (base 8)

      const passives = derivePassiveSenses(skills);
      expect(passives).toEqual({
        perception: 16, // 10 + 6
        investigation: 13, // 10 + 3
        insight: 12, // 10 + 2
      });
    });
  });

  describe('deriveCharacterSummary (end-to-end Rowan Halstead)', () => {
    it('computes complete combat stats, skills, passives, and encumbrance for Rowan Halstead (L1 Human Paladin)', () => {
      const abilities = createDefaultAbilityScores();
      abilities.STR.baseScore = 15;
      abilities.STR.bonus = 2; // 17 (+3)
      abilities.DEX.baseScore = 10; // 10 (+0)
      abilities.CON.baseScore = 14;
      abilities.CON.bonus = 1; // 15 (+2)
      abilities.INT.baseScore = 8; // 8 (-1)
      abilities.WIS.baseScore = 10; // 10 (+0)
      abilities.CHA.baseScore = 14; // 14 (+2)

      const summary = deriveCharacterSummary({
        level: 1,
        hitDie: 10,
        speedFt: 30,
        abilities,
        savingThrowProficiencies: ['WIS', 'CHA'],
        skillProficiencies: ['athletics', 'intimidation', 'perception'],
        equippedArmor: { armorType: 'heavy', baseAc: 16 },
        hasShield: true,
        unarmoredDefenseAbility: null,
        hpBonusPerLevel: 2,
        inventory: [
          { weightLb: 55, quantity: 1 }, // Chain Mail
          { weightLb: 6, quantity: 1 }, // Shield
          { weightLb: 3, quantity: 1 }, // Longsword
        ],
      });

      expect(summary.armorClass).toBe(18);
      expect(summary.maxHp).toBe(14);
      expect(summary.initiative).toBe(0);
      expect(summary.proficiencyBonus).toBe(2);
      expect(summary.speedFt).toBe(30);
      expect(summary.carryCapacityLb).toBe(255);
      expect(summary.totalWeightLb).toBe(64);

      expect(summary.abilities.STR.totalScore).toBe(17);
      expect(summary.abilities.STR.modifier).toBe(3);
      expect(summary.abilities.CON.totalScore).toBe(15);
      expect(summary.abilities.CON.modifier).toBe(2);
      expect(summary.abilities.CHA.totalScore).toBe(14);
      expect(summary.abilities.CHA.modifier).toBe(2);

      expect(summary.savingThrows.WIS.proficient).toBe(true);
      expect(summary.savingThrows.WIS.modifier).toBe(2);
      expect(summary.savingThrows.CHA.proficient).toBe(true);
      expect(summary.savingThrows.CHA.modifier).toBe(4);

      expect(summary.passiveSenses).toEqual({
        perception: 12,
        investigation: 9,
        insight: 10,
      });
    });

    it('uses safe defaults when optional armor, shield, expertise, and inventory fields are omitted', () => {
      const abilities = createDefaultAbilityScores();
      abilities.DEX.baseScore = 14; // +2
      const summary = deriveCharacterSummary({
        level: 1,
        hitDie: 8,
        speedFt: 30,
        abilities,
        savingThrowProficiencies: ['DEX'],
        skillProficiencies: [],
      });

      expect(summary.armorClass).toBe(12);
      expect(summary.maxHp).toBe(7); // 8 + (-1 CON)
      expect(summary.totalWeightLb).toBe(0);
      expect(summary.initiative).toBe(2);
    });
  });
});
