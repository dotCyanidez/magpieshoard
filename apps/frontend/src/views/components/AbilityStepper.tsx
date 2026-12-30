import type {
  AbilityGenerationMode,
  AbilityKey,
  DerivedAbilityScore,
  PointBuyOption,
} from '@magpies-hoard/domain';
import { useEffect, useId, useState } from 'react';
import { AbilityScoreDropdown, type AbilityScoreDropdownOption } from './AbilityScoreDropdown';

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

const MANUAL_MIN_SCORE = 3;
const MANUAL_MAX_SCORE = 18;

export interface AbilityStepperProps {
  abilityMode: AbilityGenerationMode;
  derived: DerivedAbilityScore;
  isKeyStat: boolean;
  isTourKeyStatTarget?: boolean;
  isTourBonusTarget?: boolean;
  canIncrement: boolean;
  canDecrement: boolean;
  bonusSourceLabel: string | null;
  standardArrayOptions?: readonly number[];
  pointBuyOptions?: readonly PointBuyOption[];
  onIncrement: () => void;
  onDecrement: () => void;
  onChangeBaseScore: (value: number) => void;
  onChangeOtherModifier: (value: number) => void;
  onChangeOverrideScore: (value: number | null) => void;
}

export function AbilityStepper({
  abilityMode,
  derived,
  isKeyStat,
  isTourKeyStatTarget = false,
  isTourBonusTarget = false,
  canIncrement,
  canDecrement,
  bonusSourceLabel,
  standardArrayOptions = [],
  pointBuyOptions = [],
  onIncrement,
  onDecrement,
  onChangeBaseScore,
  onChangeOtherModifier,
  onChangeOverrideScore,
}: AbilityStepperProps) {
  const [showBonusTip, setShowBonusTip] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [baseDraft, setBaseDraft] = useState(() => String(derived.baseScore));
  const [otherDraft, setOtherDraft] = useState(() =>
    derived.otherModifier === 0 ? '' : String(derived.otherModifier),
  );
  const [overrideDraft, setOverrideDraft] = useState(() =>
    derived.overrideScore === null ? '' : String(derived.overrideScore),
  );
  const tooltipId = useId();
  const otherId = useId();
  const overrideId = useId();

  useEffect(() => {
    setBaseDraft(String(derived.baseScore));
  }, [derived.baseScore]);

  useEffect(() => {
    setIsDropdownOpen(false);
  }, [abilityMode]);

  useEffect(() => {
    setOtherDraft((prev) => {
      const expected = derived.otherModifier === 0 ? '' : String(derived.otherModifier);
      if ((prev === '-' || prev === '+') && derived.otherModifier === 0) return prev;
      return expected;
    });
  }, [derived.otherModifier]);

  useEffect(() => {
    setOverrideDraft(derived.overrideScore === null ? '' : String(derived.overrideScore));
  }, [derived.overrideScore]);

  const meta = ABILITY_META[derived.ability];
  const hasBonus = derived.bonus > 0;
  const bonusTooltipText = hasBonus
    ? `${bonusSourceLabel ?? 'Background'} Background: +${derived.bonus} ${derived.ability}`
    : 'No background bonus applied to this ability.';

  const isUnassignedStandard =
    abilityMode === 'standard' && derived.baseScore === 0 && derived.overrideScore === null;
  const displayModifier = isUnassignedStandard ? '--' : derived.formattedModifier;

  const commitManualBaseDraft = () => {
    const raw = baseDraft.trim();
    if (raw === '') {
      setBaseDraft(String(derived.baseScore));
      return;
    }
    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed)) {
      setBaseDraft(String(derived.baseScore));
      return;
    }
    const clamped = Math.max(MANUAL_MIN_SCORE, Math.min(MANUAL_MAX_SCORE, parsed));
    setBaseDraft(String(clamped));
    if (clamped !== derived.baseScore) {
      onChangeBaseScore(clamped);
    }
  };

  const commitOverrideDraft = () => {
    const raw = overrideDraft.trim();
    if (raw === '') {
      setOverrideDraft('');
      return;
    }
    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed)) {
      setOverrideDraft(derived.overrideScore === null ? '' : String(derived.overrideScore));
      return;
    }
    const clamped = Math.max(1, Math.min(30, parsed));
    setOverrideDraft(String(clamped));
    if (clamped !== derived.overrideScore) {
      onChangeOverrideScore(clamped);
    }
  };

  const dropdownOptions: AbilityScoreDropdownOption[] =
    abilityMode === 'standard'
      ? [
          {
            value: 0,
            label: 'Pick your score',
            isSelected: derived.baseScore === 0,
            isPlaceholder: true,
          },
          ...standardArrayOptions.map((score) => ({
            value: score,
            label: String(score),
            isSelected: score === derived.baseScore,
          })),
        ]
      : pointBuyOptions.map((opt) => ({
          value: opt.score,
          label: opt.label,
          isSelected: opt.isCurrent,
        }));

  return (
    <article
      className={
        isDropdownOpen ? 'mh-ability-card mh-ability-card--dropdown-open' : 'mh-ability-card'
      }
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
          {displayModifier}
        </div>

        <div className="mh-ability-card__score-pill">Score {derived.totalScore}</div>

        <div
          className="mh-ability-card__badge-slot"
          data-tour={isTourKeyStatTarget ? 'ability-key-stat' : undefined}
        >
          {isKeyStat && <span className="mh-ability-card__key-badge">★ Typical Key Stat</span>}
        </div>

        {abilityMode === 'manual' ? (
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
            <input
              type="text"
              inputMode="numeric"
              className="mh-ability-stepper__input"
              aria-label={`${meta.titleCase} base score`}
              value={baseDraft}
              onChange={(e) => {
                const raw = e.target.value.trim();
                if (raw === '') {
                  setBaseDraft('');
                  return;
                }
                if (/^\d{1,2}$/.test(raw)) {
                  setBaseDraft(raw);
                  const parsed = Number.parseInt(raw, 10);
                  if (parsed >= MANUAL_MIN_SCORE && parsed <= MANUAL_MAX_SCORE) {
                    onChangeBaseScore(parsed);
                  }
                }
              }}
              onBlur={commitManualBaseDraft}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                }
              }}
            />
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
        ) : (
          <AbilityScoreDropdown
            key={abilityMode}
            ariaLabel={`${meta.titleCase} base score`}
            triggerLabel={
              abilityMode === 'standard' && derived.baseScore === 0
                ? 'Pick your score'
                : String(derived.baseScore)
            }
            isPlaceholder={abilityMode === 'standard' && derived.baseScore === 0}
            options={dropdownOptions}
            onSelect={onChangeBaseScore}
            dataTour={derived.ability === 'STR' ? 'ability-stepper' : undefined}
            onOpenChange={setIsDropdownOpen}
          />
        )}
      </div>

      <div className="mh-ability-card__right">
        <div className="mh-ability-row mh-ability-row--gold">
          <span className="mh-ability-row__label">Total Score</span>
          <span className="mh-ability-row__val">{derived.totalScore}</span>
        </div>

        <div className="mh-ability-row mh-ability-row--gold">
          <span className="mh-ability-row__label">Modifier</span>
          <span className="mh-ability-row__val">{displayModifier}</span>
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
              if (raw === '' || raw === '-' || raw === '+') {
                setOtherDraft(raw);
                if (raw === '') {
                  onChangeOtherModifier(0);
                }
                return;
              }
              if (/^[+-]?\d+$/.test(raw)) {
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
            type="text"
            inputMode="numeric"
            className="mh-ability-input-row__input"
            placeholder="--"
            aria-label={`Override Score (${meta.titleCase})`}
            value={overrideDraft}
            onChange={(e) => {
              const raw = e.target.value.trim();
              if (raw === '') {
                setOverrideDraft('');
                onChangeOverrideScore(null);
                return;
              }
              if (/^\d{1,2}$/.test(raw)) {
                setOverrideDraft(raw);
                const parsed = Number.parseInt(raw, 10);
                if (parsed >= 1 && parsed <= 30) {
                  onChangeOverrideScore(parsed);
                }
              }
            }}
            onBlur={commitOverrideDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.currentTarget.blur();
              }
            }}
          />
        </div>
      </div>
    </article>
  );
}
