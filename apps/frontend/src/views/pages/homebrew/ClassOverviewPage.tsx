import type { HomebrewEntryDto } from '@magpies-hoard/domain';
import { Link, useNavigate } from 'react-router-dom';
import type {
  ClassCreatorDraft,
  ClassProgressionRow,
} from '../../../viewmodels/classCreatorViewModel';
import { HomebrewStepBar } from '../../components/HomebrewStepBar';

export interface ClassOverviewPageProps {
  draft: ClassCreatorDraft;
  progressionTable: ClassProgressionRow[];
  isSaving: boolean;
  error: string | null;
  onSaveClass: () => Promise<HomebrewEntryDto | null>;
  onResetDraft: () => void;
}

export function ClassOverviewPage({
  draft,
  progressionTable,
  isSaving,
  error,
  onSaveClass,
  onResetDraft,
}: ClassOverviewPageProps) {
  const navigate = useNavigate();

  const handleSave = async () => {
    const created = await onSaveClass();
    if (created) {
      onResetDraft();
      navigate('/homebrew');
    }
  };

  const summaryParts = [
    `Hit Die: ${draft.hitDie || 'd8'}`,
    draft.keyStats ? `Typical Key Stats: ${draft.keyStats}` : null,
    draft.savingThrows ? `Saves: ${draft.savingThrows}` : null,
    draft.spellcasting || 'None',
    `Subclass at Lv ${draft.subclassLevel ?? 3}`,
  ].filter(Boolean);

  const scalingHeader = (draft.levelScaling.columnName || 'SCALING DIE').toUpperCase();

  return (
    <div className="mh-hb-page">
      <HomebrewStepBar activeStep={2} stepOneLabel="I. Class Chassis" />

      <main className="mh-hb-editor">
        <header className="mh-hb-editor__bar">
          <div className="mh-hb-editor__bar-left">
            <Link to="/homebrew/new/class" className="mh-hb-back-btn mh-hb-back-btn--wide">
              ← Edit Class
            </Link>
            <h1 className="mh-hb-editor__title">Class Overview &amp; Table</h1>
          </div>

          <button
            type="button"
            className="mh-hb-primary-btn mh-hb-primary-btn--wide"
            disabled={isSaving || !draft.name.trim()}
            onClick={() => void handleSave()}
          >
            {isSaving ? 'Saving…' : 'Save Class to Hoard →'}
          </button>
        </header>

        {error && (
          <p className="mh-modal__error mh-hb-overview__error" role="alert">
            {error}
          </p>
        )}

        <section className="mh-hb-overview" aria-label="Homebrew Class Overview">
          <p className="mh-hb-card__eyebrow">
            HOMEBREW FULL CLASS &nbsp;·&nbsp; L1–20 PROGRESSION READY
          </p>
          <h2 className="mh-hb-overview__name">{draft.name.trim() || 'Untitled Class'}</h2>
          <p className="mh-class-overview__summary">{summaryParts.join('  ·  ')}</p>

          <div className="mh-class-table" role="region" aria-label="Class L1–20 Progression Table">
            <div className="mh-class-table__head">
              <span>LEVEL</span>
              <span>PROF</span>
              <span>CLASS FEATURES</span>
              <span>SPELL SLOTS (LV 1–5)</span>
              <span className="mh-class-table__right">{scalingHeader}</span>
            </div>

            <div className="mh-class-table__body">
              {progressionTable.map((row) => (
                <div key={row.level} className="mh-class-table__row">
                  <span className="mh-class-table__lv">Lv {row.level}</span>
                  <span className="mh-class-table__prof">{row.proficiencyBonus}</span>
                  <span className="mh-class-table__features">
                    {row.features.length > 0 ? row.features.join(', ') : '—'}
                  </span>
                  <span className="mh-class-table__slots">{row.spellSlots}</span>
                  <span className="mh-class-table__scale">{row.scalingValue}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

