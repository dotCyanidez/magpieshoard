export interface HomebrewStepBarProps {
  activeStep: 1 | 2;
  stepOneLabel: string;
  stepTwoLabel?: string;
}

export function HomebrewStepBar({
  activeStep,
  stepOneLabel,
  stepTwoLabel = 'II. Overview',
}: HomebrewStepBarProps) {
  return (
    <div className="mh-hb-stepper" role="region" aria-label="Homebrew creation progress">
      <div className="mh-hb-stepper__inner">
        <span className="mh-hb-stepper__brand">HOMEBREW FORGE</span>
        <div className="mh-hb-stepper__steps">
          <span
            className={
              activeStep === 1
                ? 'mh-hb-stepper__step mh-hb-stepper__step--active'
                : 'mh-hb-stepper__step'
            }
          >
            {stepOneLabel}
          </span>
          <span
            className={
              activeStep === 2
                ? 'mh-hb-stepper__step mh-hb-stepper__step--active'
                : 'mh-hb-stepper__step'
            }
          >
            {stepTwoLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
