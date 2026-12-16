import type { HomebrewType } from '@magpies-hoard/domain';
import { Link } from 'react-router-dom';
import type { HomebrewBlueprint } from '../../../viewmodels/homebrewViewModel';

export interface HomebrewHubPageProps {
  blueprints: readonly HomebrewBlueprint[];
  selectedCreationType: HomebrewType | null;
  onSelectType: (type: HomebrewType) => void;
}

export function HomebrewHubPage({
  blueprints,
  selectedCreationType,
  onSelectType,
}: HomebrewHubPageProps) {
  return (
    <main className="mh-hub">
      <div className="mh-hub__back-row">
        <Link to="/homebrew" className="mh-hub__back-btn">
          ← Back to My Homebrew
        </Link>
      </div>

      <header className="mh-hub__header">
        <p className="mh-hub__eyebrow">STEP 0 &nbsp;—&nbsp; CHOOSE CREATION TYPE</p>
        <h1 className="mh-hub__title">What would you like to create?</h1>
        <p className="mh-hub__subtitle">
          Pick a blueprint below. Every creator shares modular Modifiers, Actions, Spells, Options
          &amp; Level Scaling.
        </p>
      </header>

      <section className="mh-hub__grid" aria-label="Homebrew creation types">
        {blueprints.map((blueprint) => {
          const isSelected = selectedCreationType === blueprint.type;

          return (
            <Link
              key={blueprint.type}
              to={blueprint.creatorRoute}
              className={isSelected ? 'mh-hub-card mh-hub-card--selected' : 'mh-hub-card'}
              onClick={() => onSelectType(blueprint.type)}
            >
              <div className="mh-hub-card__top">
                <span className="mh-hub-card__num">{blueprint.number}</span>
                <span className="mh-hub-card__badge">{blueprint.badge}</span>
              </div>

              <div className="mh-hub-card__title-row">
                <h2 className="mh-hub-card__title">{blueprint.title}</h2>
                <span className="mh-hub-card__arrow" aria-hidden="true">
                  ↗
                </span>
              </div>

              <p className="mh-hub-card__desc">{blueprint.description}</p>

              <span className="mh-hub-card__cta">{blueprint.ctaLabel}</span>
            </Link>
          );
        })}
      </section>
    </main>
  );
}
