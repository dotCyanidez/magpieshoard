import type { AbilityKey, DerivedAbilityScore } from '@magpies-hoard/domain';
import { useEffect, useId, useState } from 'react';

export interface AbilityMeta {
  key: AbilityKey;
  label: string;
  titleCase: string;
  keywords: string;
}

export const ABILITY_META: Readonly<Record<AbilityKey, AbilityMeta>> = {
  STR: {
    key: 'STR',
    label: 'STRENGTH',
    titleCase: 'Strength',
    keywords: 'Athletics · Melee',
  },
  DEX: {
    key: 'DEX',
    label: 'DEXTERITY',
    titleCase: 'Dexterity',
    keywords: 'Initiative · Stealth',
  },
  CON: {
    key: 'CON',
    label: 'CONSTITUTION',
    titleCase: 'Constitution',
    keywords: 'Scaling HP · Endurance',
  },
  INT: {
    key: 'INT',
    label: 'INTELLIGENCE',
    titleCase: 'Intelligence',
    keywords: 'Arcane knowledge · Investigation',
  },
  WIS: {
    key: 'WIS',
    label: 'WISDOM',
    titleCase: 'Wisdom',
    keywords: 'Perception · Survival',
  },
  CHA: {
    key: 'CHA',
    label: 'CHARISMA',
    titleCase: 'Charisma',
    keywords: 'Performance · Silvered tongue',
  },
};

export interface AbilityStepperProps {
  derived: DerivedAbilityScore;
  isKeyStat: boolean;
  isTourKeyStatTarget?: boolean;
  isTourBonusTarget?: boolean;
  canIncrement: boolean;
  canDecrement: boolean;
  bonusSourceLabel: string | null;
  onIncrement: () => void;
  onDecrement: () => void;
  onChangeOtherModifier: (value: number) => void;
  onChangeOverrideScore: (value: number | null) => void;
}

export function AbilityStepper({
  derived,
  isKeyStat,
  isTourKeyStatTarget = false,
  isTourBonusTarget = false,
  canIncrement,
  canDecrement,
  bonusSourceLabel,
  onIncrement,
  onDecrement,
  onChangeOtherModifier,
  onChangeOverrideScore,
}: AbilityStepperProps) {
  const [showBonusTip, setShowBonusTip] = useState(false);
  const [otherDraft, setOtherDraft] = useState(() =>
    derived.otherModifier === 0 ? '' : String(derived.otherModifier),
  );
  const tooltipId = useId();
  const otherId = useId();
  const overrideId = useId();

  useEffect(() => {
    setOtherDraft((prev) => {
      const expected = derived.otherModifier === 0 ? '' : String(derived.otherModifier);
      if (prev === '-' && derived.otherModifier === 0) return prev;
      return expected;
    });
  }, [derived.otherModifier]);

  const meta = ABILITY_META[derived.ability];
  const hasBonus = derived.bonus > 0;
  const bonusTooltipText = hasBonus
    ? `${bonusSourceLabel ?? 'Background'} Background: +${derived.bonus} ${derived.ability}`
    : 'No background bonus applied to this ability.';

  return (
    <article
      className="mh-ability-card"
      data-ability={derived.ability}
      aria-label={`${meta.titleCase} ability score`}
    >
      <div className="mh-ability-card__left">
        <div className="mh-ability-card__head">
          <h2 className="mh-ability-card__name">{meta.label}</h2>
          <p className="mh-ability-card__keywords">{meta.keywords}</p>
        </div>

        <div
          className="mh-ability-card__mod"
          aria-label={`${meta.titleCase} modifier`}
          data-tour={derived.ability === 'STR' ? 'ability-modifier' : undefined}
        >
          {derived.formattedModifier}
        </div>

        <div className="mh-ability-card__score-pill">Score {derived.totalScore}</div>

        <div
          className="mh-ability-card__badge-slot"
          data-tour={isTourKeyStatTarget ? 'ability-key-stat' : undefined}
        >
          {isKeyStat && <span className="mh-ability-card__key-badge">★ Typical Key Stat</span>}
        </div>

        <div
          className="mh-ability-stepper"
          role="group"
          aria-label={`${meta.titleCase} base score`}
          data-tour={derived.ability === 'STR' ? 'ability-stepper' : undefined}
        >
          <button
            type="button"
            className="mh-ability-stepper__btn"
            aria-label={`Decrease ${meta.titleCase}`}
            disabled={!canDecrement}
            onClick={onDecrement}
          >
            −
          </button>
          <span className="mh-ability-stepper__val" aria-live="polite">
            {derived.baseScore}
          </span>
          <button
            type="button"
            className="mh-ability-stepper__btn"
            aria-label={`Increase ${meta.titleCase}`}
            disabled={!canIncrement}
            onClick={onIncrement}
          >
            +
          </button>
        </div>
      </div>

      <div className="mh-ability-card__right">
        <div className="mh-ability-row mh-ability-row--gold">
          <span className="mh-ability-row__label">Total Score</span>
          <span className="mh-ability-row__val">{derived.totalScore}</span>
        </div>

        <div className="mh-ability-row mh-ability-row--gold">
          <span className="mh-ability-row__label">Modifier</span>
          <span className="mh-ability-row__val">{derived.formattedModifier}</span>
        </div>

        <div className="mh-ability-row">
          <span className="mh-ability-row__label">Base Score</span>
          <span className="mh-ability-row__val">{derived.baseScore}</span>
        </div>

        <div
          className={
            hasBonus
              ? 'mh-ability-row mh-ability-row--bonus mh-ability-row--bonus-active'
              : 'mh-ability-row mh-ability-row--bonus'
          }
          data-tour={isTourBonusTarget ? 'ability-bonus' : undefined}
          onMouseEnter={() => setShowBonusTip(true)}
          onMouseLeave={() => setShowBonusTip(false)}
        >
          <button
            type="button"
            className="mh-ability-row__bonus-trigger"
            data-testid="bonus-tooltip-trigger"
            aria-describedby={showBonusTip ? tooltipId : undefined}
            onFocus={() => setShowBonusTip(true)}
            onBlur={() => setShowBonusTip(false)}
          >
            Bonus ⓘ
          </button>
          <span className="mh-ability-row__val">+{derived.bonus}</span>

          {showBonusTip && (
            <div id={tooltipId} role="tooltip" className="mh-ability-bonus-tip">
              <strong className="mh-ability-bonus-tip__title">
                {hasBonus ? `+${derived.bonus} ${derived.ability} Bonus` : 'Background Bonus'}
              </strong>
              <p className="mh-ability-bonus-tip__body">{bonusTooltipText}</p>
            </div>
          )}
        </div>

        <div className="mh-ability-input-row">
          <label htmlFor={otherId} className="mh-ability-input-row__label">
            Other Modifier
          </label>
          <input
            id={otherId}
            type="text"
            inputMode="numeric"
            className="mh-ability-input-row__input"
            placeholder="--"
            aria-label={`Other Modifier (${meta.titleCase})`}
            value={otherDraft}
            onChange={(e) => {
              const raw = e.target.value.trim();
              if (raw === '' || raw === '-') {
                setOtherDraft(raw);
                if (raw === '') {
                  onChangeOtherModifier(0);
                }
                return;
              }
              if (/^-?\d+$/.test(raw)) {
                const parsed = Number.parseInt(raw, 10);
                const clamped = Math.max(-10, Math.min(10, parsed));
                setOtherDraft(String(clamped));
                onChangeOtherModifier(clamped);
              }
            }}
            onBlur={() => {
              setOtherDraft(derived.otherModifier === 0 ? '' : String(derived.otherModifier));
            }}
          />
        </div>

        <div className="mh-ability-input-row">
          <label htmlFor={overrideId} className="mh-ability-input-row__label">
            Override Score
          </label>
          <input
            id={overrideId}
            type="number"
            min={1}
            max={30}
            className="mh-ability-input-row__input"
            placeholder="--"
            aria-label={`Override Score (${meta.titleCase})`}
            value={derived.overrideScore === null ? '' : String(derived.overrideScore)}
            onChange={(e) => {
              const raw = e.target.value.trim();
              if (raw === '') {
                onChangeOverrideScore(null);
                return;
              }
              const parsed = Number.parseInt(raw, 10);
              if (!Number.isNaN(parsed)) {
                onChangeOverrideScore(parsed);
              }
            }}
          />
        </div>
      </div>
    </article>
  );
}
