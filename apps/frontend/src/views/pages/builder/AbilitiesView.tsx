import {
  ABILITY_KEYS,
  canDecrementBaseScore,
  canIncrementBaseScore,
  getAvailableStandardArrayValues,
  getPointBuyOptions,
  POINT_BUY_BUDGET,
  STANDARD_ARRAY_VALUES,
  type AbilityKey,
  type AbilityScoreInput,
  type BackgroundDto,
  type ClassDto,
  type DerivedAbilityScore,
} from '@magpies-hoard/domain';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AbilityGenerationMode } from '../../../viewmodels/builderViewModel';
import { AbilityStepper } from '../../components/AbilityStepper';
import { BuilderStepBar } from '../../components/BuilderStepBar';

export interface AbilitiesViewProps {
  abilityMode: AbilityGenerationMode;
  abilityScores: Record<AbilityKey, AbilityScoreInput>;
  derivedAbilities: Record<AbilityKey, DerivedAbilityScore>;
  pointsRemaining: number;
  standardArrayAssignedCount: number;
  standardArrayRemainingValues: number[];
  canContinue: boolean;
  selectedClass: ClassDto | null;
  selectedBackground: BackgroundDto | null;
  characterName?: string;
  editingCharacterId?: string | null;
  onSetCharacterName?: (name: string) => void;
  onSetAbilityMode: (mode: AbilityGenerationMode) => void;
  onSetBaseScore: (ability: AbilityKey, value: number) => void;
  onIncrement: (ability: AbilityKey) => void;
  onDecrement: (ability: AbilityKey) => void;
  onSetOtherModifier: (ability: AbilityKey, value: number) => void;
  onSetOverrideScore: (ability: AbilityKey, value: number | null) => void;
}

export function AbilitiesView({
  abilityMode,
  abilityScores,
  derivedAbilities,
  pointsRemaining,
  standardArrayAssignedCount,
  standardArrayRemainingValues,
  canContinue,
  selectedClass,
  selectedBackground,
  characterName = '',
  editingCharacterId = null,
  onSetCharacterName,
  onSetAbilityMode,
  onSetBaseScore,
  onIncrement,
  onDecrement,
  onSetOtherModifier,
  onSetOverrideScore,
}: AbilitiesViewProps) {
  const navigate = useNavigate();
  const [showCalcHelp, setShowCalcHelp] = useState(false);
  const [showMissing, setShowMissing] = useState(false);

  const keyStats = new Set<AbilityKey>(selectedClass?.keyStats ?? []);
  const firstKeyStat = ABILITY_KEYS.find((k) => keyStats.has(k)) ?? 'STR';
  const firstBonusStat = ABILITY_KEYS.find((k) => derivedAbilities[k].bonus > 0) ?? 'STR';
  const bonusSourceLabel = selectedBackground?.name ?? null;
  const isManual = abilityMode === 'manual';
  const isStandard = abilityMode === 'standard';

  const shouldHighlightBudget = showMissing && !canContinue;

  const standardArrayStatusText =
    standardArrayRemainingValues.length > 0
      ? `Standard Array: ${standardArrayAssignedCount} / ${STANDARD_ARRAY_VALUES.length} Assigned · Remaining: ${standardArrayRemainingValues.join(', ')}`
      : `Standard Array: ${standardArrayAssignedCount} / ${STANDARD_ARRAY_VALUES.length} Assigned`;

  const missingHintText = isManual
    ? 'Keep all base scores between 3 and 18'
    : isStandard
      ? 'Assign all 6 Standard Array scores (8, 10, 12, 13, 14, 15)'
      : 'Adjust Point Buy scores within the 27-point budget';

  return (
    <div className="mh-builder">
      <BuilderStepBar
        activeStep="abilities"
        characterName={characterName}
        onCharacterNameChange={onSetCharacterName}
        editingCharacterId={editingCharacterId}
      />

      <main className="mh-builder__container mh-abilities-page">
        <header className="mh-detail-header">
          <div>
            <p className="mh-chapter-eyebrow">CHAPTER IV &nbsp;—&nbsp; CORE ATTRIBUTES</p>
            <h1 className="mh-builder__title">Ability Scores</h1>
          </div>
          <div className="mh-abilities-cta">
            <div
              className={
                !canContinue ? 'mh-continue-wrap mh-continue-wrap--blocked' : 'mh-continue-wrap'
              }
              onClick={!canContinue ? () => setShowMissing(true) : undefined}
            >
              <button
                type="button"
                className="mh-btn-primary"
                disabled={!canContinue}
                onClick={() => navigate('/builder/equipment')}
              >
                Continue to Equipment →
              </button>
            </div>
            {shouldHighlightBudget && (
              <p className="mh-missing-hint" role="status">
                {missingHintText}
              </p>
            )}
          </div>
        </header>

        <div className="mh-abilities-toolbar" data-tour="abilities-methods">
          <div className="mh-abilities-tabs" role="tablist" aria-label="Ability generation method">
            <button
              type="button"
              role="tab"
              aria-selected={abilityMode === 'standard'}
              className={
                abilityMode === 'standard'
                  ? 'mh-abilities-tab mh-abilities-tab--active'
                  : 'mh-abilities-tab'
              }
              onClick={() => {
                setShowMissing(false);
                onSetAbilityMode('standard');
              }}
            >
              Standard Array
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={abilityMode === 'point-buy'}
              className={
                abilityMode === 'point-buy'
                  ? 'mh-abilities-tab mh-abilities-tab--active'
                  : 'mh-abilities-tab'
              }
              onClick={() => {
                setShowMissing(false);
                onSetAbilityMode('point-buy');
              }}
            >
              Point Buy ({POINT_BUY_BUDGET})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={abilityMode === 'manual'}
              className={
                abilityMode === 'manual'
                  ? 'mh-abilities-tab mh-abilities-tab--active'
                  : 'mh-abilities-tab'
              }
              onClick={() => {
                setShowMissing(false);
                onSetAbilityMode('manual');
              }}
            >
              Manual / Physical
            </button>
          </div>

          <div className="mh-abilities-meta">
            <span
              className={
                shouldHighlightBudget
                  ? 'mh-abilities-budget mh-missing-highlight'
                  : 'mh-abilities-budget'
              }
            >
              {isManual
                ? 'Physical Dice Mode (Base 3–18)'
                : isStandard
                  ? standardArrayStatusText
                  : `Points Remaining: ${pointsRemaining} / ${POINT_BUY_BUDGET}`}
            </span>
            <span className="mh-abilities-sep" aria-hidden="true">
              |
            </span>
            <button
              type="button"
              className="mh-abilities-calc-btn"
              aria-expanded={showCalcHelp}
              onClick={() => setShowCalcHelp((prev) => !prev)}
            >
              Score Calculations ▾
            </button>
          </div>
        </div>

        {showCalcHelp && (
          <div className="mh-abilities-calc-panel">
            <p>
              <strong>Standard Array:</strong> Assign each of 8, 10, 12, 13, 14, and 15 once across
              your six abilities using the score selector on each card.
            </p>
            <p>
              <strong>Point Buy Costs:</strong> 8 = 0 · 9 = 1 · 10 = 2 · 11 = 3 · 12 = 4 · 13 = 5 ·
              14 = 7 · 15 = 9 (27 points total).
            </p>
            <p>
              <strong>Modifier Formula:</strong> <code>floor((Total Score − 10) / 2)</code>. Switch
              to <strong>Manual / Physical</strong> to type or step base scores freely (3–18) for
              physical dice results, or use <strong>Override Score</strong> to set any final total
              (1–30).
            </p>
          </div>
        )}

        <div className="mh-abilities-grid" role="region" aria-label="Six core ability scores">
          {ABILITY_KEYS.map((key) => {
            const derived = derivedAbilities[key];
            return (
              <AbilityStepper
                key={key}
                abilityMode={abilityMode}
                derived={derived}
                isKeyStat={keyStats.has(key)}
                isTourKeyStatTarget={key === firstKeyStat}
                isTourBonusTarget={key === firstBonusStat}
                canIncrement={
                  isManual
                    ? derived.baseScore < 18
                    : canIncrementBaseScore(derived.baseScore, pointsRemaining)
                }
                canDecrement={
                  isManual ? derived.baseScore > 3 : canDecrementBaseScore(derived.baseScore)
                }
                bonusSourceLabel={bonusSourceLabel}
                standardArrayOptions={
                  isStandard ? getAvailableStandardArrayValues(abilityScores, key) : undefined
                }
                pointBuyOptions={
                  abilityMode === 'point-buy'
                    ? getPointBuyOptions(derived.baseScore, pointsRemaining)
                    : undefined
                }
                onIncrement={() => onIncrement(key)}
                onDecrement={() => onDecrement(key)}
                onChangeBaseScore={(val) => onSetBaseScore(key, val)}
                onChangeOtherModifier={(val) => onSetOtherModifier(key, val)}
                onChangeOverrideScore={(val) => onSetOverrideScore(key, val)}
              />
            );
          })}
        </div>
      </main>
    </div>
  );
}
