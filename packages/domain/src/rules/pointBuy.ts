import { ABILITY_KEYS, type AbilityKey, type AbilityScoreInput } from '../types/index.js';

export const POINT_BUY_BUDGET = 27;
export const POINT_BUY_MIN_SCORE = 8;
export const POINT_BUY_MAX_SCORE = 15;
export const STANDARD_ARRAY_VALUES: readonly number[] = Object.freeze([8, 10, 12, 13, 14, 15]);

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

export interface PointBuyOption {
  score: number;
  pointDelta: number;
  label: string;
  isCurrent: boolean;
}

export interface StandardArrayValidationResult {
  valid: boolean;
  assignedCount: number;
  remainingValues: number[];
  errors: string[];
}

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

export function canSetPointBuyScore(
  currentBase: number,
  targetBase: number,
  pointsRemaining: number,
): boolean {
  if (
    !Number.isInteger(currentBase) ||
    currentBase < POINT_BUY_MIN_SCORE ||
    currentBase > POINT_BUY_MAX_SCORE ||
    !Number.isInteger(targetBase) ||
    targetBase < POINT_BUY_MIN_SCORE ||
    targetBase > POINT_BUY_MAX_SCORE
  ) {
    return false;
  }
  if (targetBase <= currentBase) {
    return true;
  }
  const costDelta = getPointBuyCost(targetBase) - getPointBuyCost(currentBase);
  return pointsRemaining >= costDelta;
}

export function getPointBuyOptions(currentBase: number, pointsRemaining: number): PointBuyOption[] {
  if (
    !Number.isInteger(currentBase) ||
    currentBase < POINT_BUY_MIN_SCORE ||
    currentBase > POINT_BUY_MAX_SCORE
  ) {
    return [];
  }

  const currentCost = getPointBuyCost(currentBase);
  const options: PointBuyOption[] = [];

  for (let score = POINT_BUY_MIN_SCORE; score <= POINT_BUY_MAX_SCORE; score += 1) {
    const optionCost = getPointBuyCost(score);
    const pointDelta = currentCost - optionCost;
    const isCurrent = score === currentBase;

    if (!isCurrent && score > currentBase && optionCost - currentCost > pointsRemaining) {
      continue;
    }

    let label = String(score);
    if (pointDelta < 0) {
      const absDelta = Math.abs(pointDelta);
      label = `${score} (-${absDelta} ${absDelta === 1 ? 'Point' : 'Points'})`;
    } else if (pointDelta > 0) {
      label = `${score} (+${pointDelta} ${pointDelta === 1 ? 'Point' : 'Points'})`;
    }

    options.push({
      score,
      pointDelta,
      label,
      isCurrent,
    });
  }

  return options;
}

export function getRemainingStandardArrayValues(scores: PointBuyScoresInput): number[] {
  const remaining = [...STANDARD_ARRAY_VALUES];
  for (const baseScore of extractBaseScores(scores)) {
    const idx = remaining.indexOf(baseScore);
    if (idx !== -1) {
      remaining.splice(idx, 1);
    }
  }
  return remaining;
}

export function getAvailableStandardArrayValues(
  scores: Readonly<Record<AbilityKey, AbilityScoreInput>>,
  ability: AbilityKey,
): number[] {
  const remaining = [...STANDARD_ARRAY_VALUES];
  for (const key of ABILITY_KEYS) {
    if (key === ability) {
      continue;
    }
    const idx = remaining.indexOf(scores[key].baseScore);
    if (idx !== -1) {
      remaining.splice(idx, 1);
    }
  }
  return remaining;
}

export function validateStandardArray(
  scores: readonly AbilityScoreInput[] | Readonly<Record<AbilityKey, AbilityScoreInput>>,
): StandardArrayValidationResult {
  const list = toAbilityInputList(scores);
  const errors: string[] = [];

  if (list.length !== ABILITY_KEYS.length) {
    errors.push(`Expected ${ABILITY_KEYS.length} ability scores, received ${list.length}.`);
  }

  const remaining = [...STANDARD_ARRAY_VALUES];
  const seenAbilities = new Set<AbilityKey>();
  let assignedCount = 0;

  for (const entry of list) {
    if (seenAbilities.has(entry.ability)) {
      errors.push(`Duplicate ability key: ${entry.ability}.`);
    }
    seenAbilities.add(entry.ability);

    if (entry.baseScore === 0) {
      errors.push(`${entry.ability} has no Standard Array score assigned.`);
      continue;
    }

    const idx = remaining.indexOf(entry.baseScore);
    if (idx === -1) {
      errors.push(
        `${entry.ability} base score (${entry.baseScore}) is not an available Standard Array value.`,
      );
    } else {
      remaining.splice(idx, 1);
      assignedCount += 1;
    }
  }

  return {
    valid: errors.length === 0 && remaining.length === 0,
    assignedCount,
    remainingValues: remaining,
    errors,
  };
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
