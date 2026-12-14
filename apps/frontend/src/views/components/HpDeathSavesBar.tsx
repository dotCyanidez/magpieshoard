import { useEffect, useState } from 'react';
import type { DeathSavesDto } from '@magpies-hoard/domain';
import { GoldHoverTip } from './GoldHoverTip';

export interface HpDeathSavesBarProps {
  currentHp: number;
  maxHp: number;
  tempHp: number;
  hitDie?: number;
  level?: number;
  deathSaves: DeathSavesDto;
  disabled?: boolean;
  onSetCurrentHp: (hp: number) => void;
  onAdjustHp: (delta: number) => void;
  onApplyDamage?: (amount: number) => void;
  onApplyHealing?: (amount: number) => void;
  onSetTempHp: (tempHp: number) => void;
  onToggleDeathSaveSuccess: (index: 1 | 2 | 3) => void;
  onToggleDeathSaveFailure: (index: 1 | 2 | 3) => void;
}

const DEATH_SAVE_INDICES: readonly (1 | 2 | 3)[] = [1, 2, 3];

export function HpDeathSavesBar({
  currentHp,
  maxHp,
  tempHp,
  hitDie = 10,
  level = 1,
  deathSaves,
  disabled = false,
  onSetCurrentHp,
  onAdjustHp,
  onApplyDamage,
  onApplyHealing,
  onSetTempHp,
  onToggleDeathSaveSuccess,
  onToggleDeathSaveFailure,
}: HpDeathSavesBarProps) {
  const [hpDraft, setHpDraft] = useState(String(currentHp));
  const [tempDraft, setTempDraft] = useState(String(tempHp));
  const [deltaDraft, setDeltaDraft] = useState('');

  useEffect(() => {
    setHpDraft(String(currentHp));
  }, [currentHp]);

  useEffect(() => {
    setTempDraft(String(tempHp));
  }, [tempHp]);

  const commitHp = () => {
    const trimmed = hpDraft.trim();
    if (trimmed === '') {
      setHpDraft(String(currentHp));
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      setHpDraft(String(currentHp));
      return;
    }
    const clamped = Math.max(0, Math.min(maxHp, Math.floor(parsed)));
    setHpDraft(String(clamped));
    if (clamped !== currentHp) {
      onSetCurrentHp(clamped);
    }
  };

  const commitTempHp = () => {
    const trimmed = tempDraft.trim();
    if (trimmed === '') {
      setTempDraft(String(tempHp));
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      setTempDraft(String(tempHp));
      return;
    }
    const clamped = Math.max(0, Math.floor(parsed));
    setTempDraft(String(clamped));
    if (clamped !== tempHp) {
      onSetTempHp(clamped);
    }
  };

  const parsedDelta = Math.floor(Number(deltaDraft.trim()));
  const hasValidDelta = deltaDraft.trim() !== '' && Number.isFinite(parsedDelta) && parsedDelta > 0;

  const handleDamage = () => {
    if (!hasValidDelta) return;
    if (onApplyDamage) {
      onApplyDamage(parsedDelta);
    } else {
      onAdjustHp(-parsedDelta);
    }
    setDeltaDraft('');
  };

  const handleHeal = () => {
    if (!hasValidDelta) return;
    if (onApplyHealing) {
      onApplyHealing(parsedDelta);
    } else {
      onAdjustHp(parsedDelta);
    }
    setDeltaDraft('');
  };

  const hpPct = maxHp > 0 ? Math.max(0, Math.min(100, (currentHp / maxHp) * 100)) : 0;
  const isCritical = hpPct <= 25;
  const isAtZeroHp = currentHp === 0;
  const statusLabel = !isAtZeroHp
    ? null
    : deathSaves.failures >= 3
      ? 'Fallen'
      : deathSaves.successes >= 3
        ? 'Stabilized'
        : 'Unconscious';

  return (
    <section className="mh-sheet-hp" aria-label="Vitality">
      {/* Row 1: Eyebrow + Hit Die on left, Death Saves on right */}
      <div className="mh-sheet-hp__top">
        <div className="mh-sheet-hp__title-row">
          <GoldHoverTip
            tip="Hit Points (HP) — Your vitality in combat. Dropping to 0 HP knocks you unconscious and starts Death Saves."
            placement="top"
          >
            <span className="mh-sheet-hp__label">HIT POINTS</span>
          </GoldHoverTip>
          <span className="mh-sheet-hp__sub">
            Hit Die {level}d{hitDie}
          </span>
          {statusLabel && <span className="mh-sheet-hp__status">{statusLabel}</span>}
        </div>

        <GoldHoverTip
          tip="Death Saves — At 0 HP, roll a physical d20 each turn. 3 successes stabilize you; 3 failures are fatal."
          placement="top"
        >
          <div className="mh-death-saves" aria-label="Death Saves">
            <span className="mh-death-saves__label">Saves:</span>
            <div className="mh-death-saves__group" aria-label="Death Save Successes">
              {DEATH_SAVE_INDICES.map((idx) => {
                const filled = deathSaves.successes >= idx;
                return (
                  <button
                    key={`succ-${idx}`}
                    type="button"
                    data-testid={`death-save-success-${idx}`}
                    aria-label={`Death Save Success ${idx}`}
                    aria-pressed={filled}
                    className={
                      filled ? 'mh-death-pip mh-death-pip--success-active' : 'mh-death-pip'
                    }
                    disabled={disabled || !isAtZeroHp}
                    onClick={() => onToggleDeathSaveSuccess(idx)}
                  >
                    {filled ? '●' : '○'}
                  </button>
                );
              })}
            </div>
            <span className="mh-death-saves__sep">/</span>
            <div className="mh-death-saves__group" aria-label="Death Save Failures">
              {DEATH_SAVE_INDICES.map((idx) => {
                const filled = deathSaves.failures >= idx;
                return (
                  <button
                    key={`fail-${idx}`}
                    type="button"
                    data-testid={`death-save-failure-${idx}`}
                    aria-label={`Death Save Failure ${idx}`}
                    aria-pressed={filled}
                    className={
                      filled ? 'mh-death-pip mh-death-pip--failure-active' : 'mh-death-pip'
                    }
                    disabled={disabled || !isAtZeroHp}
                    onClick={() => onToggleDeathSaveFailure(idx)}
                  >
                    {filled ? '●' : '○'}
                  </button>
                );
              })}
            </div>
          </div>
        </GoldHoverTip>
      </div>

      {/* Row 2: Serif HP readout with subtle +/- steppers + Temp HP badge */}
      <div className="mh-sheet-hp__readout">
        <div className="mh-sheet-hp__stepper-group">
          <button
            type="button"
            className="mh-sheet-hp__step"
            aria-label="Decrease HP"
            disabled={disabled || (currentHp <= 0 && tempHp <= 0)}
            onClick={() => onAdjustHp(-1)}
          >
            −
          </button>

          <div className="mh-sheet-hp__fraction">
            <input
              type="number"
              min={0}
              max={maxHp}
              aria-label="Current HP"
              data-testid="hp-current-input"
              className="mh-sheet-hp__input"
              value={hpDraft}
              disabled={disabled}
              onChange={(e) => setHpDraft(e.target.value)}
              onBlur={commitHp}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitHp();
              }}
            />
            <span className="mh-sheet-hp__slash">/</span>
            <span className="mh-sheet-hp__max" data-testid="hp-max-value">
              {maxHp}
            </span>
          </div>

          <button
            type="button"
            className="mh-sheet-hp__step"
            aria-label="Increase HP"
            disabled={disabled || currentHp >= maxHp}
            onClick={() => onAdjustHp(1)}
          >
            +
          </button>
        </div>

        <GoldHoverTip
          tip="Temporary HP — A protective buffer that absorbs incoming damage first before your real Hit Points drop."
          placement="top"
        >
          <label className="mh-sheet-temp">
            <span className="mh-sheet-temp__label">TEMP HP</span>
            <input
              type="number"
              min={0}
              aria-label="Temporary HP"
              className="mh-sheet-temp__input"
              value={tempDraft}
              disabled={disabled}
              onChange={(e) => setTempDraft(e.target.value)}
              onBlur={commitTempHp}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitTempHp();
              }}
            />
          </label>
        </GoldHoverTip>
      </div>

      {/* Row 3: Sleek full-width Hoard Dark Gold HP bar */}
      <div className="mh-sheet-hp__bar-track" aria-hidden="true">
        <div
          className={
            isCritical
              ? 'mh-sheet-hp__bar-fill mh-sheet-hp__bar-fill--critical'
              : 'mh-sheet-hp__bar-fill'
          }
          style={{ width: `${hpPct}%` }}
        />
      </div>

      {/* Row 4: Calm recessed Damage / Heal adjuster */}
      <div className="mh-sheet-hp__quick" aria-label="Apply Damage or Healing">
        <input
          type="number"
          min={1}
          placeholder="Amount"
          aria-label="HP Change Amount"
          data-testid="hp-delta-input"
          className="mh-sheet-hp__delta-input"
          value={deltaDraft}
          disabled={disabled}
          onChange={(e) => setDeltaDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleDamage();
          }}
        />
        <button
          type="button"
          className="mh-hp-action mh-hp-action--damage"
          data-testid="hp-damage-btn"
          disabled={disabled || !hasValidDelta || (currentHp <= 0 && tempHp <= 0)}
          onClick={handleDamage}
        >
          Damage
        </button>
        <button
          type="button"
          className="mh-hp-action mh-hp-action--heal"
          data-testid="hp-heal-btn"
          disabled={disabled || !hasValidDelta || currentHp >= maxHp}
          onClick={handleHeal}
        >
          Heal
        </button>
      </div>
    </section>
  );
}
