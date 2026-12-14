import { describe, expect, it } from 'vitest';
import { AbilityCalculator, type AbilityScoreEntry, type AbilityScoresMap } from '../src/index.js';

function makeAbilityEntry(overrides: Partial<AbilityScoreEntry> = {}): AbilityScoreEntry {
  return {
    base: 10,
    bonus: 0,
    otherModifier: 0,
    overrideScore: null,
    ...overrides,
  };
}

function makeAbilityMap(
  bases: Record<'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA', number>,
): AbilityScoresMap {
  return {
    STR: makeAbilityEntry({ base: bases.STR }),
    DEX: makeAbilityEntry({ base: bases.DEX }),
    CON: makeAbilityEntry({ base: bases.CON }),
    INT: makeAbilityEntry({ base: bases.INT }),
    WIS: makeAbilityEntry({ base: bases.WIS }),
    CHA: makeAbilityEntry({ base: bases.CHA }),
  };
}

describe('AbilityCalculator (D&D 5e 2024 SRD 5.2)', () => {
  const calculator = new AbilityCalculator();

  describe('calculateTotalScore', () => {
    it('sums base + bonus + otherModifier when overrideScore is null', () => {
      const entry = makeAbilityEntry({
        base: 15,
        bonus: 2,
        otherModifier: 1,
        overrideScore: null,
      });

      expect(calculator.calculateTotalScore(entry)).toBe(18);
    });

    it('applies negative otherModifier correctly when overrideScore is null', () => {
      const entry = makeAbilityEntry({
        base: 12,
        bonus: 0,
        otherModifier: -2,
        overrideScore: null,
      });

      expect(calculator.calculateTotalScore(entry)).toBe(10);
    });

    it('uses overrideScore with strict precedence over base + bonus + otherModifier', () => {
      const entry = makeAbilityEntry({
        base: 8,
        bonus: 2,
        otherModifier: 1,
        overrideScore: 19,
      });

      expect(calculator.calculateTotalScore(entry)).toBe(19);
    });
  });

  describe('calculateModifier', () => {
    it.each([
      [1, -5],
      [8, -1],
      [9, -1],
      [10, 0],
      [11, 0],
      [12, 1],
      [14, 2],
      [15, 2],
      [17, 3],
      [18, 4],
      [20, 5],
      [30, 10],
    ])('maps total score %i to modifier %i via floor((score - 10) / 2)', (score, expectedMod) => {
      expect(calculator.calculateModifier(score)).toBe(expectedMod);
    });
  });

  describe('calculateProficiencyBonus', () => {
    it.each([
      [1, 2],
      [4, 2],
      [5, 3],
      [8, 3],
      [9, 4],
      [12, 4],
      [13, 5],
      [16, 5],
      [17, 6],
      [20, 6],
    ])('returns +%i proficiency bonus at character level %i', (level, expectedBonus) => {
      expect(calculator.calculateProficiencyBonus(level)).toBe(expectedBonus);
    });

    it('throws for levels outside 1..20', () => {
      expect(() => calculator.calculateProficiencyBonus(0)).toThrow();
      expect(() => calculator.calculateProficiencyBonus(21)).toThrow();
    });
  });

  describe('calculatePointBuyCost', () => {
    it('returns 0 when all six ability base scores are 8', () => {
      const scores = makeAbilityMap({ STR: 8, DEX: 8, CON: 8, INT: 8, WIS: 8, CHA: 8 });
      expect(calculator.calculatePointBuyCost(scores)).toBe(0);
    });

    it('returns 27 for standard array (15, 14, 13, 12, 10, 8)', () => {
      const scores = makeAbilityMap({ STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 });
      // 9 + 7 + 5 + 4 + 2 + 0 = 27
      expect(calculator.calculatePointBuyCost(scores)).toBe(27);
    });

    it('returns 27 for Rowan Halstead demo spread (15, 10, 14, 8, 10, 14)', () => {
      const scores = makeAbilityMap({ STR: 15, DEX: 10, CON: 14, INT: 8, WIS: 10, CHA: 14 });
      // 9 + 2 + 7 + 0 + 2 + 7 = 27
      expect(calculator.calculatePointBuyCost(scores)).toBe(27);
    });

    it('prices each individual base score step from 8..15 accurately (0,1,2,3,4,5,7,9)', () => {
      const expectedPerScore: Array<[number, number]> = [
        [8, 0],
        [9, 1],
        [10, 2],
        [11, 3],
        [12, 4],
        [13, 5],
        [14, 7],
        [15, 9],
      ];

      for (const [score, expectedCost] of expectedPerScore) {
        const scores = makeAbilityMap({ STR: score, DEX: 8, CON: 8, INT: 8, WIS: 8, CHA: 8 });
        expect(calculator.calculatePointBuyCost(scores)).toBe(expectedCost);
      }
    });

    it('ignores background bonus, otherModifier, and overrideScore when computing Point Buy base cost', () => {
      const scores: AbilityScoresMap = {
        STR: makeAbilityEntry({ base: 15, bonus: 2, otherModifier: 1, overrideScore: 20 }),
        DEX: makeAbilityEntry({ base: 10, bonus: 0 }),
        CON: makeAbilityEntry({ base: 14, bonus: 1 }),
        INT: makeAbilityEntry({ base: 8 }),
        WIS: makeAbilityEntry({ base: 10 }),
        CHA: makeAbilityEntry({ base: 14 }),
      };

      expect(calculator.calculatePointBuyCost(scores)).toBe(27);
    });

    it('rejects base scores below 8 or above 15', () => {
      const tooLow = makeAbilityMap({ STR: 7, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10 });
      const tooHigh = makeAbilityMap({ STR: 16, DEX: 8, CON: 8, INT: 8, WIS: 8, CHA: 8 });

      expect(() => calculator.calculatePointBuyCost(tooLow)).toThrow();
      expect(() => calculator.calculatePointBuyCost(tooHigh)).toThrow();
    });

    it('identifies spreads exceeding the 27-point budget (either throwing or returning > 27)', () => {
      const overBudget = makeAbilityMap({ STR: 15, DEX: 15, CON: 15, INT: 15, WIS: 15, CHA: 15 });

      let cost: number | undefined;
      let threw = false;
      try {
        cost = calculator.calculatePointBuyCost(overBudget);
      } catch {
        threw = true;
      }

      expect(threw || (cost !== undefined && cost > 27)).toBe(true);
    });
  });

  describe('deriveAbilities', () => {
    it('derives totalScore and modifier for all 6 abilities including overrides', () => {
      const scores: AbilityScoresMap = {
        STR: makeAbilityEntry({ base: 15, bonus: 2 }),
        DEX: makeAbilityEntry({ base: 10 }),
        CON: makeAbilityEntry({ base: 14, bonus: 1 }),
        INT: makeAbilityEntry({ base: 8, overrideScore: 19 }),
        WIS: makeAbilityEntry({ base: 10 }),
        CHA: makeAbilityEntry({ base: 14 }),
      };

      const derived = calculator.deriveAbilities(scores);

      expect(derived).toEqual({
        STR: { totalScore: 17, modifier: 3 },
        DEX: { totalScore: 10, modifier: 0 },
        CON: { totalScore: 15, modifier: 2 },
        INT: { totalScore: 19, modifier: 4 },
        WIS: { totalScore: 10, modifier: 0 },
        CHA: { totalScore: 14, modifier: 2 },
      });
    });
  });
});
