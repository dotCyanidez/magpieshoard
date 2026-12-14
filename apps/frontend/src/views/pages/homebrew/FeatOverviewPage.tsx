import { Link, useNavigate } from 'react-router-dom';
import type { HomebrewEntryDto } from '@magpies-hoard/domain';
import type { FeatDraft } from '../../../viewmodels/featCreatorViewModel';
import type { TraitAttachmentCategory } from '../../../viewmodels/speciesCreatorViewModel';
import { HomebrewStepBar } from '../../components/HomebrewStepBar';

export interface FeatOverviewPageProps {
  draft: FeatDraft;
  isSaving: boolean;
  error: string | null;
  onSaveFeat: () => Promise<HomebrewEntryDto | null>;
  onResetDraft: () => void;
}

const OVERVIEW_SECTIONS: ReadonlyArray<{
  category: TraitAttachmentCategory;
  label: string;
}> = [
  { category: 'prerequisites', label: 'Prerequisites' },
  { category: 'modifiers', label: 'Modifiers' },
  { category: 'options', label: 'Options' },
  { category: 'spells', label: 'Spells' },
  { category: 'actions', label: 'Actions' },
  { category: 'creatures', label: 'Creatures' },
];

export function FeatOverviewPage({
  draft,
  isSaving,
  error,
  onSaveFeat,
  onResetDraft,
}: FeatOverviewPageProps) {
  const navigate = useNavigate();

  const handleSave = async () => {
    const saved = await onSaveFeat();
    if (saved) {
      onResetDraft();
      navigate('/homebrew');
    }
  };

  return (
    <div className="mh-hb-page">
      <HomebrewStepBar activeStep={2} stepOneLabel="1. Feat Creator" stepTwoLabel="2. Overview" />

      <main className="mh-hb-editor">
        <header className="mh-hb-editor__bar">
          <div className="mh-hb-editor__bar-left">
            <Link to="/homebrew/new/feat" className="mh-hb-back-btn">
              ← Edit Feat
            </Link>
            <h1 className="mh-hb-editor__title">Feat Overview</h1>
          </div>

          <button
            type="button"
            className="mh-hb-primary-btn"
            disabled={isSaving || !draft.name.trim()}
            onClick={() => void handleSave()}
          >
            {isSaving ? 'Saving...' : 'Save Feat to Hoard →'}
          </button>
        </header>

        {error ? (
          <div className="mh-alert mh-alert--error" role="alert">
            {error}
          </div>
        ) : null}

        <section className="mh-hb-card mh-hb-overview" aria-label="Feat summary">
          <p className="mh-hb-card__eyebrow">HOMEBREW FEAT · READY TO SAVE</p>
          <h2 className="mh-hb-overview__name">{draft.name || 'Unnamed Feat'}</h2>

          {draft.description.trim() ? (
            <p className="mh-hb-overview__desc">{draft.description}</p>
          ) : null}

          <div className="mh-feat-overview__grid">
            {OVERVIEW_SECTIONS.map((section) => {
              const items = draft.attachments[section.category];
              return (
                <article key={section.category} className="mh-feat-overview__box">
                  <h3 className="mh-feat-overview__box-title">
                    {section.label}
                    {items.length > 0 ? ` (${items.length})` : ''}
                  </h3>
                  {items.length === 0 ? (
                    <p className="mh-feat-overview__box-empty">None attached</p>
                  ) : (
                    <p className="mh-feat-overview__box-text">
                      {items
                        .map((item) => {
                          const levelPrefix = item.levelRequired
                            ? `Level ${item.levelRequired}+ · `
                            : '';
                          return item.detail
                            ? `${levelPrefix}${item.label} · ${item.detail}`
                            : `${levelPrefix}${item.label}`;
                        })
                        .join('  ·  ')}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
