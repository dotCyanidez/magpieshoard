import type { ClassDto } from '@magpies-hoard/domain';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BuilderStepBar } from '../../components/BuilderStepBar';

export interface ClassGridViewProps {
  classList: ClassDto[];
  selectedClassId: string | null;
  isLoading: boolean;
  error: string | null;
  onLoadClasses: () => void;
  onSelectClass: (classId: string) => void;
}

export function ClassGridView({
  classList,
  selectedClassId,
  isLoading,
  error,
  onLoadClasses,
  onSelectClass,
}: ClassGridViewProps) {
  useEffect(() => {
    if (classList.length === 0) onLoadClasses();
  }, [classList.length, onLoadClasses]);

  return (
    <div className="mh-builder">
      <BuilderStepBar activeStep="class" />

      <main className="mh-builder__container">
        <header className="mh-builder__header">
          <p className="mh-home__eyebrow">Step II — Choose Your Calling</p>
          <h1 className="mh-builder__title">Choose a Class</h1>
          <p className="mh-builder__subtitle">
            Your class defines your Hit Die, Key Stats, combat role, and magical abilities.
          </p>
        </header>

        {isLoading && <p className="mh-builder__status">Loading SRD 5.2 classes...</p>}
        {error && (
          <p className="mh-modal__error" role="alert">
            {error}
          </p>
        )}

        <section className="mh-species-grid" aria-label="Available classes">
          {classList.map((cls) => {
            const isSelected = cls.id === selectedClassId;
            return (
              <Link
                key={cls.id}
                to={`/builder/class/${cls.id}`}
                className={
                  isSelected ? 'mh-species-card mh-species-card--selected' : 'mh-species-card'
                }
                onClick={() => onSelectClass(cls.id)}
              >
                <div className="mh-species-card__ribbon" aria-hidden="true">
                  <span className="mh-species-card__badge">d{cls.hitDie} Hit Die</span>
                  <span className="mh-species-card__size">★ {cls.keyStats.join(' · ')}</span>
                </div>
                <h2 className="mh-species-card__name">{cls.name}</h2>
                <p className="mh-species-card__lore">{cls.lore}</p>
                <span className="mh-species-card__meta">
                  Saves: {cls.savingThrowProficiencies.join(', ')}
                </span>
              </Link>
            );
          })}
        </section>
      </main>
    </div>
  );
}
