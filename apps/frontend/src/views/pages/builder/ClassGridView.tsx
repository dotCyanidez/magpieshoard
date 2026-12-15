import type { ClassDto } from '@magpies-hoard/domain';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BuilderStepBar } from '../../components/BuilderStepBar';
import { RibbonBanner } from '../../components/RibbonBanner';

const CLASS_ART: Record<string, string> = {
  paladin: '/assets/class-fighter.png',
  fighter: '/assets/class-fighter.png',
  wizard: '/assets/class-wizard.png',
  ranger: '/assets/class-ranger.png',
};

const CLASS_TAGLINE: Record<string, string> = {
  paladin: 'Oathbound defender · Armor & Smites',
  fighter: 'Master of steel & Weapon Masteries',
  wizard: 'Arcane scholar · Spellbook & Rituals',
  rogue: 'Precision striker · Sneak Attack',
  cleric: 'Divine conduit · Wards & Healing',
  ranger: 'Wilderness tracker · Primal Magic',
};

export interface ClassGridViewProps {
  classList: ClassDto[];
  selectedClassId: string | null;
  characterName: string;
  editingCharacterId?: string | null;
  isAuthenticated?: boolean;
  includeHomebrew?: boolean;
  homebrewCount?: number;
  isLoadingHomebrew?: boolean;
  homebrewError?: string | null;
  isLoading: boolean;
  error: string | null;
  onLoadClasses: () => void;
  onSelectClass: (classId: string) => void;
  onToggleHomebrew?: (enabled: boolean) => void;
  onSetCharacterName: (name: string) => void;
}

export function ClassGridView({
  classList,
  selectedClassId,
  characterName,
  editingCharacterId = null,
  isAuthenticated = false,
  includeHomebrew = false,
  homebrewCount = 0,
  isLoadingHomebrew = false,
  homebrewError = null,
  isLoading,
  error,
  onLoadClasses,
  onSelectClass,
  onToggleHomebrew,
  onSetCharacterName,
}: ClassGridViewProps) {
  useEffect(() => {
    if (classList.length === 0) onLoadClasses();
  }, [classList.length, onLoadClasses]);

  return (
    <div className="mh-builder">
      <BuilderStepBar
        activeStep="class"
        characterName={characterName}
        onCharacterNameChange={onSetCharacterName}
        editingCharacterId={editingCharacterId}
      />

      <main className="mh-builder__container">
        <header className="mh-builder__header">
          <div className="mh-builder__header-row">
            <div>
              <p className="mh-chapter-eyebrow">CHAPTER II &nbsp;—&nbsp; CALLING</p>
              <h1 className="mh-builder__title">Choose a Class</h1>
              <p className="mh-builder__subtitle">
                Select a class to view its traits, proficiencies, spells, and lore.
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
                      ? 'Include your private Homebrew classes'
                      : 'Sign in to include your private Homebrew'
                  }
                >
                  <span className="mh-hb-toggle__label">Homebrew</span>
                  <input
                    type="checkbox"
                    className="mh-hb-toggle__input"
                    aria-label="Include my Homebrew Classes"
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
                      No homebrew classes yet —{' '}
                      <Link to="/homebrew/new/class" className="mh-hb-toggle__link">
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
        </header>

        {isLoading && <p className="mh-builder__status">Loading SRD 5.2 classes...</p>}
        {error && (
          <p className="mh-modal__error" role="alert">
            {error}
          </p>
        )}

        <section className="mh-ribbon-grid" aria-label="Available classes" data-tour="class-grid">
          {classList.map((cls) => {
            const isSelected = cls.id === selectedClassId;
            const artUrl = CLASS_ART[cls.id];
            const tagline =
              CLASS_TAGLINE[cls.id] ?? `d${cls.hitDie} Hit Die · ★ ${cls.keyStats.join(' · ')}`;

            return (
              <Link
                key={cls.id}
                to={`/builder/class/${cls.id}`}
                className={
                  isSelected ? 'mh-ribbon-card mh-ribbon-card--selected' : 'mh-ribbon-card'
                }
                onClick={() => onSelectClass(cls.id)}
              >
                <div className="mh-ribbon-card__frame">
                  {cls.source === 'homebrew' && (
                    <span className="mh-ribbon-card__hb-badge">Homebrew</span>
                  )}
                  <div className="mh-ribbon-card__portrait">
                    {artUrl ? (
                      <img src={artUrl} alt="" className="mh-ribbon-card__img" />
                    ) : (
                      <div className="mh-ribbon-card__fallback" aria-hidden="true">
                        <span>d{cls.hitDie}</span>
                      </div>
                    )}
                  </div>
                  <p className="mh-ribbon-card__tagline">{tagline}</p>
                </div>
                <RibbonBanner label={cls.name} />
              </Link>
            );
          })}
        </section>
      </main>
    </div>
  );
}
