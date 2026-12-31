import { describe, expect, it } from 'vitest';
import {
  ABILITY_KEYS,
  POINT_BUY_BUDGET,
  POINT_BUY_COSTS,
  POINT_BUY_MAX_SCORE,
  POINT_BUY_MIN_SCORE,
  STANDARD_ARRAY_VALUES,
  calculateAbilityModifier,
  calculatePointBuyRemaining,
  calculatePointBuySpent,
  canDecrementBaseScore,
  canIncrementBaseScore,
  canSetPointBuyScore,
  createDefaultAbilityScores,
  deriveAbilityScore,
  deriveAllAbilityScores,
  formatModifier,
  getAvailableStandardArrayValues,
  getPointBuyCost,
  getPointBuyOptions,
  getRemainingStandardArrayValues,
  parseBackgroundAbilityBonuses,
  validatePointBuy,
  validateStandardArray,
} from '../src/index.js';

describe('Domain Abilities — Point Buy & Derived Breakdown (MH-104)', () => {
  describe('Point Buy constants and cost table', () => {
    it('exports standard 2024 Point Buy bounds and 27-point budget', () => {
      expect(POINT_BUY_BUDGET).toBe(27);
      expect(POINT_BUY_MIN_SCORE).toBe(8);
      expect(POINT_BUY_MAX_SCORE).toBe(15);
      expect(POINT_BUY_COSTS).toEqual({
        8: 0,
        9: 1,
        10: 2,
        11: 3,
        12: 4,
        13: 5,
        14: 7,
        15: 9,
      });
    });

    it('returns the exact Point Buy cost for every valid score 8..15', () => {
      expect(getPointBuyCost(8)).toBe(0);
      expect(getPointBuyCost(9)).toBe(1);
      expect(getPointBuyCost(10)).toBe(2);
      expect(getPointBuyCost(11)).toBe(3);
      expect(getPointBuyCost(12)).toBe(4);
      expect(getPointBuyCost(13)).toBe(5);
      expect(getPointBuyCost(14)).toBe(7);
      expect(getPointBuyCost(15)).toBe(9);
    });

    it('throws RangeError for scores below 8, above 15, or non-integers', () => {
      expect(() => getPointBuyCost(7)).toThrow(RangeError);
      expect(() => getPointBuyCost(0)).toThrow(RangeError);
      expect(() => getPointBuyCost(-1)).toThrow(RangeError);
      expect(() => getPointBuyCost(16)).toThrow(RangeError);
      expect(() => getPointBuyCost(20)).toThrow(RangeError);
      expect(() => getPointBuyCost(10.5)).toThrow(RangeError);
      expect(() => getPointBuyCost(Number.NaN)).toThrow(RangeError);
    });
  });

  describe('Point Buy totals, budget remaining, and validation', () => {
    it('initializes all 6 abilities at baseScore 8 with 0 spent and 27 remaining', () => {
      const scores = createDefaultAbilityScores();

      for (const key of ABILITY_KEYS) {
        expect(scores[key]).toEqual({
          ability: key,
          baseScore: 8,
          bonus: 0,
          otherModifier: 0,
          overrideScore: null,
        });
      }

      expect(calculatePointBuySpent(scores)).toBe(0);
      expect(calculatePointBuyRemaining(scores)).toBe(27);
      expect(validatePointBuy(scores).valid).toBe(true);
    });

    it('calculates Standard Array (15, 14, 13, 12, 10, 8) as exactly 27 spent and 0 remaining', () => {
      const scores = createDefaultAbilityScores();
      scores.STR.baseScore = 15;
      scores.DEX.baseScore = 14;
      scores.CON.baseScore = 13;
      scores.INT.baseScore = 12;
      scores.WIS.baseScore = 10;
      scores.CHA.baseScore = 8;

      expect(calculatePointBuySpent(scores)).toBe(27);
      expect(calculatePointBuyRemaining(scores)).toBe(0);

      const result = validatePointBuy(scores);
      expect(result.valid).toBe(true);
      expect(result.spent).toBe(27);
      expect(result.remaining).toBe(0);
    });

    it('detects over-budget combinations (four 15s = 36 spent, -9 remaining)', () => {
      const scores = createDefaultAbilityScores();
      scores.STR.baseScore = 15;
      scores.DEX.baseScore = 15;
      scores.CON.baseScore = 15;
      scores.INT.baseScore = 15;

      expect(calculatePointBuySpent(scores)).toBe(36);
      expect(calculatePointBuyRemaining(scores)).toBe(-9);

      const result = validatePointBuy(scores);
      expect(result.valid).toBe(false);
      expect(result.spent).toBe(36);
      expect(result.remaining).toBe(-9);
    });
  });

  describe('canIncrementBaseScore and canDecrementBaseScore', () => {
    it('enforces max score 15 and next-step point delta affordability on increment', () => {
      expect(canIncrementBaseScore(15, 10)).toBe(false);
      expect(canIncrementBaseScore(15, 27)).toBe(false);

      // 13 -> 14 and 14 -> 15 each cost 2 points
      expect(canIncrementBaseScore(13, 1)).toBe(false);
      expect(canIncrementBaseScore(13, 2)).toBe(true);
      expect(canIncrementBaseScore(14, 1)).toBe(false);
      expect(canIncrementBaseScore(14, 2)).toBe(true);

      // 8..12 -> +1 costs 1 point
      expect(canIncrementBaseScore(8, 0)).toBe(false);
      expect(canIncrementBaseScore(8, 1)).toBe(true);
      expect(canIncrementBaseScore(12, 1)).toBe(true);
    });

    it('returns false at 8 and true for 9..15 on decrement', () => {
      expect(canDecrementBaseScore(8)).toBe(false);
      for (let score = 9; score <= 15; score += 1) {
        expect(canDecrementBaseScore(score)).toBe(true);
      }
    });
  });

  describe('Ability modifiers and formatting', () => {
    it('calculates modifiers accurately across low, odd, even, and high scores', () => {
      expect(calculateAbilityModifier(1)).toBe(-5);
      expect(calculateAbilityModifier(8)).toBe(-1);
      expect(calculateAbilityModifier(9)).toBe(-1);
      expect(calculateAbilityModifier(10)).toBe(0);
      expect(calculateAbilityModifier(11)).toBe(0);
      expect(calculateAbilityModifier(15)).toBe(2);
      expect(calculateAbilityModifier(16)).toBe(3);
      expect(calculateAbilityModifier(17)).toBe(3);
      expect(calculateAbilityModifier(20)).toBe(5);
      expect(calculateAbilityModifier(30)).toBe(10);
    });

    it('formats positive, zero, and negative modifiers with explicit signs', () => {
      expect(formatModifier(3)).toBe('+3');
      expect(formatModifier(0)).toBe('+0');
      expect(formatModifier(-1)).toBe('-1');
      expect(formatModifier(-5)).toBe('-5');
      expect(formatModifier(10)).toBe('+10');
    });
  });

  describe('deriveAbilityScore and deriveAllAbilityScores', () => {
    it('sums baseScore + bonus + otherModifier when overrideScore is null', () => {
      const derived = deriveAbilityScore({
        ability: 'STR',
        baseScore: 14,
        bonus: 2,
        otherModifier: 1,
        overrideScore: null,
      });

      expect(derived.totalScore).toBe(17);
      expect(derived.modifier).toBe(3);
      expect(formatModifier(derived.modifier)).toBe('+3');
    });

    it('gives overrideScore strict precedence over baseScore, bonus, and otherModifier', () => {
      const derived = deriveAbilityScore({
        ability: 'INT',
        baseScore: 8,
        bonus: 2,
        otherModifier: 1,
        overrideScore: 19,
      });

      expect(derived.totalScore).toBe(19);
      expect(derived.modifier).toBe(4);
      expect(formatModifier(derived.modifier)).toBe('+4');
    });

    it('derives all 6 ability scores in deriveAllAbilityScores', () => {
      const scores = createDefaultAbilityScores();
      scores.STR.baseScore = 15;
      scores.STR.bonus = 2;
      scores.INT.overrideScore = 19;

      const derivedAll = deriveAllAbilityScores(scores);

      expect(derivedAll.STR.totalScore).toBe(17);
      expect(derivedAll.STR.modifier).toBe(3);
      expect(derivedAll.DEX.totalScore).toBe(8);
      expect(derivedAll.DEX.modifier).toBe(-1);
      expect(derivedAll.INT.totalScore).toBe(19);
      expect(derivedAll.INT.modifier).toBe(4);
    });
  });

  describe('parseBackgroundAbilityBonuses', () => {
    it('parses +2/+1 and +1/+1/+1 background bonus choice IDs', () => {
      expect(parseBackgroundAbilityBonuses('str-2-con-1')).toEqual({ STR: 2, CON: 1 });
      expect(parseBackgroundAbilityBonuses('str-1-dex-1-con-1')).toEqual({
        STR: 1,
        DEX: 1,
        CON: 1,
      });
    });

    it('returns an empty map for undefined or empty input', () => {
      expect(parseBackgroundAbilityBonuses(undefined)).toEqual({});
      expect(parseBackgroundAbilityBonuses('')).toEqual({});
    });
  });

  describe('Point Buy dropdown options and affordability', () => {
    it('lists 8..15 with negative point costs when currentBase is 8 and 27 points remain', () => {
      const options = getPointBuyOptions(8, 27);
      expect(options.map((o) => o.label)).toEqual([
        '8',
        '9 (-1 Point)',
        '10 (-2 Points)',
        '11 (-3 Points)',
        '12 (-4 Points)',
        '13 (-5 Points)',
        '14 (-7 Points)',
        '15 (-9 Points)',
      ]);
      expect(options[0]?.isCurrent).toBe(true);
      expect(options[7]?.pointDelta).toBe(-9);
    });

    it('lists 8..15 with positive point refunds when currentBase is 15', () => {
      const options = getPointBuyOptions(15, 18);
      expect(options.map((o) => o.label)).toEqual([
        '8 (+9 Points)',
        '9 (+8 Points)',
        '10 (+7 Points)',
        '11 (+6 Points)',
        '12 (+5 Points)',
        '13 (+4 Points)',
        '14 (+2 Points)',
        '15',
      ]);
      expect(options[7]?.isCurrent).toBe(true);
      expect(options[0]?.pointDelta).toBe(9);
    });

    it('hides unaffordable higher scores when remaining points are limited', () => {
      // Current 12 (cost 4), 2 points left -> 13 costs +1 (ok), 14 costs +3 (hidden), 15 costs +5 (hidden)
      const options = getPointBuyOptions(12, 2);
      expect(options.map((o) => o.label)).toEqual([
        '8 (+4 Points)',
        '9 (+3 Points)',
        '10 (+2 Points)',
        '11 (+1 Point)',
        '12',
        '13 (-1 Point)',
      ]);
      expect(canSetPointBuyScore(12, 13, 2)).toBe(true);
      expect(canSetPointBuyScore(12, 14, 2)).toBe(false);
      expect(canSetPointBuyScore(12, 8, 0)).toBe(true);
    });
  });

  describe('Standard Array availability and validation', () => {
    it('tracks available values per ability and validates full assignment', () => {
      expect(STANDARD_ARRAY_VALUES).toEqual([8, 10, 12, 13, 14, 15]);
      const scores = createDefaultAbilityScores();
      for (const key of ABILITY_KEYS) {
        scores[key].baseScore = 0;
      }

      expect(getRemainingStandardArrayValues(scores)).toEqual([8, 10, 12, 13, 14, 15]);
      expect(validateStandardArray(scores).valid).toBe(false);
      expect(validateStandardArray(scores).assignedCount).toBe(0);

      scores.STR.baseScore = 10;
      expect(getAvailableStandardArrayValues(scores, 'STR')).toEqual([8, 10, 12, 13, 14, 15]);
      expect(getAvailableStandardArrayValues(scores, 'DEX')).toEqual([8, 12, 13, 14, 15]);
      expect(getRemainingStandardArrayValues(scores)).toEqual([8, 12, 13, 14, 15]);

      scores.DEX.baseScore = 15;
      scores.CON.baseScore = 14;
      scores.INT.baseScore = 8;
      scores.WIS.baseScore = 12;
      scores.CHA.baseScore = 13;

      const validation = validateStandardArray(scores);
      expect(validation.valid).toBe(true);
      expect(validation.assignedCount).toBe(6);
      expect(validation.remainingValues).toEqual([]);
    });
  });
});
