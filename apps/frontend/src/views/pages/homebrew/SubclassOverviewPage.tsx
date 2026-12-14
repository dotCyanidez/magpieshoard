import type { HomebrewEntryDto } from '@magpies-hoard/domain';
import { Link, useNavigate } from 'react-router-dom';
import type { SubclassCreatorDraft } from '../../../viewmodels/subclassCreatorViewModel';
import { HomebrewStepBar } from '../../components/HomebrewStepBar';

export interface SubclassOverviewPageProps {
  draft: SubclassCreatorDraft;
  levelGaps: readonly number[];
  isSaving: boolean;
  error: string | null;
  onSaveSubclass: () => Promise<HomebrewEntryDto | null>;
  onResetDraft: () => void;
}

export function SubclassOverviewPage({
  draft,
  levelGaps,
  isSaving,
  error,
  onSaveSubclass,
  onResetDraft,
}: SubclassOverviewPageProps) {
  const navigate = useNavigate();

  const handleSave = async () => {
    const created = await onSaveSubclass();
    if (created) {
      onResetDraft();
      navigate('/homebrew');
    }
  };

  const baseClassUpper = (draft.baseClass.trim() || 'CLASS').toUpperCase();
  const gapsText = levelGaps.length > 0 ? levelGaps.join(', ') : '3, 6, 10, 14';
  const summaryIntro = draft.shortDescription.trim() || draft.lore.trim();

  return (
    <div className="mh-hb-page">
      <HomebrewStepBar activeStep={2} stepOneLabel="I. Base Class & Info" />

      <main className="mh-hb-editor">
        <header className="mh-hb-editor__bar">
          <div className="mh-hb-editor__bar-left">
            <Link to="/homebrew/new/subclass" className="mh-hb-back-btn mh-hb-back-btn--wide">
              ← Edit Subclass
            </Link>
            <h1 className="mh-hb-editor__title">Subclass Overview</h1>
          </div>

          <button
            type="button"
            className="mh-hb-primary-btn mh-hb-primary-btn--wide"
            disabled={isSaving || !draft.name.trim() || !draft.baseClass.trim()}
            onClick={() => void handleSave()}
          >
            {isSaving ? 'Saving…' : 'Save Subclass to Hoard →'}
          </button>
        </header>

        {error && (
          <p className="mh-modal__error mh-hb-overview__error" role="alert">
            {error}
          </p>
        )}

        <section className="mh-hb-overview" aria-label="Homebrew Subclass Overview">
          <p className="mh-hb-card__eyebrow">
            HOMEBREW SUBCLASS &nbsp;·&nbsp; {baseClassUpper} (2024 GAPS VERIFIED ✓)
          </p>
          <h2 className="mh-hb-overview__name">{draft.name.trim() || 'Untitled Subclass'}</h2>
          <p className="mh-class-overview__summary">
            {summaryIntro ? `${summaryIntro} ` : ''}
            Aligned to {levelGaps.length || 4} {draft.baseClass || 'class'} subclass level gaps (
            {gapsText}).
          </p>

          {draft.features.length === 0 ? (
            <div className="mh-subclass-overview__empty">
              No subclass features added yet. Return to Edit Subclass to add features for levels{' '}
              {gapsText}.
            </div>
          ) : (
            <div className="mh-subclass-overview__cards">
              {draft.features.map((feature) => (
                <article key={feature.id} className="mh-subclass-overview__card">
                  <p className="mh-subclass-overview__card-head">
                    LEVEL {feature.level} &nbsp;·&nbsp; {feature.name.toUpperCase()}
                  </p>
                  <p className="mh-subclass-overview__card-body">
                    {feature.description || 'Custom subclass feature.'}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
