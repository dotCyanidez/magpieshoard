import {
  ABILITY_KEYS,
  type AbilityKey,
  type AbilityScoreEntry,
  type AbilityScoresMap,
  type DerivedAbilityDto,
} from '../types/index.js';

const POINT_BUY_COSTS: Readonly<Record<number, number>> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};

export const POINT_BUY_MAX_BUDGET = 27;

/**
 * Pure D&D 5e (2024 SRD 5.2) Ability Score, Modifier, Point Buy, and Proficiency Bonus calculator.
 */
export class AbilityCalculator {
  public calculateTotalScore(entry: AbilityScoreEntry): number {
    if (entry.overrideScore !== null) {
      return entry.overrideScore;
    }
    return entry.base + entry.bonus + entry.otherModifier;
  }

  public calculateModifier(totalScore: number): number {
    return Math.floor((totalScore - 10) / 2);
  }

  public calculateProficiencyBonus(level: number): number {
    if (!Number.isInteger(level) || level < 1 || level > 20) {
      throw new RangeError(`Character level must be an integer between 1 and 20, got ${level}`);
    }
    return Math.ceil(level / 4) + 1;
  }

  public calculatePointBuyCost(scores: AbilityScoresMap): number {
    let total = 0;
    for (const key of ABILITY_KEYS) {
      const base = scores[key].base;
      const stepCost = POINT_BUY_COSTS[base];
      if (stepCost === undefined) {
        throw new RangeError(
          `Point Buy base score for ${key} must be between 8 and 15, got ${base}`,
        );
      }
      total += stepCost;
    }
    return total;
  }

  public deriveAbilities(scores: AbilityScoresMap): Record<AbilityKey, DerivedAbilityDto> {
    const result = {} as Record<AbilityKey, DerivedAbilityDto>;
    for (const key of ABILITY_KEYS) {
      const totalScore = this.calculateTotalScore(scores[key]);
      result[key] = {
        totalScore,
        modifier: this.calculateModifier(totalScore),
      };
    }
    return result;
  }
}
