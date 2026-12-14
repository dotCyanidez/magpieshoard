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
  isLoading: boolean;
  error: string | null;
  onLoadClasses: () => void;
  onSelectClass: (classId: string) => void;
  onSetCharacterName: (name: string) => void;
}

export function ClassGridView({
  classList,
  selectedClassId,
  characterName,
  editingCharacterId = null,
  isLoading,
  error,
  onLoadClasses,
  onSelectClass,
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
          <p className="mh-chapter-eyebrow">CHAPTER II &nbsp;—&nbsp; CALLING</p>
          <h1 className="mh-builder__title">Choose a Class</h1>
          <p className="mh-builder__subtitle">
            Select a class to view its traits, proficiencies, spells, and lore.
          </p>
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
