export interface HomebrewStepBarProps {
  activeStep: 1 | 2 | 3;
  stepOneLabel: string;
  stepTwoLabel?: string;
  stepThreeLabel?: string;
}

export function HomebrewStepBar({
  activeStep,
  stepOneLabel,
  stepTwoLabel = 'II. Overview',
  stepThreeLabel,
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
          {stepThreeLabel ? (
            <span
              className={
                activeStep === 3
                  ? 'mh-hb-stepper__step mh-hb-stepper__step--active'
                  : 'mh-hb-stepper__step'
              }
            >
              {stepThreeLabel}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
