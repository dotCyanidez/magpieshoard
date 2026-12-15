import { useEffect, useRef } from 'react';
import type { SpeciesDto } from '@magpies-hoard/domain';
import { Link, useSearchParams } from 'react-router-dom';
import { BuilderStepBar } from '../../components/BuilderStepBar';
import { RibbonBanner } from '../../components/RibbonBanner';

const SPECIES_ART: Record<string, string> = {
  human: '/assets/species-human.png',
  elf: '/assets/species-elf.png',
  orc: '/assets/species-orc.png',
  dwarf: '/assets/species-dwarf.png',
  tiefling: '/assets/species-tiefling.png',
  dragonborn: '/assets/species-dragonborn.png',
};

const SPECIES_TAGLINE: Record<string, string> = {
  human: 'Adaptable · +1 Skill · +1 Feat',
  elf: 'Darkvision · Fey Ancestry · Lineage',
  orc: 'Adrenaline Rush · Relentless',
  dwarf: 'Darkvision 120 ft · Toughness',
  tiefling: 'Fiendish Legacy · Innate Magic',
  dragonborn: 'Breath Weapon · Draconic Flight',
};

export interface SpeciesGridViewProps {
  speciesList: SpeciesDto[];
  selectedSpeciesId: string | null;
  editingCharacterId?: string | null;
  characterName?: string;
  isAuthenticated?: boolean;
  includeHomebrew?: boolean;
  homebrewCount?: number;
  isLoadingHomebrew?: boolean;
  homebrewError?: string | null;
  isLoading: boolean;
  error: string | null;
  onSelectSpecies: (speciesId: string) => void;
  onToggleHomebrew?: (enabled: boolean) => void;
  onSetCharacterName?: (name: string) => void;
  onLoadCharacterForEdit?: (characterId: string) => void;
  onClearEditingCharacter?: () => void;
}

export function SpeciesGridView({
  speciesList,
  selectedSpeciesId,
  editingCharacterId = null,
  characterName = '',
  isAuthenticated = false,
  includeHomebrew = false,
  homebrewCount = 0,
  isLoadingHomebrew = false,
  homebrewError = null,
  isLoading,
  error,
  onSelectSpecies,
  onToggleHomebrew,
  onSetCharacterName,
  onLoadCharacterForEdit,
  onClearEditingCharacter,
}: SpeciesGridViewProps) {
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const attemptedEditIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!editId) {
      attemptedEditIdRef.current = null;
      if (onClearEditingCharacter) {
        onClearEditingCharacter();
      }
      return;
    }

    if (
      editId !== editingCharacterId &&
      editId !== attemptedEditIdRef.current &&
      onLoadCharacterForEdit
    ) {
      attemptedEditIdRef.current = editId;
      onLoadCharacterForEdit(editId);
    }
  }, [editId, editingCharacterId, onLoadCharacterForEdit, onClearEditingCharacter]);

  return (
    <div className="mh-builder">
      <BuilderStepBar
        activeStep="species"
        characterName={characterName}
        onCharacterNameChange={onSetCharacterName}
        editingCharacterId={editingCharacterId}
      />

      <main className="mh-builder__container">
        <header className="mh-builder__header">
          <div className="mh-builder__header-row">
            <div>
              <p className="mh-chapter-eyebrow">CHAPTER I &nbsp;—&nbsp; ANCESTRY</p>
              <h1 className="mh-builder__title">Choose a Species</h1>
              <p className="mh-builder__subtitle">
                Select a species to inspect its traits, choices, and lore.
              </p>
            </div>
            {onToggleHomebrew && (
              <div className="mh-hb-toggle-bar">
                <label
                  className={
                    isAuthenticated ? 'mh-hb-toggle' : 'mh-hb-toggle mh-hb-toggle--disabled'
                  }
                  title={
                    isAuthenticated
                      ? 'Include your private Homebrew species'
                      : 'Sign in to include your private Homebrew'
                  }
                >
                  <span className="mh-hb-toggle__label">Homebrew</span>
                  <input
                    type="checkbox"
                    className="mh-hb-toggle__input"
                    aria-label="Include my Homebrew Species"
                    checked={includeHomebrew}
                    disabled={!isAuthenticated}
                    onChange={(e) => onToggleHomebrew(e.target.checked)}
                  />
                  <span className="mh-hb-toggle__switch" aria-hidden="true" />
                </label>
                {!isAuthenticated && (
                  <span className="mh-hb-toggle__hint">Sign in to use Homebrew</span>
                )}
                {isAuthenticated && isLoadingHomebrew && (
                  <span className="mh-hb-toggle__hint">Loading...</span>
                )}
                {isAuthenticated &&
                  includeHomebrew &&
                  !isLoadingHomebrew &&
                  homebrewCount === 0 && (
                    <span className="mh-hb-toggle__hint">
                      No homebrew species yet —{' '}
                      <Link to="/homebrew/new/species" className="mh-hb-toggle__link">
                        create one
                      </Link>
                    </span>
                  )}
                {homebrewError && (
                  <span className="mh-hb-toggle__error" role="alert">
                    {homebrewError}
                  </span>
                )}
              </div>
            )}
          </div>
          {editingCharacterId && (
            <p className="mh-builder__status" data-testid="editing-character-banner">
              Editing saved character{characterName ? `: ${characterName}` : ''}. Live tabletop
              state is preserved when saving changes.
            </p>
          )}
        </header>

        {isLoading && <p className="mh-builder__status">Loading SRD 5.2 species...</p>}
        {error && (
          <p className="mh-modal__error" role="alert">
            {error}
          </p>
        )}

        <section className="mh-ribbon-grid" aria-label="Available species" data-tour="species-grid">
          {speciesList.map((species) => {
            const isSelected = species.id === selectedSpeciesId;
            const artUrl = SPECIES_ART[species.id];
            const tagline =
              SPECIES_TAGLINE[species.id] ?? `${species.size} · ${species.speedFt} ft.`;

            return (
              <Link
                key={species.id}
                to={`/builder/species/${species.id}`}
                className={
                  isSelected ? 'mh-ribbon-card mh-ribbon-card--selected' : 'mh-ribbon-card'
                }
                onClick={() => onSelectSpecies(species.id)}
              >
                <div className="mh-ribbon-card__frame">
                  {species.source === 'homebrew' && (
                    <span className="mh-ribbon-card__hb-badge">Homebrew</span>
                  )}
                  <div className="mh-ribbon-card__portrait">
                    {artUrl ? (
                      <img src={artUrl} alt="" className="mh-ribbon-card__img" />
                    ) : (
                      <div className="mh-ribbon-card__fallback" aria-hidden="true">
                        <span>{species.name.slice(0, 2).toUpperCase()}</span>
                      </div>
                    )}
                  </div>
                  <p className="mh-ribbon-card__tagline">{tagline}</p>
                </div>
                <RibbonBanner label={species.name} />
              </Link>
            );
          })}
        </section>
      </main>
    </div>
  );
}
