import type { SpeciesDto } from '@magpies-hoard/domain';
import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BuilderStepBar } from '../../components/BuilderStepBar';
import { GoldHoverTip } from '../../components/GoldHoverTip';
import { SeamlessCollapsible } from '../../components/SeamlessCollapsible';

const SPECIES_ART: Record<string, string> = {
  human: '/assets/species-human.png',
  elf: '/assets/species-elf.png',
  orc: '/assets/species-orc.png',
  dwarf: '/assets/species-dwarf.png',
  tiefling: '/assets/species-tiefling.png',
  dragonborn: '/assets/species-dragonborn.png',
};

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

  const artUrl = activeSpecies ? SPECIES_ART[activeSpecies.id] : undefined;

  return (
    <div className="mh-builder">
      <BuilderStepBar activeStep="species" />

      <main className="mh-builder__container">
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
                <p className="mh-chapter-eyebrow">CHAPTER I &nbsp;—&nbsp; SELECTED SPECIES</p>
                <h1 className="mh-builder__title">{activeSpecies.name}</h1>
              </div>
              <Link to="/builder/species" className="mh-change-btn">
                ← Change Species
              </Link>
            </header>

            <div className="mh-detail-3col mh-detail-3col--equal">
              {/* Column 1: Seamless Collapsible Species Features */}
              <section className="mh-panel" aria-label="Species features">
                <h2 className="mh-panel__heading">Species features</h2>
                <p className="mh-panel__sub">Open a feature when you want the details.</p>

                <div className="mh-feature-list">
                  <SeamlessCollapsible title="Creature Type" summary="Humanoid">
                    <p className="mh-feature-list__desc">
                      You are a Humanoid, affected by spells and effects targeting mortal folk.
                    </p>
                  </SeamlessCollapsible>
                  <SeamlessCollapsible
                    title="Size & Speed"
                    summary={`${activeSpecies.size} · Walking ${activeSpecies.speedFt} ft`}
                  >
                    <p className="mh-feature-list__desc">
                      Your size is {activeSpecies.size} and your base walking speed is{' '}
                      {activeSpecies.speedFt} feet.
                    </p>
                  </SeamlessCollapsible>
                  {activeSpecies.features.map((feature) => (
                    <SeamlessCollapsible
                      key={feature.id}
                      title={feature.name}
                      summary={feature.summary}
                    >
                      <p className="mh-feature-list__desc">{feature.description}</p>
                    </SeamlessCollapsible>
                  ))}
                </div>
              </section>

              {/* Column 2: Interactive Choice Dropdowns with Gold Hover Tips */}
              <section className="mh-panel mh-panel--stretch" aria-label="Species choices">
                <div>
                  <h2 className="mh-panel__heading">Your choices</h2>
                  <p className="mh-panel__sub">Just the decisions your character needs.</p>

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
                              <label
                                htmlFor={`choice-${group.id}`}
                                className="mh-field__label mh-field__label--gold"
                              >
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
                              className="mh-field__input mh-select-v8"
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
                </div>

                <p className="mh-panel__footnote">2024 5e Rules · Common choice presets</p>
              </section>

              {/* Column 3: A Little Lore (Portrait + Lore + CTA + Italic Gold Quote) */}
              <section className="mh-panel mh-panel--stretch" aria-label="Species lore">
                <div>
                  <h2 className="mh-panel__heading">A little lore</h2>
                  {artUrl && (
                    <div className="mh-lore-portrait">
                      <img src={artUrl} alt="" className="mh-lore-portrait__img" />
                    </div>
                  )}
                  <p className="mh-panel__lore">{activeSpecies.lore}</p>
                </div>

                <div>
                  <button
                    type="button"
                    className="mh-btn-primary mh-detail-continue"
                    disabled={!canContinue}
                    onClick={() => navigate('/builder/class')}
                  >
                    Continue to Class &nbsp;→
                  </button>
                  <p className="mh-lore-quote">
                    Your ancestry is a beginning, not a limit on who your character can become.
                  </p>
                </div>
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
