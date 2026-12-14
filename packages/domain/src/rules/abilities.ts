import { ABILITY_KEYS, type AbilityKey, type AbilityScoreInput } from '../types/index.js';
import { POINT_BUY_MIN_SCORE } from './pointBuy.js';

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
