import { ABILITY_KEYS, type AbilityKey, type AbilityScoreInput } from '../types/index.js';

export const POINT_BUY_BUDGET = 27;
export const POINT_BUY_MIN_SCORE = 8;
export const POINT_BUY_MAX_SCORE = 15;

export const POINT_BUY_COSTS: Readonly<Record<number, number>> = Object.freeze({
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
});

export interface PointBuyValidationResult {
  valid: boolean;
  spent: number;
  remaining: number;
  pointsSpent: number;
  pointsRemaining: number;
  errors: string[];
}

export function getPointBuyCost(baseScore: number): number {
  if (
    !Number.isInteger(baseScore) ||
    baseScore < POINT_BUY_MIN_SCORE ||
    baseScore > POINT_BUY_MAX_SCORE
  ) {
    throw new RangeError(
      `Point Buy base score must be an integer between ${POINT_BUY_MIN_SCORE} and ${POINT_BUY_MAX_SCORE}, received ${baseScore}`,
    );
  }
  return POINT_BUY_COSTS[baseScore]!;
}

export type PointBuyScoresInput =
  | Readonly<Record<AbilityKey, number>>
  | Readonly<Record<AbilityKey, AbilityScoreInput>>
  | readonly AbilityScoreInput[];

function extractBaseScores(scores: PointBuyScoresInput): number[] {
  if (Array.isArray(scores)) {
    return scores.map((entry) => entry.baseScore);
  }
  const map = scores as Readonly<Record<AbilityKey, number | AbilityScoreInput>>;
  return ABILITY_KEYS.map((key) => {
    const val = map[key];
    return typeof val === 'number' ? val : val.baseScore;
  });
}

function toAbilityInputList(
  scores: readonly AbilityScoreInput[] | Readonly<Record<AbilityKey, AbilityScoreInput>>,
): readonly AbilityScoreInput[] {
  if (Array.isArray(scores)) {
    return scores;
  }
  const map = scores as Readonly<Record<AbilityKey, AbilityScoreInput>>;
  return ABILITY_KEYS.map((key) => map[key]);
}

export function calculatePointBuySpent(scores: PointBuyScoresInput): number {
  return extractBaseScores(scores).reduce((sum, score) => sum + getPointBuyCost(score), 0);
}

export function calculatePointBuyRemaining(scores: PointBuyScoresInput): number {
  return POINT_BUY_BUDGET - calculatePointBuySpent(scores);
}

export function canIncrementBaseScore(currentBase: number, pointsRemaining: number): boolean {
  if (
    !Number.isInteger(currentBase) ||
    currentBase < POINT_BUY_MIN_SCORE ||
    currentBase >= POINT_BUY_MAX_SCORE
  ) {
    return false;
  }
  const delta = getPointBuyCost(currentBase + 1) - getPointBuyCost(currentBase);
  return pointsRemaining >= delta;
}

export function canDecrementBaseScore(currentBase: number): boolean {
  return (
    Number.isInteger(currentBase) &&
    currentBase > POINT_BUY_MIN_SCORE &&
    currentBase <= POINT_BUY_MAX_SCORE
  );
}

export function validatePointBuy(
  scores: readonly AbilityScoreInput[] | Readonly<Record<AbilityKey, AbilityScoreInput>>,
): PointBuyValidationResult {
  const list = toAbilityInputList(scores);
  const errors: string[] = [];

  if (list.length !== ABILITY_KEYS.length) {
    errors.push(`Expected ${ABILITY_KEYS.length} ability scores, received ${list.length}.`);
  }

  let pointsSpent = 0;
  const seenAbilities = new Set<AbilityKey>();
  for (const entry of list) {
    if (seenAbilities.has(entry.ability)) {
      errors.push(`Duplicate ability key: ${entry.ability}.`);
    }
    seenAbilities.add(entry.ability);
    if (
      !Number.isInteger(entry.baseScore) ||
      entry.baseScore < POINT_BUY_MIN_SCORE ||
      entry.baseScore > POINT_BUY_MAX_SCORE
    ) {
      errors.push(
        `${entry.ability} base score (${entry.baseScore}) must be an integer between ${POINT_BUY_MIN_SCORE} and ${POINT_BUY_MAX_SCORE}.`,
      );
    } else {
      pointsSpent += getPointBuyCost(entry.baseScore);
    }
  }

  const pointsRemaining = POINT_BUY_BUDGET - pointsSpent;
  if (pointsSpent > POINT_BUY_BUDGET) {
    errors.push(`Point Buy budget exceeded: spent ${pointsSpent} of ${POINT_BUY_BUDGET} points.`);
  }

  return {
    valid: errors.length === 0,
    spent: pointsSpent,
    remaining: pointsRemaining,
    pointsSpent,
    pointsRemaining,
    errors,
  };
}
