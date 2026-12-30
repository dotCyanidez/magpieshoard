import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type {
  BackgroundAttachmentCategory,
  BackgroundFeatureDraft,
} from '../../../viewmodels/backgroundCreatorViewModel';
import type {
  ModifierConfigDraft,
  OptionActionDraft,
  SpellConfigDraft,
  TraitAttachment,
} from '../../../viewmodels/speciesCreatorViewModel';
import { HomebrewStepBar } from '../../components/HomebrewStepBar';
import { SmartScrollBody } from '../../components/SmartScrollBody';
import { ModifierAttachmentModal } from '../../modals/homebrew/ModifierAttachmentModal';
import { OptionAttachmentModal } from '../../modals/homebrew/OptionAttachmentModal';
import { SpellAttachmentModal } from '../../modals/homebrew/SpellAttachmentModal';

interface AttachmentRowMeta {
  category: BackgroundAttachmentCategory;
  title: string;
  subtitle: string;
}

const BACKGROUND_ATTACHMENT_ROWS: readonly AttachmentRowMeta[] = [
  {
    category: 'modifiers',
    title: 'Modifiers',
    subtitle: 'Skill, tool, or language proficiencies and bonuses',
  },
  {
    category: 'options',
    title: 'Options',
    subtitle: 'Selectable sub-choices (e.g., Guild Specialty or Language Choice)',
  },
  {
    category: 'spells',
    title: 'Spells',
    subtitle: 'Bonus or origin spells granted by this background feature',
  },
];

export interface AddBackgroundFeaturePageProps {
  featureDraft: BackgroundFeatureDraft | null;
  activeAttachmentModal: BackgroundAttachmentCategory | null;
  editingAttachment: TraitAttachment | null;
  onStartNewFeature: () => void;
  onStartEditFeature: (featureId: string) => void;
  onUpdateFeatureDraft: (
    partial: Partial<Pick<BackgroundFeatureDraft, 'name' | 'description'>>,
  ) => void;
  onOpenAttachmentModal: (category: BackgroundAttachmentCategory) => void;
  onOpenEditAttachmentModal: (category: BackgroundAttachmentCategory, attachmentId: string) => void;
  onCloseAttachmentModal: () => void;
  onAddAttachment: (
    category: BackgroundAttachmentCategory,
    label: string,
    detail: string,
    actions?: OptionActionDraft[],
    modifierConfig?: ModifierConfigDraft,
    spellConfig?: SpellConfigDraft,
  ) => void;
  onUpdateAttachment: (
    category: BackgroundAttachmentCategory,
    attachmentId: string,
    label: string,
    detail: string,
    actions?: OptionActionDraft[],
    modifierConfig?: ModifierConfigDraft,
    spellConfig?: SpellConfigDraft,
  ) => void;
  onRemoveAttachment: (category: BackgroundAttachmentCategory, attachmentId: string) => void;
  onSaveFeature: () => boolean;
}

export function AddBackgroundFeaturePage({
  featureDraft,
  activeAttachmentModal,
  editingAttachment,
  onStartNewFeature,
  onStartEditFeature,
  onUpdateFeatureDraft,
  onOpenAttachmentModal,
  onOpenEditAttachmentModal,
  onCloseAttachmentModal,
  onAddAttachment,
  onUpdateAttachment,
  onRemoveAttachment,
  onSaveFeature,
}: AddBackgroundFeaturePageProps) {
  const navigate = useNavigate();
  const { featureId } = useParams<{ featureId?: string }>();
  const [expandedCategories, setExpandedCategories] = useState<
    Partial<Record<BackgroundAttachmentCategory, boolean>>
  >({});

  useEffect(() => {
    if (featureId) {
      if (!featureDraft || featureDraft.id !== featureId) {
        onStartEditFeature(featureId);
      }
    } else if (!featureDraft) {
      onStartNewFeature();
    }
  }, [featureId, featureDraft, onStartEditFeature, onStartNewFeature]);

  const toggleCategory = (category: BackgroundAttachmentCategory) => {
    setExpandedCategories((prev) => ({ ...prev, [category]: !prev[category] }));
  };

  const handleSave = () => {
    const saved = onSaveFeature();
    if (saved) {
      navigate('/homebrew/new/background');
    }
  };

  const name = featureDraft?.name ?? '';
  const description = featureDraft?.description ?? '';
  const canSave = name.trim().length > 0;

  return (
    <div className="mh-hb-page">
      <HomebrewStepBar
        activeStep={2}
        stepOneLabel="I. Origin & Proficiencies"
        stepTwoLabel="II. Features & Gear"
        stepThreeLabel="III. Overview"
      />

      <main className="mh-hb-editor">
        <header className="mh-hb-editor__bar">
          <div className="mh-hb-editor__bar-left">
            <Link to="/homebrew/new/background" className="mh-hb-back-btn mh-hb-back-btn--wide">
              ← Back to Background
            </Link>
            <h1 className="mh-hb-editor__title">Add Background Feature</h1>
          </div>

          <button
            type="button"
            className="mh-hb-primary-btn mh-hb-primary-btn--compact"
            disabled={!canSave}
            onClick={handleSave}
          >
            Save Feature →
          </button>
        </header>

        <div className="mh-hb-editor__grid mh-hb-editor__grid--trait">
          <section className="mh-hb-card" aria-label="Feature Basics">
            <p className="mh-hb-card__eyebrow">FEATURE BASICS</p>

            <div className="mh-hb-field">
              <label htmlFor="bg-feature-name" className="mh-hb-field__label">
                Name
                <span className="mh-required-star" aria-hidden="true">
                  *
                </span>
              </label>
              <input
                id="bg-feature-name"
                type="text"
                className="mh-input"
                value={name}
                onChange={(event) => onUpdateFeatureDraft({ name: event.target.value })}
                placeholder="e.g. Archivist's Recall"
              />
            </div>

            <div className="mh-hb-field mh-hb-field--grow">
              <label htmlFor="bg-feature-description" className="mh-hb-field__label">
                Description
              </label>
              <textarea
                id="bg-feature-description"
                className="mh-input mh-hb-textarea mh-hb-textarea--tall"
                rows={14}
                value={description}
                onChange={(event) => onUpdateFeatureDraft({ description: event.target.value })}
                placeholder="Describe what this background feature grants at the table (no digital dice required)..."
              />
            </div>
          </section>

          <section
            className="mh-hb-card mh-hb-card--fill"
            aria-label="Feature Mechanics and Attachments"
          >
            <div className="mh-hb-card__inner">
              <div className="mh-panel__header">
                <p className="mh-hb-card__eyebrow">FEATURE MECHANICS &amp; ATTACHMENTS</p>
                <p className="mh-hb-card__subtitle">
                  Attach modular D&amp;D 5e (2024) rules blocks to this background feature.
                </p>
              </div>

              <SmartScrollBody>
                <div className="mh-hb-attach-list">
                  {BACKGROUND_ATTACHMENT_ROWS.map((row) => {
                    const items = featureDraft?.attachments[row.category] ?? [];
                    const isExpanded = Boolean(expandedCategories[row.category]);

                    return (
                      <div key={row.category} className="mh-hb-attach-row">
                        <div className="mh-hb-attach-row__top">
                          <button
                            type="button"
                            className="mh-hb-attach-row__info"
                            onClick={() => toggleCategory(row.category)}
                            aria-expanded={isExpanded}
                          >
                            <span className="mh-hb-attach-row__title">{row.title}</span>
                            <span className="mh-hb-attach-row__sub">{row.subtitle}</span>
                          </button>

                          <div className="mh-hb-attach-row__controls">
                            <span
                              className={
                                items.length > 0
                                  ? 'mh-hb-attach-row__count mh-hb-attach-row__count--active'
                                  : 'mh-hb-attach-row__count'
                              }
                            >
                              {items.length} added
                            </span>

                            <button
                              type="button"
                              className="mh-hb-add-btn mh-hb-add-btn--sm"
                              onClick={() => onOpenAttachmentModal(row.category)}
                            >
                              + Add
                            </button>

                            <button
                              type="button"
                              className="mh-hb-attach-row__chev"
                              aria-label={`Toggle ${row.title}`}
                              aria-expanded={isExpanded}
                              onClick={() => toggleCategory(row.category)}
                            >
                              {isExpanded ? '▴' : '▾'}
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="mh-hb-attach-row__items">
                            {items.length === 0 ? (
                              <p className="mh-hb-attach-row__empty">
                                No {row.title.toLowerCase()} attached yet.
                              </p>
                            ) : (
                              items.map((item) => (
                                <div key={item.id} className="mh-hb-attach-chip">
                                  <div>
                                    <p className="mh-hb-attach-chip__label">{item.label}</p>
                                    {item.detail ? (
                                      <p className="mh-hb-attach-chip__detail">{item.detail}</p>
                                    ) : null}
                                  </div>
                                  <div className="mh-hb-attach-chip__actions">
                                    <button
                                      type="button"
                                      className="mh-hb-inline-edit"
                                      onClick={() =>
                                        onOpenEditAttachmentModal(row.category, item.id)
                                      }
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      className="mh-hb-inline-remove"
                                      onClick={() => onRemoveAttachment(row.category, item.id)}
                                    >
                                      Remove
                                    </button>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </SmartScrollBody>
            </div>
          </section>
        </div>
      </main>

      <OptionAttachmentModal
        isOpen={activeAttachmentModal === 'options'}
        initialAttachment={activeAttachmentModal === 'options' ? editingAttachment : null}
        onClose={onCloseAttachmentModal}
        onSaveNew={(label, detail, actions) => {
          onAddAttachment('options', label, detail, actions);
          setExpandedCategories((prev) => ({ ...prev, options: true }));
        }}
        onSaveEdit={(id, label, detail, actions) => {
          onUpdateAttachment('options', id, label, detail, actions);
          setExpandedCategories((prev) => ({ ...prev, options: true }));
        }}
      />

      <ModifierAttachmentModal
        isOpen={activeAttachmentModal === 'modifiers'}
        initialAttachment={activeAttachmentModal === 'modifiers' ? editingAttachment : null}
        onClose={onCloseAttachmentModal}
        onSaveNew={(label, detail, config) => {
          onAddAttachment('modifiers', label, detail, undefined, config);
          setExpandedCategories((prev) => ({ ...prev, modifiers: true }));
        }}
        onSaveEdit={(id, label, detail, config) => {
          onUpdateAttachment('modifiers', id, label, detail, undefined, config);
          setExpandedCategories((prev) => ({ ...prev, modifiers: true }));
        }}
      />

      <SpellAttachmentModal
        isOpen={activeAttachmentModal === 'spells'}
        initialAttachment={activeAttachmentModal === 'spells' ? editingAttachment : null}
        onClose={onCloseAttachmentModal}
        onSaveNew={(label, detail, config) => {
          onAddAttachment('spells', label, detail, undefined, undefined, config);
          setExpandedCategories((prev) => ({ ...prev, spells: true }));
        }}
        onSaveEdit={(id, label, detail, config) => {
          onUpdateAttachment('spells', id, label, detail, undefined, undefined, config);
          setExpandedCategories((prev) => ({ ...prev, spells: true }));
        }}
      />
    </div>
  );
}
