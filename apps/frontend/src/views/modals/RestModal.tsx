import { useEffect, useState } from 'react';

export interface RestModalProps {
  isOpen: boolean;
  characterName: string;
  level: number;
  expendedHitDice: number;
  hitDie: number;
  currentHp: number;
  maxHp: number;
  isSaving: boolean;
  error?: string | null;
  onClose: () => void;
  onShortRest: (hitDiceSpent: number, hitDiceHealed: number) => void;
  onLongRest: () => void;
}

/**
 * V8 Rest Modal (60:68) — Physical Dice First:
 * Players roll their real Hit Die at the table and enter the healed total manually.
 */
export function RestModal({
  isOpen,
  characterName,
  level,
  expendedHitDice,
  hitDie,
  currentHp,
  maxHp,
  isSaving,
  error = null,
  onClose,
  onShortRest,
  onLongRest,
}: RestModalProps) {
  const remainingHitDice = Math.max(0, level - expendedHitDice);
  const [hitDiceSpent, setHitDiceSpent] = useState('0');
  const [hitDiceHealed, setHitDiceHealed] = useState('0');

  useEffect(() => {
    if (isOpen) {
      setHitDiceSpent('0');
      setHitDiceHealed('0');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const parsedSpent = Math.max(
    0,
    Math.min(remainingHitDice, Math.floor(Number(hitDiceSpent) || 0)),
  );
  const canHealFromHitDice = remainingHitDice > 0 && parsedSpent > 0;

  const handleShortRest = () => {
    const healed = canHealFromHitDice ? Math.max(0, Math.floor(Number(hitDiceHealed) || 0)) : 0;
    onShortRest(parsedSpent, healed);
  };

  return (
    <div className="mh-modal-backdrop" onClick={onClose}>
      <div
        className="mh-modal mh-rest-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rest-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mh-modal__header">
          <h2 id="rest-modal-title" className="mh-modal__title">
            Rest — {characterName}
          </h2>
          <button
            type="button"
            className="mh-modal__close"
            aria-label="Close Rest Modal"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <p className="mh-modal__subtitle">
          Current HP: <strong>{currentHp}</strong> / {maxHp} · Remaining Hit Dice:{' '}
          <strong>
            {remainingHitDice} / {level}
          </strong>{' '}
          (d{hitDie})
        </p>

        {error && (
          <div className="mh-sheet-banner-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        <div className="mh-rest-grid">
          <section className="mh-rest-card">
            <h3 className="mh-rest-card__title">Short Rest</h3>
            <p className="mh-rest-card__desc">
              Resets Short Rest features (and Warlock Pact Magic slots). Spend Hit Dice using your
              physical d{hitDie} result from the table.
            </p>

            <label className="mh-field">
              <span>Hit Dice Spent</span>
              <input
                type="number"
                min={0}
                max={remainingHitDice}
                disabled={isSaving || remainingHitDice === 0}
                value={hitDiceSpent}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setHitDiceSpent(nextVal);
                  if ((Number(nextVal) || 0) <= 0) {
                    setHitDiceHealed('0');
                  }
                }}
              />
            </label>

            <label className="mh-field">
              <span>Hit Points Healed (Physical Die Total)</span>
              <input
                type="number"
                min={0}
                disabled={isSaving || !canHealFromHitDice}
                value={canHealFromHitDice ? hitDiceHealed : '0'}
                onChange={(e) => setHitDiceHealed(e.target.value)}
              />
            </label>

            <button
              type="button"
              className="mh-btn mh-btn--primary"
              disabled={isSaving}
              onClick={handleShortRest}
            >
              Take Short Rest
            </button>
          </section>

          <section className="mh-rest-card">
            <h3 className="mh-rest-card__title">Long Rest</h3>
            <p className="mh-rest-card__desc">
              Restores Hit Points to {maxHp}, clears Death Saves, recovers all {level} Hit Dice
              (2024 rules), restores all spell slots, and resets Short &amp; Long Rest features.
            </p>

            <button
              type="button"
              className="mh-btn mh-btn--gold"
              disabled={isSaving}
              onClick={onLongRest}
            >
              Take Long Rest
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
