import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { FeatDraft } from '../../../viewmodels/featCreatorViewModel';
import type {
  CreatureConfigDraft,
  ModifierConfigDraft,
  OptionActionDraft,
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

export interface FeatCreatorPageProps {
  draft: FeatDraft;
  activeAttachmentModal: TraitAttachmentCategory | null;
  editingAttachment: TraitAttachment | null;
  canContinueToOverview: boolean;
  onUpdateIdentity: (partial: Partial<Pick<FeatDraft, 'name' | 'description'>>) => void;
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
}

const FEAT_ATTACHMENT_ROWS: ReadonlyArray<{
  category: TraitAttachmentCategory;
  title: string;
  emptyHint: string;
}> = [
  {
    category: 'prerequisites',
    title: 'Prerequisites',
    emptyHint: 'Level, ability score, or feature requirements for picking this feat',
  },
  {
    category: 'options',
    title: 'Options',
    emptyHint: 'Selectable sub-choices and bundled actions for the player',
  },
  {
    category: 'modifiers',
    title: 'Modifiers',
    emptyHint: 'Static bonuses, proficiencies, resistances, or die adjustments',
  },
  {
    category: 'spells',
    title: 'Spells',
    emptyHint: 'Grant cantrips or leveled spells with usage and reset rules',
  },
  {
    category: 'actions',
    title: 'Actions',
    emptyHint: 'Custom combat Actions or Bonus Actions with optional level overrides',
  },
  {
    category: 'creatures',
    title: 'Creatures',
    emptyHint: 'Attach summoned companions, familiars, or creature rules',
  },
];

export function FeatCreatorPage({
  draft,
  activeAttachmentModal,
  editingAttachment,
  canContinueToOverview,
  onUpdateIdentity,
  onOpenAttachmentModal,
  onOpenEditAttachmentModal,
  onCloseAttachmentModal,
  onAddAttachment,
  onUpdateAttachment,
  onRemoveAttachment,
}: FeatCreatorPageProps) {
  const navigate = useNavigate();
  const [expandedCategories, setExpandedCategories] = useState<
    Partial<Record<TraitAttachmentCategory, boolean>>
  >({});

  const toggleCategory = (category: TraitAttachmentCategory) => {
    setExpandedCategories((prev) => ({ ...prev, [category]: !prev[category] }));
  };

  return (
    <div className="mh-hb-page">
      <HomebrewStepBar activeStep={1} stepOneLabel="1. Feat Creator" stepTwoLabel="2. Overview" />

      <main className="mh-hb-editor">
        <header className="mh-hb-editor__bar">
          <div className="mh-hb-editor__bar-left">
            <Link to="/homebrew/new" className="mh-hb-back-btn">
              ← Back
            </Link>
            <h1 className="mh-hb-editor__title">Create Homebrew Feat</h1>
          </div>

          <button
            type="button"
            className="mh-hb-primary-btn"
            disabled={!canContinueToOverview}
            onClick={() => navigate('/homebrew/new/feat/overview')}
          >
            Continue to Overview →
          </button>
        </header>

        <div className="mh-hb-editor__grid">
          <section className="mh-hb-card" aria-labelledby="feat-basics-heading">
            <h2 id="feat-basics-heading" className="mh-hb-card__eyebrow">
              FEAT BASICS
            </h2>

            <div className="mh-hb-field">
              <label htmlFor="feat-name" className="mh-hb-field__label">
                Name
                <span className="mh-required-star" aria-hidden="true">
                  *
                </span>
              </label>
              <input
                id="feat-name"
                type="text"
                className="mh-input"
                placeholder="e.g. Magpie’s Keen Eye"
                value={draft.name}
                onChange={(e) => onUpdateIdentity({ name: e.target.value })}
              />
            </div>

            <div className="mh-hb-field">
              <label htmlFor="feat-description" className="mh-hb-field__label">
                Description
                <span className="mh-required-star" aria-hidden="true">
                  *
                </span>
              </label>
              <textarea
                id="feat-description"
                className="mh-input mh-textarea"
                rows={14}
                placeholder="You have trained your senses to spot hidden glints of treasure and subtle weaknesses in combat. Describe how this feat works at the table..."
                value={draft.description}
                onChange={(e) => onUpdateIdentity({ description: e.target.value })}
              />
            </div>
          </section>

          <section className="mh-hb-card mh-hb-card--fill" aria-labelledby="feat-mechanics-heading">
            <div className="mh-hb-card__inner">
              <div className="mh-panel__header">
                <h2 id="feat-mechanics-heading" className="mh-hb-card__eyebrow">
                  MECHANICS &amp; ATTACHMENTS
                </h2>
                <p className="mh-hb-card__subtitle">
                  Add modular D&amp;D 5e (2024) rules blocks — no digital dice required.
                </p>
              </div>

              <SmartScrollBody>
                <div className="mh-hb-attach-list">
                  {FEAT_ATTACHMENT_ROWS.map((row) => {
                    const items = draft.attachments[row.category];
                    const isOpen = Boolean(expandedCategories[row.category]);

                    return (
                      <div key={row.category} className="mh-hb-attach-row">
                        <div className="mh-hb-attach-row__top">
                          <div>
                            <h3 className="mh-hb-attach-row__title">{row.title}</h3>
                            <p className="mh-hb-attach-row__desc">{row.emptyHint}</p>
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
        fallbackName={`Action ${draft.attachments.actions.length + 1}`}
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
