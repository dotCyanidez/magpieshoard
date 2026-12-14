import {
  ABILITY_KEYS,
  type AbilityKey,
  type AbilityScoreEntry,
  type AbilityScoreInput,
  type AbilityScoresMap,
  type DerivedAbilityDto,
} from '../types/index.js';
import { POINT_BUY_MIN_SCORE } from './pointBuy.js';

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

export interface DerivedAbilityScore {
  ability: AbilityKey;
  baseScore: number;
  bonus: number;
  otherModifier: number;
  overrideScore: number | null;
  totalScore: number;
  modifier: number;
  formattedModifier: string;
}

export function calculateAbilityModifier(totalScore: number): number {
  return Math.floor((totalScore - 10) / 2);
}

export function formatModifier(modifier: number): string {
  return modifier >= 0 ? `+${modifier}` : String(modifier);
}

export function deriveAbilityScore(input: AbilityScoreInput): DerivedAbilityScore {
  const totalScore =
    input.overrideScore !== null
      ? input.overrideScore
      : input.baseScore + input.bonus + input.otherModifier;
  const modifier = calculateAbilityModifier(totalScore);

  return {
    ability: input.ability,
    baseScore: input.baseScore,
    bonus: input.bonus,
    otherModifier: input.otherModifier,
    overrideScore: input.overrideScore,
    totalScore,
    modifier,
    formattedModifier: formatModifier(modifier),
  };
}

export function deriveAllAbilityScores(
  inputs: readonly AbilityScoreInput[] | Readonly<Record<AbilityKey, AbilityScoreInput>>,
): Record<AbilityKey, DerivedAbilityScore> {
  const list: readonly AbilityScoreInput[] = Array.isArray(inputs)
    ? inputs
    : ABILITY_KEYS.map((key) => (inputs as Readonly<Record<AbilityKey, AbilityScoreInput>>)[key]);
  const result = {} as Record<AbilityKey, DerivedAbilityScore>;
  for (const input of list) {
    result[input.ability] = deriveAbilityScore(input);
  }
  return result;
}

export function createDefaultAbilityScores(): Record<AbilityKey, AbilityScoreInput> {
  const result = {} as Record<AbilityKey, AbilityScoreInput>;
  for (const ability of ABILITY_KEYS) {
    result[ability] = {
      ability,
      baseScore: POINT_BUY_MIN_SCORE,
      bonus: 0,
      otherModifier: 0,
      overrideScore: null,
    };
  }
  return result;
}

const ABILITY_KEY_SET = new Set<string>(ABILITY_KEYS);

/**
 * Parses SRD 5.2 background ability-bonus option IDs such as
 * `'str-2-con-1'` -> `{ STR: 2, CON: 1 }` or `'str-1-dex-1-con-1'` -> `{ STR: 1, DEX: 1, CON: 1 }`.
 */
export function parseBackgroundAbilityBonuses(
  optionId: string | undefined,
): Partial<Record<AbilityKey, number>> {
  if (!optionId) return {};
  const bonuses: Partial<Record<AbilityKey, number>> = {};
  const pattern = /(str|dex|con|int|wis|cha)-(\d+)/gi;
  let match: RegExpExecArray | null = pattern.exec(optionId);
  while (match !== null) {
    const key = match[1]!.toUpperCase();
    const amount = Number.parseInt(match[2]!, 10);
    if (ABILITY_KEY_SET.has(key) && Number.isInteger(amount) && amount > 0) {
      bonuses[key as AbilityKey] = amount;
    }
    match = pattern.exec(optionId);
  }
  return bonuses;
}
