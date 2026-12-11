import type { SpeciesDto } from '@magpies-hoard/domain';
import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BuilderStepBar } from '../../components/BuilderStepBar';
import { GoldHoverTip } from '../../components/GoldHoverTip';
import { SeamlessCollapsible } from '../../components/SeamlessCollapsible';

export interface SpeciesDetailViewProps {
  speciesList: SpeciesDto[];
  selectedSpecies: SpeciesDto | null;
  speciesChoices: Record<string, string>;
  canContinue: boolean;
  isLoading: boolean;
  onSelectSpecies: (speciesId: string) => void;
  onSetChoice: (groupId: string, optionId: string) => void;
}

export function SpeciesDetailView({
  speciesList,
  selectedSpecies,
  speciesChoices,
  canContinue,
  isLoading,
  onSelectSpecies,
  onSetChoice,
}: SpeciesDetailViewProps) {
  const { speciesId } = useParams<{ speciesId: string }>();
  const navigate = useNavigate();

  useEffect(() => {
    if (speciesId && speciesList.length > 0 && selectedSpecies?.id !== speciesId) {
      onSelectSpecies(speciesId);
    }
  }, [speciesId, speciesList.length, selectedSpecies?.id, onSelectSpecies]);

  const activeSpecies =
    selectedSpecies ?? speciesList.find((item) => item.id === speciesId) ?? null;

  return (
    <div className="mh-builder">
      <BuilderStepBar activeStep="species" />

      <main className="mh-builder__container">
        <div className="mh-builder__breadcrumb">
          <Link to="/builder/species" className="mh-back-link">
            ← Back to Species Grid
          </Link>
        </div>

        {isLoading && !activeSpecies && (
          <p className="mh-builder__status">Loading species details...</p>
        )}

        {!isLoading && !activeSpecies && (
          <p className="mh-builder__status">Species not found. Return to the Species Grid.</p>
        )}

        {activeSpecies && (
          <>
            <header className="mh-detail-header">
              <div>
                <p className="mh-home__eyebrow">Step I — Species Detail</p>
                <h1 className="mh-builder__title">{activeSpecies.name}</h1>
              </div>
              <div className="mh-detail-pills">
                <span className="mh-pill">Speed {activeSpecies.speedFt} ft.</span>
                <span className="mh-pill">Size: {activeSpecies.size}</span>
              </div>
            </header>

            <div className="mh-detail-3col">
              {/* Column 1: Seamless Collapsible Species Features */}
              <section className="mh-panel" aria-label="Species features">
                <h2 className="mh-panel__title">Species Features</h2>
                <div className="mh-feature-list">
                  {activeSpecies.features.map((feature) => (
                    <SeamlessCollapsible key={feature.id} title={feature.name}>
                      <p className="mh-feature-list__summary">{feature.summary}</p>
                      <p className="mh-feature-list__desc">{feature.description}</p>
                    </SeamlessCollapsible>
                  ))}
                </div>
              </section>

              {/* Column 2: Interactive Choice Dropdowns with Gold Hover Tips */}
              <section className="mh-panel" aria-label="Species choices">
                <h2 className="mh-panel__title">Your Choices</h2>
                {activeSpecies.choices.length === 0 ? (
                  <p className="mh-panel__muted">
                    {activeSpecies.name} has no extra choices required at Step I — all traits are
                    granted automatically!
                  </p>
                ) : (
                  <div className="mh-choice-list">
                    {activeSpecies.choices.map((group) => {
                      const currentVal = speciesChoices[group.id] ?? '';
                      const selectedOpt = group.options.find((o) => o.id === currentVal);
                      const tipText =
                        selectedOpt?.tooltip ??
                        group.options.map((o) => `${o.label}: ${o.tooltip}`).join(' · ');

                      return (
                        <div key={group.id} className="mh-choice-group">
                          <div className="mh-choice-group__head">
                            <label htmlFor={`choice-${group.id}`} className="mh-field__label">
                              {group.label}
                            </label>
                            <GoldHoverTip tip={tipText}>
                              <span
                                className="mh-info-badge"
                                tabIndex={0}
                                aria-label={`Tip for ${group.label}`}
                              >
                                ⓘ
                              </span>
                            </GoldHoverTip>
                          </div>

                          <select
                            id={`choice-${group.id}`}
                            className="mh-field__input"
                            value={currentVal}
                            onChange={(e) => onSetChoice(group.id, e.target.value)}
                          >
                            <option value="">Select {group.label}...</option>
                            {group.options.map((option) => (
                              <option key={option.id} value={option.id}>
                                {option.label}
                              </option>
                            ))}
                          </select>

                          {selectedOpt && (
                            <p className="mh-choice-group__tip">{selectedOpt.tooltip}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Column 3: Lore & Continue CTA */}
              <section className="mh-panel mh-panel--lore" aria-label="Species lore">
                <div>
                  <h2 className="mh-panel__title">Lore &amp; Heritage</h2>
                  <p className="mh-panel__lore">{activeSpecies.lore}</p>
                </div>

                <button
                  type="button"
                  className="mh-btn-primary mh-detail-continue"
                  disabled={!canContinue}
                  onClick={() => navigate('/builder/class')}
                >
                  Continue to Class →
                </button>
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
