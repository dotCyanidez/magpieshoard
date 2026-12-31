import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type {
  CreatureConfigDraft,
  ModifierConfigDraft,
  OptionActionDraft,
  SpeciesTraitDraft,
  SpellConfigDraft,
  TraitAttachment,
  TraitAttachmentCategory,
} from '../../../viewmodels/speciesCreatorViewModel';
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

const ATTACHMENT_ROWS: readonly AttachmentRowMeta[] = [
  {
    category: 'prerequisites',
    title: 'Prerequisites',
    subtitle: 'Level or lineage requirements for unlocking this trait',
  },
  {
    category: 'options',
    title: 'Options',
    subtitle: 'Selectable sub-choices (e.g., Umbral Sight vs Starlight Step)',
  },
  {
    category: 'modifiers',
    title: 'Modifiers',
    subtitle: 'Senses (Darkvision), resistances, proficiencies, or bonuses',
  },
  {
    category: 'spells',
    title: 'Spells',
    subtitle: 'Innate legacy spells unlocked at Levels 1, 3, or 5',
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

export interface AddSpeciesTraitPageProps {
  traitDraft: SpeciesTraitDraft | null;
  activeAttachmentModal: TraitAttachmentCategory | null;
  editingAttachment: TraitAttachment | null;
  onStartNewTrait: () => void;
  onStartEditTrait: (traitId: string) => void;
  onUpdateTraitDraft: (partial: Partial<Pick<SpeciesTraitDraft, 'name' | 'description'>>) => void;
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
  onSaveTrait: () => boolean;
}

export function AddSpeciesTraitPage({
  traitDraft,
  activeAttachmentModal,
  editingAttachment,
  onStartNewTrait,
  onStartEditTrait,
  onUpdateTraitDraft,
  onOpenAttachmentModal,
  onOpenEditAttachmentModal,
  onCloseAttachmentModal,
  onAddAttachment,
  onUpdateAttachment,
  onRemoveAttachment,
  onSaveTrait,
}: AddSpeciesTraitPageProps) {
  const navigate = useNavigate();
  const { traitId } = useParams<{ traitId?: string }>();
  const [expandedCategories, setExpandedCategories] = useState<
    Partial<Record<TraitAttachmentCategory, boolean>>
  >({});

  useEffect(() => {
    if (traitId) {
      if (!traitDraft || traitDraft.id !== traitId) {
        onStartEditTrait(traitId);
      }
    } else if (!traitDraft) {
      onStartNewTrait();
    }
  }, [traitId, traitDraft, onStartEditTrait, onStartNewTrait]);

  const toggleCategory = (category: TraitAttachmentCategory) => {
    setExpandedCategories((prev) => ({ ...prev, [category]: !prev[category] }));
  };

  const handleSave = () => {
    const saved = onSaveTrait();
    if (saved) {
      navigate('/homebrew/new/species');
    }
  };

  const name = traitDraft?.name ?? '';
  const description = traitDraft?.description ?? '';
  const canSave = name.trim().length > 0;

  return (
    <div className="mh-hb-page">
      <HomebrewStepBar activeStep={1} stepOneLabel="I. Species & Traits" />

      <main className="mh-hb-editor">
        <header className="mh-hb-editor__bar">
          <div className="mh-hb-editor__bar-left">
            <Link to="/homebrew/new/species" className="mh-hb-back-btn mh-hb-back-btn--wide">
              ← Back to Species
            </Link>
            <h1 className="mh-hb-editor__title">Add Species Trait</h1>
          </div>

          <button
            type="button"
            className="mh-hb-primary-btn mh-hb-primary-btn--compact"
            disabled={!canSave}
            onClick={handleSave}
          >
            Save Trait →
          </button>
        </header>

        <div className="mh-hb-editor__grid mh-hb-editor__grid--trait">
          <section className="mh-hb-card" aria-label="Trait Basics">
            <p className="mh-hb-card__eyebrow">TRAIT BASICS</p>

            <div className="mh-hb-form">
              <label className="mh-field" htmlFor="trait-name">
                <span className="mh-field__label">
                  Name
                  <span className="mh-required-star" aria-hidden="true">
                    *
                  </span>
                </span>
                <input
                  id="trait-name"
                  type="text"
                  className="mh-input"
                  value={name}
                  onChange={(event) => onUpdateTraitDraft({ name: event.target.value })}
                  placeholder="Twilight Heritage"
                  maxLength={80}
                />
              </label>

              <label className="mh-field" htmlFor="trait-description">
                <span className="mh-field__label">Description</span>
                <textarea
                  id="trait-description"
                  className="mh-input mh-textarea mh-hb-trait-textarea"
                  rows={16}
                  value={description}
                  onChange={(event) => onUpdateTraitDraft({ description: event.target.value })}
                  placeholder="Describe what this species trait grants at the table (no digital dice required)..."
                  maxLength={2000}
                />
              </label>
            </div>
          </section>

          <section
            className="mh-hb-card mh-hb-card--fill"
            aria-label="Trait Mechanics and Attachments"
          >
            <div className="mh-hb-card__inner">
              <div className="mh-panel__header">
                <p className="mh-hb-card__eyebrow">TRAIT MECHANICS &amp; ATTACHMENTS</p>
                <p className="mh-hb-card__subtitle">
                  Attach modular D&amp;D 5e (2024) rules blocks to this species trait.
                </p>
              </div>

              <SmartScrollBody>
                <div className="mh-hb-attach-list">
                  {ATTACHMENT_ROWS.map((row) => {
                    const items = traitDraft?.attachments[row.category] ?? [];
                    const isOpen = Boolean(expandedCategories[row.category]);

                    return (
                      <div key={row.category} className="mh-hb-attach-row">
                        <div className="mh-hb-attach-row__header">
                          <div className="mh-hb-attach-row__info">
                            <span className="mh-hb-attach-row__title">{row.title}</span>
                            <span className="mh-hb-attach-row__sub">{row.subtitle}</span>
                          </div>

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
                              className="mh-hb-add-chip"
                              onClick={() => onOpenAttachmentModal(row.category)}
                            >
                              + Add
                            </button>

                            <button
                              type="button"
                              className="mh-hb-chevron-btn"
                              aria-expanded={isOpen}
                              aria-label={`Toggle ${row.title}`}
                              onClick={() => toggleCategory(row.category)}
                            >
                              {isOpen ? '▴' : '▾'}
                            </button>
                          </div>
                        </div>

                        {isOpen && items.length > 0 ? (
                          <ul className="mh-hb-attach-items">
                            {items.map((item) => (
                              <li key={item.id} className="mh-hb-attach-item">
                                <div>
                                  <span className="mh-hb-attach-item__label">
                                    {item.label}
                                    {item.levelRequired ? ` (L${item.levelRequired})` : ''}
                                    {item.actions && item.actions.length > 0
                                      ? ` (${item.actions.length} ${item.actions.length === 1 ? 'action' : 'actions'})`
                                      : ''}
                                  </span>
                                  {item.detail ? (
                                    <span className="mh-hb-attach-item__detail">
                                      {' '}
                                      — {item.detail}
                                    </span>
                                  ) : null}
                                </div>
                                <div className="mh-hb-attach-item__actions">
                                  <button
                                    type="button"
                                    className="mh-hb-link-btn"
                                    onClick={() => onOpenEditAttachmentModal(row.category, item.id)}
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    className="mh-hb-link-btn mh-hb-link-btn--muted"
                                    onClick={() => onRemoveAttachment(row.category, item.id)}
                                  >
                                    Remove
                                  </button>
                                </div>
                              </li>
                            ))}
                          </ul>
                        ) : null}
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
        onSaveNew={(label, detail, actions) =>
          onAddAttachment('options', label, detail, undefined, actions)
        }
        onSaveEdit={(id, label, detail, actions) =>
          onUpdateAttachment('options', id, label, detail, undefined, actions)
        }
      />

      <ModifierAttachmentModal
        isOpen={activeAttachmentModal === 'modifiers'}
        initialAttachment={activeAttachmentModal === 'modifiers' ? editingAttachment : null}
        onClose={onCloseAttachmentModal}
        onSaveNew={(label, detail, config) =>
          onAddAttachment('modifiers', label, detail, undefined, undefined, config)
        }
        onSaveEdit={(id, label, detail, config) =>
          onUpdateAttachment('modifiers', id, label, detail, undefined, undefined, config)
        }
      />

      <SpellAttachmentModal
        isOpen={activeAttachmentModal === 'spells'}
        initialAttachment={activeAttachmentModal === 'spells' ? editingAttachment : null}
        onClose={onCloseAttachmentModal}
        onSaveNew={(label, detail, config) =>
          onAddAttachment('spells', label, detail, undefined, undefined, undefined, config)
        }
        onSaveEdit={(id, label, detail, config) =>
          onUpdateAttachment('spells', id, label, detail, undefined, undefined, undefined, config)
        }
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
        fallbackName={`Action ${(traitDraft?.attachments.actions.length ?? 0) + 1}`}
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
        }}
      />

      <CreatureAttachmentModal
        isOpen={activeAttachmentModal === 'creatures'}
        initialAttachment={activeAttachmentModal === 'creatures' ? editingAttachment : null}
        onClose={onCloseAttachmentModal}
        onSaveNew={(label, detail, config) =>
          onAddAttachment(
            'creatures',
            label,
            detail,
            undefined,
            undefined,
            undefined,
            undefined,
            config,
          )
        }
        onSaveEdit={(id, label, detail, config) =>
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
          )
        }
      />

      <TraitAttachmentModal
        category={activeAttachmentModal === 'prerequisites' ? 'prerequisites' : null}
        initialAttachment={activeAttachmentModal === 'prerequisites' ? editingAttachment : null}
        onClose={onCloseAttachmentModal}
        onSubmit={onAddAttachment}
        onUpdate={onUpdateAttachment}
      />
    </div>
  );
}
