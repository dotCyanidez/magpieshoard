import type { HpCalculationMode, HpRollsMap } from '@magpies-hoard/domain';
import { useEffect } from 'react';

export interface BuilderHpModalProps {
  isOpen: boolean;
  className: string;
  hitDie: 6 | 8 | 10 | 12;
  level: number;
  hpMode: HpCalculationMode;
  hpRolls: HpRollsMap;
  onSetHpMode: (mode: HpCalculationMode) => void;
  onSetHpRoll: (level: number, value: number) => void;
  onClose: () => void;
}

export function BuilderHpModal({
  isOpen,
  className,
  hitDie,
  level,
  hpMode,
  hpRolls,
  onSetHpMode,
  onSetHpRoll,
  onClose,
}: BuilderHpModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const fixedPerLevel = Math.floor(hitDie / 2) + 1;
  const levelsAboveOne = Array.from({ length: Math.max(0, level - 1) }, (_, i) => i + 2);

  const baseHpTotal =
    hpMode === 'fixed'
      ? hitDie + (level - 1) * fixedPerLevel
      : levelsAboveOne.reduce((sum, lv) => sum + (hpRolls[String(lv)] ?? fixedPerLevel), hitDie);

  return (
    <div
      className="mh-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="mh-modal mh-hp-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mh-hp-modal-title"
      >
        <header className="mh-hp-modal__head">
          <div>
            <h2 id="mh-hp-modal-title" className="mh-hp-modal__title">
              Hit Points
            </h2>
            <p className="mh-hp-modal__sub">
              {className} · Hit Die d{hitDie} · Level {level}
            </p>
          </div>
          <button
            type="button"
            className="mh-hp-modal__close"
            aria-label="Close Hit Points modal"
            onClick={onClose}
          >
            ✕
          </button>
        </header>

        <div className="mh-hp-modal__body">
          <div className="mh-hp-modal__segmented" role="tablist" aria-label="HP calculation method">
            <button
              type="button"
              role="tab"
              aria-selected={hpMode === 'fixed'}
              className={
                hpMode === 'fixed'
                  ? 'mh-hp-modal__seg-btn mh-hp-modal__seg-btn--active'
                  : 'mh-hp-modal__seg-btn'
              }
              onClick={() => onSetHpMode('fixed')}
            >
              Fixed (Average)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={hpMode === 'rolled'}
              className={
                hpMode === 'rolled'
                  ? 'mh-hp-modal__seg-btn mh-hp-modal__seg-btn--active'
                  : 'mh-hp-modal__seg-btn'
              }
              onClick={() => onSetHpMode('rolled')}
            >
              Rolled (Physical Dice)
            </button>
          </div>

          <div className="mh-hp-modal__box">
            {hpMode === 'fixed' ? (
              <>
                <p className="mh-hp-modal__note">
                  Automatically uses the standard D&amp;D 5e average so you don&apos;t need to roll.
                </p>
                <p className="mh-hp-modal__formula">
                  {level === 1
                    ? `Level 1: ${hitDie} (max d${hitDie})`
                    : `Level 1: ${hitDie} · Levels 2–${level}: +${fixedPerLevel} per level`}
                </p>
              </>
            ) : level === 1 ? (
              <p className="mh-hp-modal__note">
                Level 1 always starts with max Hit Die (<strong>{hitDie}</strong>). Physical dice
                rolls begin at Level 2.
              </p>
            ) : (
              <>
                <p className="mh-hp-modal__note">
                  Roll a physical <strong>d{hitDie}</strong> at the table for each level above 1 and
                  enter the result:
                </p>
                <div className="mh-hp-modal__rolls-grid">
                  <div
                    className="mh-hp-modal__roll-cell mh-hp-modal__roll-cell--locked"
                    title="Level 1 always uses max Hit Die"
                  >
                    <span className="mh-hp-modal__roll-label">
                      <span>Lv 1</span>
                      <span>Max</span>
                    </span>
                    <span className="mh-hp-modal__roll-locked-val">{hitDie}</span>
                  </div>
                  {levelsAboveOne.map((lv) => {
                    const currentVal = hpRolls[String(lv)] ?? fixedPerLevel;
                    return (
                      <div key={lv} className="mh-hp-modal__roll-cell">
                        <label htmlFor={`mh-hp-roll-${lv}`} className="mh-hp-modal__roll-label">
                          <span>Lv {lv}</span>
                          <span>1–{hitDie}</span>
                        </label>
                        <input
                          id={`mh-hp-roll-${lv}`}
                          type="number"
                          className="mh-hp-modal__roll-input"
                          min={1}
                          max={hitDie}
                          value={currentVal}
                          onChange={(e) => {
                            const parsed = Number(e.target.value);
                            if (Number.isFinite(parsed) && parsed >= 1) {
                              onSetHpRoll(lv, parsed);
                            }
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        <footer className="mh-hp-modal__foot">
          <div className="mh-hp-modal__summary">
            <span>Base HP (before CON modifier)</span>
            <strong>
              {baseHpTotal} + {level === 1 ? 'CON' : `CON × ${level}`}
            </strong>
          </div>
          <button type="button" className="mh-hp-modal__done" onClick={onClose}>
            Done
          </button>
        </footer>
      </div>
    </div>
  );
}
