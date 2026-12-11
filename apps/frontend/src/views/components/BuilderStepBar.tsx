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
}

/**
 * V8 UX Rule: Top builder step bar shows Steps I–VI ONLY — NEVER a Level 1 dropdown
 * (Level 1 ▾ is exclusively placed next to the class name on Class Detail & Live Sheet).
 */
export function BuilderStepBar({ activeStep }: BuilderStepBarProps) {
  return (
    <nav className="mh-stepbar" aria-label="Character creation steps">
      <div className="mh-stepbar__inner">
        {STEPS.map((step) => {
          const isActive = step.key === activeStep;
          return (
            <Link
              key={step.key}
              to={step.path}
              className={
                isActive ? 'mh-stepbar__item mh-stepbar__item--active' : 'mh-stepbar__item'
              }
              aria-current={isActive ? 'step' : undefined}
            >
              <span className="mh-stepbar__roman">{step.roman}.</span>
              <span>{step.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
