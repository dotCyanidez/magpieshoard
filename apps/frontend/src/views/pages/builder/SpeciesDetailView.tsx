import type { SpeciesDto } from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BuilderStepBar } from '../../components/BuilderStepBar';
import { ChoiceDropdown } from '../../components/ChoiceDropdown';
import { SeamlessCollapsible } from '../../components/SeamlessCollapsible';
import { SmartScrollBody } from '../../components/SmartScrollBody';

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
  characterName: string;
  editingCharacterId?: string | null;
  canContinue: boolean;
  isLoading: boolean;
  onSelectSpecies: (speciesId: string) => void;
  onSetChoice: (groupId: string, optionId: string) => void;
  onSetCharacterName: (name: string) => void;
}

export function SpeciesDetailView({
  speciesList,
  selectedSpecies,
  speciesChoices,
  characterName,
  editingCharacterId = null,
  canContinue,
  isLoading,
  onSelectSpecies,
  onSetChoice,
  onSetCharacterName,
}: SpeciesDetailViewProps) {
  const { speciesId } = useParams<{ speciesId: string }>();
  const navigate = useNavigate();
  const [showMissing, setShowMissing] = useState(false);

  useEffect(() => {
    if (speciesId && speciesList.length > 0 && selectedSpecies?.id !== speciesId) {
      onSelectSpecies(speciesId);
    }
  }, [speciesId, speciesList.length, selectedSpecies?.id, onSelectSpecies]);

  useEffect(() => {
    if (canContinue && showMissing) setShowMissing(false);
  }, [canContinue, showMissing]);

  const activeSpecies =
    selectedSpecies ?? speciesList.find((item) => item.id === speciesId) ?? null;

  const missingChoices =
    activeSpecies?.choices.filter((g) => !speciesChoices[g.id]).map((g) => g.label) ?? [];

  const artUrl = activeSpecies ? SPECIES_ART[activeSpecies.id] : undefined;

  return (
    <div className="mh-builder">
      <BuilderStepBar
        activeStep="species"
        characterName={characterName}
        onCharacterNameChange={onSetCharacterName}
        editingCharacterId={editingCharacterId}
      />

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
              <Link
                to={
                  editingCharacterId
                    ? `/builder/species?edit=${encodeURIComponent(editingCharacterId)}`
                    : '/builder/species'
                }
                className="mh-change-btn"
              >
                ← Change Species
              </Link>
            </header>

            <div className="mh-detail-3col mh-detail-3col--equal mh-detail-3col--locked">
              {/* Column 1: Seamless Collapsible Species Features */}
              <section
                className="mh-panel"
                aria-label="Species features"
                data-tour="species-features"
              >
                <div className="mh-panel__header">
                  <h2 className="mh-panel__heading">Species features</h2>
                  <p className="mh-panel__sub">Open a feature when you want the details.</p>
                </div>

                <SmartScrollBody>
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
                </SmartScrollBody>
              </section>

              {/* Column 2: Interactive Choice Dropdowns with Gold Hover Tips */}
              <section
                className="mh-panel mh-panel--stretch"
                aria-label="Species choices"
                data-tour="species-choices"
              >
                <div className="mh-panel__header">
                  <h2 className="mh-panel__heading">Your choices</h2>
                  <p className="mh-panel__sub">Just the decisions your character needs.</p>
                </div>

                <SmartScrollBody>
                  {activeSpecies.choices.length === 0 ? (
                    <p className="mh-panel__muted">
                      {activeSpecies.name} has no extra choices required at Step I — all traits are
                      granted automatically!
                    </p>
                  ) : (
                    <div className="mh-choice-list">
                      {activeSpecies.choices.map((group) => (
                        <ChoiceDropdown
                          key={group.id}
                          id={`choice-${group.id}`}
                          label={group.label}
                          value={speciesChoices[group.id] ?? ''}
                          options={group.options}
                          onChange={(optionId) => onSetChoice(group.id, optionId)}
                          highlightMissing={showMissing}
                        />
                      ))}
                    </div>
                  )}
                </SmartScrollBody>

                <div className="mh-panel__footer">
                  <p className="mh-panel__footnote">2024 5e Rules · Common choice presets</p>
                </div>
              </section>

              {/* Column 3: A Little Lore (Portrait + Lore + CTA + Italic Gold Quote) */}
              <section className="mh-panel mh-panel--stretch" aria-label="Species lore">
                <div className="mh-panel__header">
                  <h2 className="mh-panel__heading">A little lore</h2>
                </div>

                <SmartScrollBody>
                  {artUrl && (
                    <div className="mh-lore-portrait">
                      <img src={artUrl} alt="" className="mh-lore-portrait__img" />
                    </div>
                  )}
                  <p className="mh-panel__lore">{activeSpecies.lore}</p>
                </SmartScrollBody>

                <div className="mh-panel__footer">
                  <div
                    className={
                      !canContinue
                        ? 'mh-continue-wrap mh-continue-wrap--blocked'
                        : 'mh-continue-wrap'
                    }
                    onClick={!canContinue ? () => setShowMissing(true) : undefined}
                  >
                    <button
                      type="button"
                      className="mh-btn-primary mh-detail-continue"
                      data-tour="species-continue"
                      disabled={!canContinue}
                      onClick={() => navigate('/builder/class')}
                    >
                      Continue to Class &nbsp;→
                    </button>
                  </div>
                  {showMissing && missingChoices.length > 0 && (
                    <p className="mh-missing-hint" role="status">
                      Missing: {missingChoices.join(', ')}
                    </p>
                  )}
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
