import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { ClassFeatureDraft } from '../../../viewmodels/classCreatorViewModel';
import type {
  CreatureConfigDraft,
  ModifierConfigDraft,
  OptionActionDraft,
  SpellConfigDraft,
  TraitAttachment,
  TraitAttachmentCategory,
} from '../../../viewmodels/speciesCreatorViewModel';
import { HoardDropdown } from '../../components/HoardDropdown';
import { HomebrewStepBar } from '../../components/HomebrewStepBar';
import { SmartScrollBody } from '../../components/SmartScrollBody';
import {
  buildActionSummary,
  ConfigureActionModal,
  createEmptyOptionAction,
} from '../../modals/homebrew/ConfigureActionModal';
import { CreatureAttachmentModal } from '../../modals/homebrew/CreatureAttachmentModal';
import { ModifierAttachmentModal } from '../../modals/homebrew/ModifierAttachmentModal';
import { OptionAttachmentModal } from '../../modals/homebrew/OptionAttachmentModal';
import { SpellAttachmentModal } from '../../modals/homebrew/SpellAttachmentModal';
import { TraitAttachmentModal } from '../../modals/homebrew/TraitAttachmentModal';

interface AttachmentRowMeta {
  category: TraitAttachmentCategory;
  title: string;
  subtitle: string;
}

const SUBCLASS_ATTACHMENT_ROWS: readonly AttachmentRowMeta[] = [
  {
    category: 'prerequisites',
    title: 'Prerequisites',
    subtitle: 'Level or subclass requirements for unlocking this feature',
  },
  {
    category: 'options',
    title: 'Options',
    subtitle: 'Selectable sub-choices (e.g., Fighting Style or Invocation)',
  },
  {
    category: 'modifiers',
    title: 'Modifiers',
    subtitle: 'Senses, resistances, proficiencies, or bonuses',
  },
  {
    category: 'spells',
    title: 'Spells',
    subtitle: 'Bonus or always-prepared spells granted by this feature',
  },
  {
    category: 'actions',
    title: 'Actions',
    subtitle: 'Custom Action, Bonus Action, or Reaction with level overrides',
  },
  {
    category: 'creatures',
    title: 'Creatures',
    subtitle: 'Attached companion, familiar, or summoned form',
  },
];

const FEATURE_LEVEL_OPTIONS = Array.from({ length: 20 }, (_, i) => ({
  value: String(i + 1),
  label: `Level ${i + 1}`,
}));

export interface AddSubclassFeaturePageProps {
  featureDraft: ClassFeatureDraft | null;
  activeAttachmentModal: TraitAttachmentCategory | null;
  editingAttachment: TraitAttachment | null;
  onStartNewFeature: () => void;
  onStartEditFeature: (featureId: string) => void;
  onUpdateFeatureDraft: (
    partial: Partial<Pick<ClassFeatureDraft, 'name' | 'level' | 'description'>>,
  ) => void;
  onOpenAttachmentModal: (category: TraitAttachmentCategory) => void;
  onOpenEditAttachmentModal: (category: TraitAttachmentCategory, attachmentId: string) => void;
  onCloseAttachmentModal: () => void;
  onAddAttachment: (
    category: TraitAttachmentCategory,
    label: string,
    detail: string,
    levelRequired?: number,
    actions?: OptionActionDraft[],
    modifierConfig?: ModifierConfigDraft,
    spellConfig?: SpellConfigDraft,
    creatureConfig?: CreatureConfigDraft,
  ) => void;
  onUpdateAttachment: (
    category: TraitAttachmentCategory,
    attachmentId: string,
    label: string,
    detail: string,
    levelRequired?: number,
    actions?: OptionActionDraft[],
    modifierConfig?: ModifierConfigDraft,
    spellConfig?: SpellConfigDraft,
    creatureConfig?: CreatureConfigDraft,
  ) => void;
  onRemoveAttachment: (category: TraitAttachmentCategory, attachmentId: string) => void;
  onSaveFeature: () => boolean;
}

export function AddSubclassFeaturePage({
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
}: AddSubclassFeaturePageProps) {
  const navigate = useNavigate();
  const { featureId } = useParams<{ featureId?: string }>();
  const [expandedCategories, setExpandedCategories] = useState<
    Partial<Record<TraitAttachmentCategory, boolean>>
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

  const toggleCategory = (category: TraitAttachmentCategory) => {
    setExpandedCategories((prev) => ({ ...prev, [category]: !prev[category] }));
  };

  const handleSave = () => {
    const saved = onSaveFeature();
    if (saved) {
      navigate('/homebrew/new/subclass');
    }
  };

  const name = featureDraft?.name ?? '';
  const level = featureDraft?.level ?? 3;
  const description = featureDraft?.description ?? '';
  const canSave = name.trim().length > 0;

  return (
    <div className="mh-hb-page">
      <HomebrewStepBar activeStep={1} stepOneLabel="I. Base Class & Info" />

      <main className="mh-hb-editor">
        <header className="mh-hb-editor__bar">
          <div className="mh-hb-editor__bar-left">
            <Link to="/homebrew/new/subclass" className="mh-hb-back-btn mh-hb-back-btn--wide">
              ← Back to Subclass
            </Link>
            <h1 className="mh-hb-editor__title">Add Subclass Feature</h1>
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
              <label htmlFor="subclass-feature-name" className="mh-hb-field__label">
                Name
                <span className="mh-required-star" aria-hidden="true">
                  *
                </span>
              </label>
              <input
                id="subclass-feature-name"
                type="text"
                className="mh-input"
                value={name}
                onChange={(event) => onUpdateFeatureDraft({ name: event.target.value })}
                placeholder="e.g. Aura of the Vault"
              />
            </div>

            <div className="mh-hb-field">
              <label
                id="subclass-feature-level-label"
                htmlFor="subclass-feature-level"
                className="mh-hb-field__label"
              >
                Level Available
              </label>
              <HoardDropdown
                id="subclass-feature-level"
                labelId="subclass-feature-level-label"
                value={String(level)}
                options={FEATURE_LEVEL_OPTIONS}
                onChange={(value) => onUpdateFeatureDraft({ level: value ? Number(value) : 3 })}
              />
            </div>

            <div className="mh-hb-field mh-hb-field--grow">
              <label htmlFor="subclass-feature-description" className="mh-hb-field__label">
                Description
              </label>
              <textarea
                id="subclass-feature-description"
                className="mh-input mh-hb-textarea mh-hb-textarea--tall"
                rows={10}
                value={description}
                onChange={(event) => onUpdateFeatureDraft({ description: event.target.value })}
                placeholder="Describe what this subclass feature grants at the table (no digital dice required)..."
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
                  Attach modular D&amp;D 5e (2024) rules blocks to this subclass feature.
                </p>
              </div>

              <SmartScrollBody>
                <div className="mh-hb-attach-list">
                  {SUBCLASS_ATTACHMENT_ROWS.map((row) => {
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
                                    <p className="mh-hb-attach-chip__label">
                                      {item.label}
                                      {item.levelRequired ? ` (Lv ${item.levelRequired})` : ''}
                                    </p>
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
          onAddAttachment('options', label, detail, undefined, actions);
          setExpandedCategories((prev) => ({ ...prev, options: true }));
        }}
        onSaveEdit={(id, label, detail, actions) => {
          onUpdateAttachment('options', id, label, detail, undefined, actions);
          setExpandedCategories((prev) => ({ ...prev, options: true }));
        }}
      />

      <ModifierAttachmentModal
        isOpen={activeAttachmentModal === 'modifiers'}
        initialAttachment={activeAttachmentModal === 'modifiers' ? editingAttachment : null}
        onClose={onCloseAttachmentModal}
        onSaveNew={(label, detail, config) => {
          onAddAttachment('modifiers', label, detail, undefined, undefined, config);
          setExpandedCategories((prev) => ({ ...prev, modifiers: true }));
        }}
        onSaveEdit={(id, label, detail, config) => {
          onUpdateAttachment('modifiers', id, label, detail, undefined, undefined, config);
          setExpandedCategories((prev) => ({ ...prev, modifiers: true }));
        }}
      />

      <SpellAttachmentModal
        isOpen={activeAttachmentModal === 'spells'}
        initialAttachment={activeAttachmentModal === 'spells' ? editingAttachment : null}
        onClose={onCloseAttachmentModal}
        onSaveNew={(label, detail, config) => {
          onAddAttachment('spells', label, detail, undefined, undefined, undefined, config);
          setExpandedCategories((prev) => ({ ...prev, spells: true }));
        }}
        onSaveEdit={(id, label, detail, config) => {
          onUpdateAttachment('spells', id, label, detail, undefined, undefined, undefined, config);
          setExpandedCategories((prev) => ({ ...prev, spells: true }));
        }}
      />

      <ConfigureActionModal
        isOpen={activeAttachmentModal === 'actions'}
        initialAction={
          activeAttachmentModal === 'actions' && editingAttachment
            ? (editingAttachment.actions?.[0] ?? {
                ...createEmptyOptionAction(),
                id: editingAttachment.id,
                name: editingAttachment.label,
                description: editingAttachment.detail,
                levelRequired: editingAttachment.levelRequired ?? null,
              })
            : null
        }
        fallbackName={`Action ${(featureDraft?.attachments.actions.length ?? 0) + 1}`}
        backLabel="Cancel"
        onBack={onCloseAttachmentModal}
        onSave={(action) => {
          const detail = buildActionSummary(action);
          if (activeAttachmentModal === 'actions' && editingAttachment) {
            onUpdateAttachment(
              'actions',
              editingAttachment.id,
              action.name,
              detail,
              action.levelRequired ?? undefined,
              [action],
            );
          } else {
            onAddAttachment('actions', action.name, detail, action.levelRequired ?? undefined, [
              action,
            ]);
          }
          setExpandedCategories((prev) => ({ ...prev, actions: true }));
        }}
      />

      <CreatureAttachmentModal
        isOpen={activeAttachmentModal === 'creatures'}
        initialAttachment={activeAttachmentModal === 'creatures' ? editingAttachment : null}
        onClose={onCloseAttachmentModal}
        onSaveNew={(label, detail, config) => {
          onAddAttachment(
            'creatures',
            label,
            detail,
            undefined,
            undefined,
            undefined,
            undefined,
            config,
          );
          setExpandedCategories((prev) => ({ ...prev, creatures: true }));
        }}
        onSaveEdit={(id, label, detail, config) => {
          onUpdateAttachment(
            'creatures',
            id,
            label,
            detail,
            undefined,
            undefined,
            undefined,
            undefined,
            config,
          );
          setExpandedCategories((prev) => ({ ...prev, creatures: true }));
        }}
      />

      <TraitAttachmentModal
        category={activeAttachmentModal === 'prerequisites' ? 'prerequisites' : null}
        initialAttachment={activeAttachmentModal === 'prerequisites' ? editingAttachment : null}
        onClose={onCloseAttachmentModal}
        onSubmit={(cat, label, detail, levelRequired) => {
          onAddAttachment(cat, label, detail, levelRequired);
          setExpandedCategories((prev) => ({ ...prev, [cat]: true }));
        }}
        onUpdate={(cat, id, label, detail, levelRequired) => {
          onUpdateAttachment(cat, id, label, detail, levelRequired);
          setExpandedCategories((prev) => ({ ...prev, [cat]: true }));
        }}
      />
    </div>
  );
}
