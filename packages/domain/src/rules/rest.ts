import type { LiveStateDto, RulesFeatureDto } from '../types/index.js';

export interface ShortRestInput {
  liveState: LiveStateDto;
  maxHp: number;
  level: number;
  spellSlotRecovery: 'long_rest' | 'short_rest' | 'none';
  features: readonly RulesFeatureDto[];
  hitDiceSpent?: number;
  hitDiceHealed?: number;
}

export interface LongRestInput {
  liveState: LiveStateDto;
  maxHp: number;
  features: readonly RulesFeatureDto[];
}

/**
 * Pure D&D 5e (2024 SRD 5.2) Short Rest and Long Rest recovery calculator.
 * Physical Dice Only: accepts optional player-entered physical die healing total; never rolls dice.
 */
export class RestCalculator {
  public applyShortRest(input: ShortRestInput): LiveStateDto {
    const {
      liveState,
      maxHp,
      level,
      spellSlotRecovery,
      features,
      hitDiceSpent = 0,
      hitDiceHealed = 0,
    } = input;

    const remainingDice = Math.max(0, level - liveState.expendedHitDice);
    const spent = Math.max(0, Math.min(remainingDice, Math.floor(hitDiceSpent)));
    const nextExpendedHitDice = Math.min(level, liveState.expendedHitDice + spent);

    // D&D 5e (2024): Hit Point healing during a Short Rest requires spending at least 1 Hit Die
    // and each spent Hit Die restores at least 1 HP (even with a negative CON modifier).
    const heal = spent > 0 ? Math.max(spent, Math.floor(hitDiceHealed)) : 0;
    const nextCurrentHp = Math.min(maxHp, liveState.currentHp + heal);
    const nextDeathSaves =
      nextCurrentHp > 0 ? { successes: 0, failures: 0 } : { ...liveState.deathSaves };

    const shortRestFeatureIds = new Set(
      features.filter((f) => f.recharge === 'short_rest').map((f) => f.id),
    );
    const nextExpendedFeatures: Record<string, number> = {};
    for (const [featureId, used] of Object.entries(liveState.expendedFeatures)) {
      if (!shortRestFeatureIds.has(featureId)) {
        nextExpendedFeatures[featureId] = used;
      }
    }

    const nextExpendedSpellSlots =
      spellSlotRecovery === 'short_rest' ? {} : { ...liveState.expendedSpellSlots };

    return {
      ...liveState,
      currentHp: nextCurrentHp,
      expendedHitDice: nextExpendedHitDice,
      deathSaves: nextDeathSaves,
      expendedSpellSlots: nextExpendedSpellSlots,
      expendedFeatures: nextExpendedFeatures,
      savingThrowProficiencyOverrides: { ...liveState.savingThrowProficiencyOverrides },
      ...(liveState.skillProficiencyOverrides
        ? { skillProficiencyOverrides: { ...liveState.skillProficiencyOverrides } }
        : {}),
      currency: { ...liveState.currency },
      ...(liveState.creatureFavorites
        ? { creatureFavorites: { ...liveState.creatureFavorites } }
        : {}),
    };
  }

  public applyLongRest(input: LongRestInput): LiveStateDto {
    const { liveState, maxHp, features } = input;

    const restFeatureIds = new Set(
      features
        .filter((f) => f.recharge === 'short_rest' || f.recharge === 'long_rest')
        .map((f) => f.id),
    );
    const nextExpendedFeatures: Record<string, number> = {};
    for (const [featureId, used] of Object.entries(liveState.expendedFeatures)) {
      if (!restFeatureIds.has(featureId)) {
        nextExpendedFeatures[featureId] = used;
      }
    }

    return {
      ...liveState,
      currentHp: maxHp,
      tempHp: 0, // D&D 5e (2024) SRD 5.2: Temporary HP expires on a Long Rest
      expendedHitDice: 0, // D&D 5e (2024) SRD 5.2: Long Rest restores ALL spent Hit Dice
      deathSaves: { successes: 0, failures: 0 },
      expendedSpellSlots: {},
      expendedFeatures: nextExpendedFeatures,
      savingThrowProficiencyOverrides: { ...liveState.savingThrowProficiencyOverrides },
      ...(liveState.skillProficiencyOverrides
        ? { skillProficiencyOverrides: { ...liveState.skillProficiencyOverrides } }
        : {}),
      currency: { ...liveState.currency },
      ...(liveState.creatureFavorites
        ? { creatureFavorites: { ...liveState.creatureFavorites } }
        : {}),
    };
  }
}
