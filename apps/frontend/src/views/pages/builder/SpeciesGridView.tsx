import type { SpeciesDto } from '@magpies-hoard/domain';
import { Link } from 'react-router-dom';
import { BuilderStepBar } from '../../components/BuilderStepBar';

export interface SpeciesGridViewProps {
  speciesList: SpeciesDto[];
  selectedSpeciesId: string | null;
  isLoading: boolean;
  error: string | null;
  onSelectSpecies: (speciesId: string) => void;
}

export function SpeciesGridView({
  speciesList,
  selectedSpeciesId,
  isLoading,
  error,
  onSelectSpecies,
}: SpeciesGridViewProps) {
  return (
    <div className="mh-builder">
      <BuilderStepBar activeStep="species" />

      <main className="mh-builder__container">
        <header className="mh-builder__header">
          <p className="mh-home__eyebrow">Step I — Choose Your Lineage</p>
          <h1 className="mh-builder__title">Choose a Species</h1>
          <p className="mh-builder__subtitle">
            Your species shapes your character&apos;s natural traits, speed, and heritage in D&amp;D
            5e (2024).
          </p>
        </header>

        {isLoading && <p className="mh-builder__status">Loading SRD 5.2 species...</p>}
        {error && (
          <p className="mh-modal__error" role="alert">
            {error}
          </p>
        )}

        <section className="mh-species-grid" aria-label="Available species">
          {speciesList.map((species) => {
            const isSelected = species.id === selectedSpeciesId;
            return (
              <Link
                key={species.id}
                to={`/builder/species/${species.id}`}
                className={
                  isSelected ? 'mh-species-card mh-species-card--selected' : 'mh-species-card'
                }
                onClick={() => onSelectSpecies(species.id)}
              >
                <div className="mh-species-card__ribbon" aria-hidden="true">
                  <span className="mh-species-card__badge">{species.speedFt} ft.</span>
                  <span className="mh-species-card__size">{species.size}</span>
                </div>
                <h2 className="mh-species-card__name">{species.name}</h2>
                <p className="mh-species-card__lore">{species.lore}</p>
                <span className="mh-species-card__meta">
                  {species.features.length} traits · {species.choices.length} choice
                  {species.choices.length === 1 ? '' : 's'}
                </span>
              </Link>
            );
          })}
        </section>
      </main>
    </div>
  );
}
