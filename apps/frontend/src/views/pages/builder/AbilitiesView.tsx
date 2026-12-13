import {
  ABILITY_KEYS,
  canDecrementBaseScore,
  canIncrementBaseScore,
  POINT_BUY_BUDGET,
  type AbilityKey,
  type BackgroundDto,
  type ClassDto,
  type DerivedAbilityScore,
} from '@magpies-hoard/domain';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AbilityStepper } from '../../components/AbilityStepper';
import { BuilderStepBar } from '../../components/BuilderStepBar';

type AbilityMode = 'standard' | 'point-buy' | 'manual';

export interface AbilitiesViewProps {
  derivedAbilities: Record<AbilityKey, DerivedAbilityScore>;
  pointsRemaining: number;
  canContinue: boolean;
  selectedClass: ClassDto | null;
  selectedBackground: BackgroundDto | null;
  onIncrement: (ability: AbilityKey) => void;
  onDecrement: (ability: AbilityKey) => void;
  onSetOtherModifier: (ability: AbilityKey, value: number) => void;
  onSetOverrideScore: (ability: AbilityKey, value: number | null) => void;
  onApplyStandardArray: () => void;
  onResetAbilities: () => void;
}

export function AbilitiesView({
  derivedAbilities,
  pointsRemaining,
  canContinue,
  selectedClass,
  selectedBackground,
  onIncrement,
  onDecrement,
  onSetOtherModifier,
  onSetOverrideScore,
  onApplyStandardArray,
  onResetAbilities,
}: AbilitiesViewProps) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<AbilityMode>('point-buy');
  const [showCalcHelp, setShowCalcHelp] = useState(false);

  const keyStats = new Set<AbilityKey>(selectedClass?.keyStats ?? []);
  const bonusSourceLabel = selectedBackground?.name ?? null;

  const handleSelectMode = (nextMode: AbilityMode) => {
    setMode(nextMode);
    if (nextMode === 'standard') {
      onApplyStandardArray();
    } else if (nextMode === 'point-buy') {
      onResetAbilities();
    }
  };

  return (
    <div className="mh-builder">
      <BuilderStepBar activeStep="abilities" />

      <main className="mh-builder__container mh-abilities-page">
        <header className="mh-detail-header">
          <div>
            <p className="mh-chapter-eyebrow">CHAPTER IV &nbsp;—&nbsp; CORE ATTRIBUTES</p>
            <h1 className="mh-builder__title">Ability Scores</h1>
          </div>
          <button
            type="button"
            className="mh-btn-primary"
            disabled={!canContinue}
            onClick={() => navigate('/builder/equipment')}
          >
            Continue to Equipment →
          </button>
        </header>

        <div className="mh-abilities-toolbar">
          <div className="mh-abilities-tabs" role="tablist" aria-label="Ability generation method">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'standard'}
              className={
                mode === 'standard'
                  ? 'mh-abilities-tab mh-abilities-tab--active'
                  : 'mh-abilities-tab'
              }
              onClick={() => handleSelectMode('standard')}
            >
              Standard Array
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'point-buy'}
              className={
                mode === 'point-buy'
                  ? 'mh-abilities-tab mh-abilities-tab--active'
                  : 'mh-abilities-tab'
              }
              onClick={() => handleSelectMode('point-buy')}
            >
              Point Buy ({POINT_BUY_BUDGET})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'manual'}
              className={
                mode === 'manual' ? 'mh-abilities-tab mh-abilities-tab--active' : 'mh-abilities-tab'
              }
              onClick={() => handleSelectMode('manual')}
            >
              Manual / Physical
            </button>
          </div>

          <div className="mh-abilities-meta">
            <span className="mh-abilities-budget">
              Points Remaining: {pointsRemaining} / {POINT_BUY_BUDGET}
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
              <strong>Point Buy Costs:</strong> 8 = 0 · 9 = 1 · 10 = 2 · 11 = 3 · 12 = 4 · 13 = 5 ·
              14 = 7 · 15 = 9 (27 points total).
            </p>
            <p>
              <strong>Modifier Formula:</strong> <code>floor((Total Score − 10) / 2)</code>. Setting{' '}
              <strong>Override Score</strong> replaces Base + Bonus + Other Modifier (great for
              scores rolled with physical dice at your table).
            </p>
          </div>
        )}

        <div className="mh-abilities-grid" role="region" aria-label="Six core ability scores">
          {ABILITY_KEYS.map((key) => {
            const derived = derivedAbilities[key];
            return (
              <AbilityStepper
                key={key}
                derived={derived}
                isKeyStat={keyStats.has(key)}
                canIncrement={canIncrementBaseScore(derived.baseScore, pointsRemaining)}
                canDecrement={canDecrementBaseScore(derived.baseScore)}
                bonusSourceLabel={bonusSourceLabel}
                onIncrement={() => onIncrement(key)}
                onDecrement={() => onDecrement(key)}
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
