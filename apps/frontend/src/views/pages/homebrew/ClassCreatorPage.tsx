import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  SRD_CLASS_PRESET_NAMES,
  type ClassCreatorDraft,
  type ClassFeatureDraft,
  type ClassIdentityUpdate,
  type ClassLevelScalingDraft,
} from '../../../viewmodels/classCreatorViewModel';
import { HoardDropdown } from '../../components/HoardDropdown';
import { HomebrewStepBar } from '../../components/HomebrewStepBar';
import { SmartScrollBody } from '../../components/SmartScrollBody';
import { LevelScalingModal } from '../../modals/homebrew/LevelScalingModal';

export interface ClassCreatorPageProps {
  draft: ClassCreatorDraft;
  canContinueToOverview: boolean;
  isLevelScalingModalOpen: boolean;
  onUpdateIdentity: (partial: ClassIdentityUpdate) => void;
  onStartNewFeature: () => void;
  onStartEditFeature: (featureId: string) => void;
  onRemoveFeature: (featureId: string) => void;
  onOpenLevelScalingModal: () => void;
  onCloseLevelScalingModal: () => void;
  onSaveLevelScaling: (scaling: ClassLevelScalingDraft) => void;
  onSetUsePresetTemplate: (usePreset: boolean) => void;
  onApplyPresetTemplate: (templateName: string) => void;
}

const HIT_DIE_OPTIONS = ['d6', 'd8', 'd10', 'd12'];

const SUBCLASS_LEVEL_OPTIONS = [
  { value: '1', label: 'Level 1' },
  { value: '2', label: 'Level 2' },
  { value: '3', label: 'Level 3' },
];

const SPELLCASTING_OPTIONS = ['None', 'Full Caster', 'Half Caster', 'Third Caster', 'Pact Magic'];

const KEY_STATS_OPTIONS = [
  'Strength',
  'Dexterity',
  'Constitution',
  'Intelligence',
  'Wisdom',
  'Charisma',
];

const ARMOUR_OPTIONS = ['None', 'Light Armour', 'Medium Armour', 'Heavy Armour', 'Shields'];

const WEAPON_OPTIONS = [
  'None',
  'Simple Weapons',
  'Martial Weapons',
  'Simple Melee',
  'Simple Ranged',
  'Martial Melee',
  'Martial Ranged',
  'Firearms',
];

const STARTING_EQUIPMENT_OPTIONS = [
  "Package A (Scholar's Gear) or 100 GP",
  "Package A (Explorer's Gear) or 125 GP",
  'Package A (Martial Kit) or 150 GP',
  "Package A (Dungeoneer's Pack) or 100 GP",
  "Package A (Burglar's Pack) or 110 GP",
];

function summarizeFeatureAttachments(feature: ClassFeatureDraft): string {
  const parts: string[] = [];
  if (feature.attachments.actions.length > 0) {
    parts.push(
      feature.attachments.actions.length === 1
        ? '1 Action'
        : `${feature.attachments.actions.length} Actions`,
    );
  }
  if (feature.attachments.spells.length > 0) {
    parts.push(
      feature.attachments.spells.length === 1
        ? '1 Spell'
        : `${feature.attachments.spells.length} Spells`,
    );
  }
  if (feature.attachments.options.length > 0) {
    parts.push(
      feature.attachments.options.length === 1
        ? '1 Option'
        : `${feature.attachments.options.length} Options`,
    );
  }
  if (feature.attachments.modifiers.length > 0) {
    parts.push(
      feature.attachments.modifiers.length === 1
        ? '1 Modifier'
        : `${feature.attachments.modifiers.length} Modifiers`,
    );
  }
  if (feature.attachments.creatures.length > 0) {
    parts.push(
      feature.attachments.creatures.length === 1
        ? '1 Creature'
        : `${feature.attachments.creatures.length} Creatures`,
    );
  }
  if (feature.attachments.prerequisites.length > 0 && parts.length === 0) {
    parts.push('Prerequisite');
  }
  return parts.length > 0 ? parts.slice(0, 2).join(' + ') : 'Feature';
}

export function ClassCreatorPage({
  draft,
  canContinueToOverview,
  isLevelScalingModalOpen,
  onUpdateIdentity,
  onStartNewFeature,
  onStartEditFeature,
  onRemoveFeature,
  onOpenLevelScalingModal,
  onCloseLevelScalingModal,
  onSaveLevelScaling,
  onSetUsePresetTemplate,
  onApplyPresetTemplate,
}: ClassCreatorPageProps) {
  const navigate = useNavigate();
  const [expandedFeatureId, setExpandedFeatureId] = useState<string | null>(null);
  const [keyStatsError, setKeyStatsError] = useState(false);

  const selectedKeyStats = draft.keyStats
    ? draft.keyStats
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    : [];

  const handleAddKeyStat = (value: string) => {
    if (!value || selectedKeyStats.includes(value)) {
      return;
    }
    if (selectedKeyStats.length >= 3) {
      setKeyStatsError(true);
      return;
    }
    setKeyStatsError(false);
    onUpdateIdentity({ keyStats: [...selectedKeyStats, value].join(', ') });
  };

  const handleRemoveKeyStat = (value: string) => {
    setKeyStatsError(false);
    onUpdateIdentity({
      keyStats: selectedKeyStats.filter((item) => item !== value).join(', '),
    });
  };

  const availableKeyStatOptions = KEY_STATS_OPTIONS.filter(
    (opt) => !selectedKeyStats.includes(opt),
  );

  const handleAddFeature = () => {
    onStartNewFeature();
    navigate('/homebrew/new/class/features/new');
  };

  const handleEditFeature = (featureId: string) => {
    onStartEditFeature(featureId);
    navigate(`/homebrew/new/class/features/${featureId}`);
  };

  const handleAddArmour = (value: string) => {
    if (!value || draft.armour.includes(value)) {
      return;
    }
    onUpdateIdentity({ armour: [...draft.armour, value] });
  };

  const handleRemoveArmour = (value: string) => {
    onUpdateIdentity({ armour: draft.armour.filter((item) => item !== value) });
  };

  const handleAddWeapon = (value: string) => {
    if (!value || draft.weapons.includes(value)) {
      return;
    }
    onUpdateIdentity({ weapons: [...draft.weapons, value] });
  };

  const handleRemoveWeapon = (value: string) => {
    onUpdateIdentity({ weapons: draft.weapons.filter((item) => item !== value) });
  };

  const availableArmourOptions = ARMOUR_OPTIONS.filter((opt) => !draft.armour.includes(opt));
  const availableWeaponOptions = WEAPON_OPTIONS.filter((opt) => !draft.weapons.includes(opt));

  const subclassUnlock = draft.subclassLevel ?? 3;

  return (
    <div className="mh-hb-page">
      <HomebrewStepBar activeStep={1} stepOneLabel="I. Class Chassis" />

      <main className="mh-hb-editor">
        <header className="mh-hb-editor__bar">
          <div className="mh-hb-editor__bar-left">
            <Link to="/homebrew/new" className="mh-hb-back-btn">
              ← Back
            </Link>
            <h1 className="mh-hb-editor__title">Create Homebrew Class</h1>
          </div>

          <button
            type="button"
            className="mh-hb-primary-btn"
            disabled={!canContinueToOverview}
            onClick={() => navigate('/homebrew/new/class/overview')}
          >
            Continue to Overview →
          </button>
        </header>

        <div className="mh-hb-editor__grid">
          <section className="mh-hb-card mh-hb-card--locked" aria-label="Core Class Chassis">
            <div className="mh-panel__header">
              <p className="mh-hb-card__eyebrow">CORE CLASS CHASSIS (L1–20)</p>
              <p className="mh-hb-card__subtitle">
                Full custom class builder — Hit Die, Key Stats, Saves &amp; Spellcasting.
              </p>
            </div>

            <SmartScrollBody>
              <div className="mh-hb-field">
                <label htmlFor="class-name" className="mh-hb-field__label">
                  Class Name
                  <span className="mh-required-star" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  id="class-name"
                  type="text"
                  className="mh-input"
                  value={draft.name}
                  onChange={(event) => onUpdateIdentity({ name: event.target.value })}
                  placeholder="e.g. Chronomancer"
                />
              </div>

              <div className="mh-hb-row-3">
                <div className="mh-hb-field">
                  <label
                    id="class-hit-die-label"
                    htmlFor="class-hit-die"
                    className="mh-hb-field__label"
                  >
                    Hit Die
                  </label>
                  <HoardDropdown
                    id="class-hit-die"
                    labelId="class-hit-die-label"
                    value={draft.hitDie}
                    options={HIT_DIE_OPTIONS}
                    placeholder="Choose option"
                    onChange={(value) => onUpdateIdentity({ hitDie: value })}
                  />
                </div>

                <div className="mh-hb-field">
                  <label
                    id="class-subclass-level-label"
                    htmlFor="class-subclass-level"
                    className="mh-hb-field__label"
                  >
                    Subclass Level
                  </label>
                  <HoardDropdown
                    id="class-subclass-level"
                    labelId="class-subclass-level-label"
                    value={draft.subclassLevel !== null ? String(draft.subclassLevel) : ''}
                    options={SUBCLASS_LEVEL_OPTIONS}
                    placeholder="Choose option"
                    onChange={(value) =>
                      onUpdateIdentity({ subclassLevel: value ? Number(value) : null })
                    }
                  />
                </div>

                <div className="mh-hb-field">
                  <label
                    id="class-spellcasting-label"
                    htmlFor="class-spellcasting"
                    className="mh-hb-field__label"
                  >
                    Spellcasting
                  </label>
                  <HoardDropdown
                    id="class-spellcasting"
                    labelId="class-spellcasting-label"
                    value={draft.spellcasting}
                    options={SPELLCASTING_OPTIONS}
                    placeholder="Choose option"
                    onChange={(value) => onUpdateIdentity({ spellcasting: value })}
                  />
                </div>
              </div>

              <div className="mh-hb-field">
                <label
                  id="class-key-stats-label"
                  htmlFor="class-key-stats"
                  className="mh-hb-field__label"
                >
                  Typical Key Stats (for ★ Badges)
                </label>
                {keyStatsError ? (
                  <p className="mh-field-error" role="alert">
                    You can only pick 3, please remove one before you add another
                  </p>
                ) : null}
                <HoardDropdown
                  id="class-key-stats"
                  labelId="class-key-stats-label"
                  value=""
                  options={availableKeyStatOptions}
                  placeholder="Choose option"
                  hasError={keyStatsError}
                  onChange={handleAddKeyStat}
                />
                {selectedKeyStats.length > 0 ? (
                  <div className="mh-hb-spell-chips" aria-label="Selected key stats">
                    {selectedKeyStats.map((stat) => (
                      <button
                        key={stat}
                        type="button"
                        className="mh-hb-spell-chip"
                        onClick={() => handleRemoveKeyStat(stat)}
                        aria-label={`Remove ${stat}`}
                      >
                        <span>{stat}</span>
                        <span aria-hidden="true">×</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="mh-hb-field">
                <div className="mh-hb-form__row">
                  <div className="mh-hb-field mh-hb-field--nested">
                    <label
                      id="class-armour-label"
                      htmlFor="class-armour"
                      className="mh-hb-field__label"
                    >
                      Armour Proficiency
                      <span className="mh-required-star" aria-hidden="true">
                        *
                      </span>
                    </label>
                    <HoardDropdown
                      id="class-armour"
                      labelId="class-armour-label"
                      value=""
                      options={availableArmourOptions}
                      placeholder="Choose option"
                      onChange={handleAddArmour}
                    />
                    {draft.armour.length > 0 ? (
                      <div className="mh-hb-spell-chips" aria-label="Selected armour">
                        {draft.armour.map((item) => (
                          <button
                            key={item}
                            type="button"
                            className="mh-hb-spell-chip"
                            onClick={() => handleRemoveArmour(item)}
                            aria-label={`Remove ${item}`}
                          >
                            <span>{item}</span>
                            <span aria-hidden="true">×</span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="mh-hb-field mh-hb-field--nested">
                    <label
                      id="class-weapons-label"
                      htmlFor="class-weapons"
                      className="mh-hb-field__label"
                    >
                      Weapon Proficiency
                      <span className="mh-required-star" aria-hidden="true">
                        *
                      </span>
                    </label>
                    <HoardDropdown
                      id="class-weapons"
                      labelId="class-weapons-label"
                      value=""
                      options={availableWeaponOptions}
                      placeholder="Choose option"
                      onChange={handleAddWeapon}
                    />
                    {draft.weapons.length > 0 ? (
                      <div className="mh-hb-spell-chips" aria-label="Selected weapons">
                        {draft.weapons.map((item) => (
                          <button
                            key={item}
                            type="button"
                            className="mh-hb-spell-chip"
                            onClick={() => handleRemoveWeapon(item)}
                            aria-label={`Remove ${item}`}
                          >
                            <span>{item}</span>
                            <span aria-hidden="true">×</span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="mh-hb-field">
                <label
                  id="class-starting-equipment-label"
                  htmlFor="class-starting-equipment"
                  className="mh-hb-field__label"
                >
                  Starting Equipment Packages
                </label>
                <HoardDropdown
                  id="class-starting-equipment"
                  labelId="class-starting-equipment-label"
                  value={draft.startingEquipment}
                  options={STARTING_EQUIPMENT_OPTIONS}
                  placeholder="Choose option"
                  onChange={(value) => onUpdateIdentity({ startingEquipment: value })}
                />
              </div>

              <div className="mh-hb-field">
                <label htmlFor="class-lore" className="mh-hb-field__label">
                  Class Lore &amp; Role
                  <span className="mh-required-star" aria-hidden="true">
                    *
                  </span>
                </label>
                <textarea
                  id="class-lore"
                  className="mh-input mh-hb-textarea"
                  rows={4}
                  value={draft.lore}
                  onChange={(event) => onUpdateIdentity({ lore: event.target.value })}
                  placeholder="Masters of temporal threads who bend initiative and fate at the table..."
                />
              </div>
            </SmartScrollBody>
          </section>

          <section
            className="mh-hb-card mh-hb-card--fill"
            aria-label="Level 1–20 Progression Table"
          >
            <div className="mh-hb-card__inner">
              <div className="mh-panel__header">
                <div className="mh-hb-card__head">
                  <div>
                    <p className="mh-hb-card__eyebrow">LEVEL 1–20 PROGRESSION TABLE</p>
                    <p className="mh-hb-card__subtitle">
                      Map class features, subclass gaps, and level scaling across levels 1–20.
                    </p>
                  </div>
                  <div className="mh-class-prog__head-actions">
                    <button
                      type="button"
                      className="mh-hb-back-btn"
                      onClick={onOpenLevelScalingModal}
                    >
                      Level Scaling
                    </button>
                    <button type="button" className="mh-hb-add-btn" onClick={handleAddFeature}>
                      + Add Class Feature
                    </button>
                  </div>
                </div>

                <div className="mh-class-preset">
                  <p id="class-preset-template-label" className="mh-hb-field__label">
                    Do you want to use a preset table as template?
                  </p>
                  <div className="mh-class-preset__row">
                    <div
                      className="mh-class-preset__toggles"
                      role="group"
                      aria-labelledby="class-preset-template-label"
                    >
                      <button
                        type="button"
                        className={
                          !draft.usePresetTemplate
                            ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active mh-class-preset__btn'
                            : 'mh-hb-toggle-btn mh-class-preset__btn'
                        }
                        aria-pressed={!draft.usePresetTemplate}
                        onClick={() => onSetUsePresetTemplate(false)}
                      >
                        No
                      </button>
                      <button
                        type="button"
                        className={
                          draft.usePresetTemplate
                            ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active mh-class-preset__btn'
                            : 'mh-hb-toggle-btn mh-class-preset__btn'
                        }
                        aria-pressed={draft.usePresetTemplate}
                        onClick={() => onSetUsePresetTemplate(true)}
                      >
                        Yes
                      </button>
                    </div>

                    {draft.usePresetTemplate ? (
                      <div className="mh-class-preset__dropdown">
                        <HoardDropdown
                          id="class-preset-template"
                          labelId="class-preset-template-label"
                          value={draft.presetTemplateName}
                          options={SRD_CLASS_PRESET_NAMES}
                          placeholder="Choose your template"
                          onChange={onApplyPresetTemplate}
                        />
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              <SmartScrollBody>
                <div className="mh-class-prog__list">
                  {[
                    ...draft.features.map((feature, index) => ({
                      kind: 'feature' as const,
                      level: feature.level,
                      order: index,
                      feature,
                    })),
                    {
                      kind: 'subclass' as const,
                      level: subclassUnlock,
                      order: 1000,
                    },
                    {
                      kind: 'asi' as const,
                      level: 4,
                      order: 1001,
                    },
                  ]
                    .sort((a, b) => a.level - b.level || a.order - b.order)
                    .map((entry) => {
                      if (entry.kind === 'subclass') {
                        return (
                          <div
                            key="milestone-subclass"
                            className="mh-class-prog__item mh-class-prog__item--milestone"
                          >
                            <div className="mh-class-prog__row mh-class-prog__row--static">
                              <span className="mh-class-prog__lv-badge">Lv {subclassUnlock}</span>
                              <span className="mh-class-prog__info">
                                <span className="mh-class-prog__name">
                                  Subclass Feature Slot (Archetype)
                                </span>
                                <span className="mh-class-prog__desc">
                                  Unlocks chosen Subclass at Level {subclassUnlock}
                                </span>
                              </span>
                              <span className="mh-class-prog__tag">Subclass Gap</span>
                            </div>
                          </div>
                        );
                      }

                      if (entry.kind === 'asi') {
                        return (
                          <div
                            key="milestone-asi"
                            className="mh-class-prog__item mh-class-prog__item--milestone"
                          >
                            <div className="mh-class-prog__row mh-class-prog__row--static">
                              <span className="mh-class-prog__lv-badge">Lv 4</span>
                              <span className="mh-class-prog__info">
                                <span className="mh-class-prog__name">
                                  Ability Score Improvement (ASI / Feat)
                                </span>
                                <span className="mh-class-prog__desc">
                                  Standard 2024 Feat or +2 Ability Points (Lv 4, 8, 12, 16)
                                </span>
                              </span>
                              <span className="mh-class-prog__tag">Standard</span>
                            </div>
                          </div>
                        );
                      }

                      const { feature } = entry;
                      const isExpanded = expandedFeatureId === feature.id;
                      const badge = summarizeFeatureAttachments(feature);

                      return (
                        <div key={feature.id} className="mh-class-prog__item">
                          <button
                            type="button"
                            className="mh-class-prog__row"
                            aria-expanded={isExpanded}
                            onClick={() => setExpandedFeatureId(isExpanded ? null : feature.id)}
                          >
                            <span className="mh-class-prog__lv-badge">Lv {feature.level}</span>
                            <span className="mh-class-prog__info">
                              <span className="mh-class-prog__name">{feature.name}</span>
                              <span className="mh-class-prog__desc">
                                {feature.description || 'Custom class feature'}
                              </span>
                            </span>
                            <span className="mh-class-prog__tag">{badge}</span>
                            <span className="mh-class-prog__chevron" aria-hidden="true">
                              {isExpanded ? '▴' : '▾'}
                            </span>
                          </button>

                          {isExpanded && (
                            <div className="mh-class-prog__details">
                              <p className="mh-class-prog__full-desc">
                                {feature.description || 'No description added yet.'}
                              </p>
                              <div className="mh-class-prog__row-actions">
                                <button
                                  type="button"
                                  className="mh-hb-inline-edit"
                                  onClick={() => handleEditFeature(feature.id)}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="mh-hb-inline-remove"
                                  onClick={() => onRemoveFeature(feature.id)}
                                >
                                  Remove
                                </button>
                              </div>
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

      {isLevelScalingModalOpen && (
        <LevelScalingModal
          initialScaling={draft.levelScaling}
          onClose={onCloseLevelScalingModal}
          onSave={onSaveLevelScaling}
        />
      )}
    </div>
  );
}
