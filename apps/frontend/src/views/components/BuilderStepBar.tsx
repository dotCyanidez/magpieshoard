import { Link } from 'react-router-dom';

export type BuilderStepKey =
  'species' | 'class' | 'background' | 'abilities' | 'equipment' | 'summary';

const STEPS: Array<{ key: BuilderStepKey; roman: string; label: string; path: string }> = [
  { key: 'species', roman: 'I', label: 'Species', path: '/builder/species' },
  { key: 'class', roman: 'II', label: 'Class', path: '/builder/class' },
  { key: 'background', roman: 'III', label: 'Background', path: '/builder/background' },
  { key: 'abilities', roman: 'IV', label: 'Abilities', path: '/builder/abilities' },
  { key: 'equipment', roman: 'V', label: 'Equipment', path: '/builder/equipment' },
  { key: 'summary', roman: 'VI', label: 'Summary', path: '/builder/summary' },
];

export interface BuilderStepBarProps {
  activeStep: BuilderStepKey;
  characterName?: string;
  onCharacterNameChange?: (name: string) => void;
  highlightName?: boolean;
  hideNameInput?: boolean;
  editingCharacterId?: string | null;
}

/**
 * V8 UX Rule: Top builder step bar shows inline-editable ADVENTURER name + Steps I–VI + gold progress bar.
 * Level 1 ▾ is exclusively placed next to the class name on Class Detail & Live Sheet.
 */
export function BuilderStepBar({
  activeStep,
  characterName = '',
  onCharacterNameChange,
  highlightName = false,
  hideNameInput = false,
  editingCharacterId = null,
}: BuilderStepBarProps) {
  const resolveStepPath = (step: { key: BuilderStepKey; path: string }): string => {
    if (step.key === 'species' && editingCharacterId) {
      return `${step.path}?edit=${encodeURIComponent(editingCharacterId)}`;
    }
    return step.path;
  };
  const activeIndex = STEPS.findIndex((s) => s.key === activeStep);
  const prevStep = activeIndex > 0 ? STEPS[activeIndex - 1] : null;
  const nextStep = activeIndex < STEPS.length - 1 ? STEPS[activeIndex + 1] : null;
  const progressPct = ((activeIndex + 1) / STEPS.length) * 100;

  return (
    <div className="mh-stepbar">
      <div className="mh-stepbar__wrap">
        <div className="mh-stepbar__top-row">
          {!hideNameInput ? (
            <div
              className={
                highlightName
                  ? 'mh-stepbar__adventurer mh-missing-highlight'
                  : 'mh-stepbar__adventurer'
              }
              data-tour="adventurer-name"
            >
              <label htmlFor="mh-adventurer-name" className="mh-stepbar__adv-label">
                ADVENTURER
              </label>
              <input
                id="mh-adventurer-name"
                type="text"
                aria-label="Character Name"
                className="mh-stepbar__adv-input"
                maxLength={80}
                value={characterName}
                placeholder="Enter character name..."
                onChange={(e) => onCharacterNameChange?.(e.target.value)}
              />
            </div>
          ) : (
            <div />
          )}

          <button
            type="button"
            className="mh-stepbar__guide-btn"
            aria-label="Open Guided Tour"
            onClick={() => window.dispatchEvent(new CustomEvent('mh:open-guide'))}
          >
            ? Guide
          </button>
        </div>

        <nav className="mh-stepbar__row" aria-label="Character creation steps">
          {prevStep ? (
            <Link
              to={resolveStepPath(prevStep)}
              className="mh-stepbar__arrow"
              aria-label="Previous step"
            >
              ←
            </Link>
          ) : (
            <span className="mh-stepbar__arrow mh-stepbar__arrow--disabled" aria-hidden="true">
              ←
            </span>
          )}

          <div className="mh-stepbar__items">
            {STEPS.map((step) => {
              const isActive = step.key === activeStep;
              return (
                <Link
                  key={step.key}
                  to={resolveStepPath(step)}
                  className={
                    isActive ? 'mh-stepbar__item mh-stepbar__item--active' : 'mh-stepbar__item'
                  }
                  aria-current={isActive ? 'step' : undefined}
                >
                  {step.roman}. {step.label}
                </Link>
              );
            })}
          </div>

          {nextStep ? (
            <Link
              to={resolveStepPath(nextStep)}
              className="mh-stepbar__arrow"
              aria-label="Next step"
            >
              →
            </Link>
          ) : (
            <span className="mh-stepbar__arrow mh-stepbar__arrow--disabled" aria-hidden="true">
              →
            </span>
          )}
        </nav>

        <div className="mh-stepbar__track" aria-hidden="true">
          <div className="mh-stepbar__fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>
    </div>
  );
}
