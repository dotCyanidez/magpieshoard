import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BASE_ITEM_BY_CATEGORY,
  CHARGE_RESET_OPTIONS,
  DAMAGE_DICE_OPTIONS,
  ITEM_CATEGORY_OPTIONS,
  ITEM_RARITY_OPTIONS,
  type ItemAttachmentCategory,
  type ItemCreatorDraft,
  type ItemIdentityUpdate,
} from '../../../viewmodels/itemCreatorViewModel';
import type {
  ModifierConfigDraft,
  OptionActionDraft,
  SpellConfigDraft,
  TraitAttachment,
} from '../../../viewmodels/speciesCreatorViewModel';
import { HoardDropdown } from '../../components/HoardDropdown';
import { HomebrewStepBar } from '../../components/HomebrewStepBar';
import { SmartScrollBody } from '../../components/SmartScrollBody';
import {
  buildActionSummary,
  ConfigureActionModal,
  createEmptyOptionAction,
} from '../../modals/homebrew/ConfigureActionModal';
import { ModifierAttachmentModal } from '../../modals/homebrew/ModifierAttachmentModal';
import { SpellAttachmentModal } from '../../modals/homebrew/SpellAttachmentModal';

export interface ItemCreatorPageProps {
  draft: ItemCreatorDraft;
  activeAttachmentModal: ItemAttachmentCategory | null;
  editingAttachment: TraitAttachment | null;
  canContinueToOverview: boolean;
  onUpdateIdentity: (partial: ItemIdentityUpdate) => void;
  onOpenAttachmentModal: (category: ItemAttachmentCategory) => void;
  onOpenEditAttachmentModal: (category: ItemAttachmentCategory, attachmentId: string) => void;
  onCloseAttachmentModal: () => void;
  onAddAttachment: (
    category: ItemAttachmentCategory,
    label: string,
    detail: string,
    levelRequired?: number,
    actions?: OptionActionDraft[],
    modifierConfig?: ModifierConfigDraft,
    spellConfig?: SpellConfigDraft,
  ) => void;
  onUpdateAttachment: (
    category: ItemAttachmentCategory,
    attachmentId: string,
    label: string,
    detail: string,
    levelRequired?: number,
    actions?: OptionActionDraft[],
    modifierConfig?: ModifierConfigDraft,
    spellConfig?: SpellConfigDraft,
  ) => void;
  onRemoveAttachment: (category: ItemAttachmentCategory, attachmentId: string) => void;
}

const ITEM_ATTACHMENT_ROWS: ReadonlyArray<{
  category: ItemAttachmentCategory;
  title: string;
  emptyHint: string;
}> = [
  {
    category: 'modifiers',
    title: 'Modifiers',
    emptyHint: 'Attack/damage bonuses, AC, resistances, or senses',
  },
  {
    category: 'spells',
    title: 'Spells',
    emptyHint: 'Spells castable from this item using charges or daily uses',
  },
  {
    category: 'actions',
    title: 'Actions',
    emptyHint: 'Custom Action, Bonus Action, or Reaction activations',
  },
];

export function ItemCreatorPage({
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
}: ItemCreatorPageProps) {
  const navigate = useNavigate();
  const [expandedCategories, setExpandedCategories] = useState<
    Partial<Record<ItemAttachmentCategory, boolean>>
  >({});

  const baseItemOptions: readonly string[] =
    (draft.itemCategory ? BASE_ITEM_BY_CATEGORY[draft.itemCategory] : undefined) ??
    BASE_ITEM_BY_CATEGORY.Weapon ??
    [];

  const toggleCategory = (category: ItemAttachmentCategory) => {
    setExpandedCategories((prev) => ({ ...prev, [category]: !prev[category] }));
  };

  return (
    <div className="mh-hb-page">
      <HomebrewStepBar activeStep={1} stepOneLabel="I. Item Basics" />

      <main className="mh-hb-editor">
        <header className="mh-hb-editor__bar">
          <div className="mh-hb-editor__bar-left">
            <Link to="/homebrew/new" className="mh-hb-back-btn">
              ← Back
            </Link>
            <h1 className="mh-hb-editor__title">Create Homebrew Item</h1>
          </div>

          <button
            type="button"
            className="mh-hb-primary-btn"
            disabled={!canContinueToOverview}
            onClick={() => navigate('/homebrew/new/item/overview')}
          >
            Continue to Overview →
          </button>
        </header>

        <div className="mh-hb-editor__grid">
          <section className="mh-hb-card" aria-label="Item Identity and Base Stats">
            <p className="mh-hb-card__eyebrow">ITEM IDENTITY &amp; BASE STATS</p>
            <p className="mh-hb-card__subtitle">
              Link a Base Item to inherit stats, or choose custom damage dice below.
            </p>

            <div className="mh-hb-field">
              <label htmlFor="item-name" className="mh-hb-field__label">
                Item Name
                <span className="mh-required-star" aria-hidden="true">
                  *
                </span>
              </label>
              <input
                id="item-name"
                type="text"
                className="mh-input"
                value={draft.name}
                onChange={(event) => onUpdateIdentity({ name: event.target.value })}
                placeholder="e.g. Sunforged Longsword"
              />
            </div>

            <div className="mh-hb-form__row mh-hb-field--row-gap">
              <div className="mh-hb-field mh-hb-field--nested">
                <label
                  id="item-category-label"
                  htmlFor="item-category"
                  className="mh-hb-field__label"
                >
                  Item Category
                  <span className="mh-required-star" aria-hidden="true">
                    *
                  </span>
                </label>
                <HoardDropdown
                  id="item-category"
                  labelId="item-category-label"
                  value={draft.itemCategory}
                  options={ITEM_CATEGORY_OPTIONS}
                  placeholder="Choose option"
                  onChange={(value) => onUpdateIdentity({ itemCategory: value })}
                />
              </div>

              <div className="mh-hb-field mh-hb-field--nested">
                <label id="item-base-label" htmlFor="item-base" className="mh-hb-field__label">
                  Base Item (SRD 5.2)
                </label>
                <HoardDropdown
                  id="item-base"
                  labelId="item-base-label"
                  value={draft.baseItem}
                  options={baseItemOptions}
                  placeholder="Choose option"
                  onChange={(value) => onUpdateIdentity({ baseItem: value })}
                />
              </div>
            </div>

            <div className="mh-hb-form__row mh-hb-field--row-gap">
              <div className="mh-hb-field mh-hb-field--nested">
                <span id="item-damage-source-label" className="mh-hb-field__label">
                  Damage Dice Source
                </span>
                <div
                  className="mh-hb-toggle-group"
                  role="group"
                  aria-labelledby="item-damage-source-label"
                >
                  <button
                    type="button"
                    className={
                      draft.damageDiceSource === 'base'
                        ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                        : 'mh-hb-toggle-btn'
                    }
                    aria-pressed={draft.damageDiceSource === 'base'}
                    onClick={() => onUpdateIdentity({ damageDiceSource: 'base' })}
                  >
                    Base Weapon
                  </button>
                  <button
                    type="button"
                    className={
                      draft.damageDiceSource !== 'base'
                        ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                        : 'mh-hb-toggle-btn'
                    }
                    aria-pressed={draft.damageDiceSource !== 'base'}
                    onClick={() => onUpdateIdentity({ damageDiceSource: 'custom' })}
                  >
                    Custom Dice
                  </button>
                </div>
              </div>

              <div className="mh-hb-field mh-hb-field--nested">
                <label
                  id="item-damage-override-label"
                  htmlFor="item-damage-override"
                  className="mh-hb-field__label"
                >
                  Damage Dice (Override)
                </label>
                <HoardDropdown
                  id="item-damage-override"
                  labelId="item-damage-override-label"
                  value={draft.damageDiceOverride}
                  options={DAMAGE_DICE_OPTIONS}
                  placeholder="Choose option"
                  onChange={(value) => onUpdateIdentity({ damageDiceOverride: value })}
                />
              </div>
            </div>

            <div className="mh-hb-row-3">
              <div className="mh-hb-field">
                <label id="item-rarity-label" htmlFor="item-rarity" className="mh-hb-field__label">
                  Rarity
                  <span className="mh-required-star" aria-hidden="true">
                    *
                  </span>
                </label>
                <HoardDropdown
                  id="item-rarity"
                  labelId="item-rarity-label"
                  value={draft.rarity}
                  options={ITEM_RARITY_OPTIONS}
                  placeholder="Choose option"
                  onChange={(value) => onUpdateIdentity({ rarity: value })}
                />
              </div>

              <div className="mh-hb-field">
                <label htmlFor="item-cost" className="mh-hb-field__label">
                  Cost (GP)
                </label>
                <input
                  id="item-cost"
                  type="text"
                  inputMode="numeric"
                  className="mh-input"
                  value={draft.costGp}
                  onChange={(event) =>
                    onUpdateIdentity({ costGp: event.target.value.replace(/[^0-9]/g, '') })
                  }
                  placeholder="2500"
                />
              </div>

              <div className="mh-hb-field">
                <label htmlFor="item-weight" className="mh-hb-field__label">
                  Weight (lb)
                </label>
                <input
                  id="item-weight"
                  type="text"
                  inputMode="decimal"
                  className="mh-input"
                  value={draft.weightLb}
                  onChange={(event) =>
                    onUpdateIdentity({ weightLb: event.target.value.replace(/[^0-9.]/g, '') })
                  }
                  placeholder="3"
                />
              </div>
            </div>

            <div className="mh-hb-form__row mh-hb-field--row-gap">
              <div className="mh-hb-field mh-hb-field--nested">
                <span id="item-attunement-label" className="mh-hb-field__label">
                  Requires Attunement?
                </span>
                <div
                  className="mh-hb-toggle-group"
                  role="group"
                  aria-labelledby="item-attunement-label"
                >
                  <button
                    type="button"
                    className={
                      draft.requiresAttunement
                        ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                        : 'mh-hb-toggle-btn'
                    }
                    aria-pressed={draft.requiresAttunement}
                    onClick={() => onUpdateIdentity({ requiresAttunement: true })}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    className={
                      !draft.requiresAttunement
                        ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                        : 'mh-hb-toggle-btn'
                    }
                    aria-pressed={!draft.requiresAttunement}
                    onClick={() => onUpdateIdentity({ requiresAttunement: false })}
                  >
                    No
                  </button>
                </div>
              </div>

              <div className="mh-hb-field mh-hb-field--nested">
                <span id="item-cursed-label" className="mh-hb-field__label">
                  Cursed Item?
                </span>
                <div
                  className="mh-hb-toggle-group"
                  role="group"
                  aria-labelledby="item-cursed-label"
                >
                  <button
                    type="button"
                    className={
                      draft.isCursed
                        ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                        : 'mh-hb-toggle-btn'
                    }
                    aria-pressed={draft.isCursed}
                    onClick={() => onUpdateIdentity({ isCursed: true })}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    className={
                      !draft.isCursed
                        ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                        : 'mh-hb-toggle-btn'
                    }
                    aria-pressed={!draft.isCursed}
                    onClick={() => onUpdateIdentity({ isCursed: false })}
                  >
                    No
                  </button>
                </div>
              </div>
            </div>

            <div className="mh-hb-field">
              <label htmlFor="item-attunement-prereq" className="mh-hb-field__label">
                Attunement Prerequisite
              </label>
              <input
                id="item-attunement-prereq"
                type="text"
                className="mh-input"
                value={draft.attunementPrerequisite}
                onChange={(event) =>
                  onUpdateIdentity({ attunementPrerequisite: event.target.value })
                }
                placeholder="Requires attunement by a Paladin or Cleric"
              />
            </div>

            <div className="mh-hb-field">
              <label htmlFor="item-description" className="mh-hb-field__label">
                Description &amp; Tabletop Lore
                <span className="mh-required-star" aria-hidden="true">
                  *
                </span>
              </label>
              <textarea
                id="item-description"
                className="mh-input mh-hb-textarea"
                rows={4}
                value={draft.description}
                onChange={(event) => onUpdateIdentity({ description: event.target.value })}
                placeholder="Forged in gilded dawnfire. Grants +1 to attack and damage rolls (physical dice) and sheds bright light..."
              />
            </div>
          </section>

          <section
            className="mh-hb-card mh-hb-card--fill"
            aria-label="Charges, Modifiers and Activations"
          >
            <div className="mh-hb-card__inner">
              <div className="mh-panel__header">
                <p className="mh-hb-card__eyebrow">CHARGES, MODIFIERS &amp; ACTIVATIONS</p>
                <p className="mh-hb-card__subtitle">
                  Configure charge recovery and attach automated sheet mechanics.
                </p>

                <div className="mh-bg-equip-box">
                  <p className="mh-bg-equip-box__eyebrow">LIMITED USE / CHARGES</p>
                  <div className="mh-item-charges-grid">
                    <div className="mh-hb-field mh-hb-field--nested">
                      <label htmlFor="item-max-charges" className="mh-hb-field__label">
                        Max Charges
                      </label>
                      <input
                        id="item-max-charges"
                        type="text"
                        inputMode="numeric"
                        className="mh-input"
                        value={draft.maxCharges}
                        onChange={(event) =>
                          onUpdateIdentity({
                            maxCharges: event.target.value.replace(/[^0-9]/g, ''),
                          })
                        }
                        placeholder="5"
                      />
                    </div>

                    <div className="mh-hb-field mh-hb-field--nested">
                      <label
                        id="item-reset-type-label"
                        htmlFor="item-reset-type"
                        className="mh-hb-field__label"
                      >
                        Reset Type
                      </label>
                      <HoardDropdown
                        id="item-reset-type"
                        labelId="item-reset-type-label"
                        value={draft.resetType}
                        options={CHARGE_RESET_OPTIONS}
                        placeholder="Choose option"
                        onChange={(value) => onUpdateIdentity({ resetType: value })}
                      />
                    </div>

                    <div className="mh-hb-field mh-hb-field--nested">
                      <label htmlFor="item-recovery-formula" className="mh-hb-field__label">
                        Recovery Formula (Physical Dice)
                      </label>
                      <input
                        id="item-recovery-formula"
                        type="text"
                        className="mh-input"
                        value={draft.recoveryFormula}
                        onChange={(event) =>
                          onUpdateIdentity({ recoveryFormula: event.target.value })
                        }
                        placeholder="1d4 + 1"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <SmartScrollBody>
                <div className="mh-hb-attach-list">
                  {ITEM_ATTACHMENT_ROWS.map((row) => {
                    const items = draft.attachments[row.category];
                    const isExpanded = Boolean(expandedCategories[row.category]);
                    const summaryLine =
                      items.length > 0
                        ? items.map((item) => item.label).join('  ·  ')
                        : row.emptyHint;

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
                            <span className="mh-hb-attach-row__sub">{summaryLine}</span>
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
          setExpandedCategories((prev) => ({ ...prev, actions: true }));
        }}
      />
    </div>
  );
}
