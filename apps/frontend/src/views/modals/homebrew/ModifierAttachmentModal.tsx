import { useEffect, useState, type FormEvent } from 'react';
import type {
  ModifierConfigDraft,
  TraitAttachment,
} from '../../../viewmodels/speciesCreatorViewModel';
import { HoardDropdown } from '../../components/HoardDropdown';

const MODIFIER_TYPES = [
  'Bonus',
  'Sense',
  'Resistance',
  'Immunity',
  'Proficiency',
  'Expertise',
  'Advantage',
  'Language',
  'Speed',
  'Set',
] as const;

const MODIFIER_SUBTYPES = [
  'Darkvision',
  'Blindsight',
  'Tremorsense',
  'Truesight',
  'Armor Class',
  'Initiative',
  'Hit Points',
  'Saving Throws',
  'Skill Check',
  'Melee Weapon Attacks',
  'Ranged Weapon Attacks',
  'Spell Attacks',
  'Acid',
  'Bludgeoning',
  'Cold',
  'Fire',
  'Force',
  'Lightning',
  'Necrotic',
  'Piercing',
  'Poison',
  'Psychic',
  'Radiant',
  'Slashing',
  'Thunder',
] as const;

const ABILITY_SCORES = [
  'Strength',
  'Dexterity',
  'Constitution',
  'Intelligence',
  'Wisdom',
  'Charisma',
] as const;

const DICE_TYPES = ['None', 'd4', 'd6', 'd8', 'd10', 'd12'] as const;

const DURATION_INTERVALS = [
  'Passive (Always On)',
  '1 Round',
  '1 Minute',
  '10 Minutes',
  '1 Hour',
  '8 Hours',
  'Until Short Rest',
  'Until Long Rest',
] as const;

function createEmptyModifierConfig(): ModifierConfigDraft {
  return {
    modifierType: '',
    modifierSubtype: '',
    abilityScore: '',
    diceType: '',
    diceCount: '',
    fixedValue: '',
    additionalBonus: '',
    importantDetails: '',
    durationInterval: '',
  };
}

function buildModifierSummary(config: ModifierConfigDraft): { label: string; detail: string } {
  const headlineParts = [config.modifierType, config.modifierSubtype].filter(Boolean);
  const label =
    headlineParts.length > 0
      ? headlineParts.join(' — ')
      : config.importantDetails.trim() || config.fixedValue.trim() || 'Custom Modifier';

  const detailParts: string[] = [];
  if (config.abilityScore) {
    detailParts.push(config.abilityScore);
  }
  if (config.diceType && config.diceType !== 'None') {
    detailParts.push(`${config.diceCount.trim() || '1'}${config.diceType}`);
  }
  if (config.fixedValue.trim()) {
    detailParts.push(config.fixedValue.trim());
  }
  if (config.additionalBonus.trim()) {
    detailParts.push(`+ ${config.additionalBonus.trim()}`);
  }
  if (config.durationInterval) {
    detailParts.push(config.durationInterval);
  }
  if (config.importantDetails.trim() && config.importantDetails.trim() !== label) {
    detailParts.push(config.importantDetails.trim());
  }

  return { label, detail: detailParts.join(' · ') };
}

export interface ModifierAttachmentModalProps {
  isOpen: boolean;
  initialAttachment?: TraitAttachment | null;
  onClose: () => void;
  onSaveNew: (label: string, detail: string, config: ModifierConfigDraft) => void;
  onSaveEdit: (
    attachmentId: string,
    label: string,
    detail: string,
    config: ModifierConfigDraft,
  ) => void;
}

export function ModifierAttachmentModal({
  isOpen,
  initialAttachment = null,
  onClose,
  onSaveNew,
  onSaveEdit,
}: ModifierAttachmentModalProps) {
  const [config, setConfig] = useState<ModifierConfigDraft>(createEmptyModifierConfig);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    if (initialAttachment?.modifierConfig) {
      setConfig({ ...initialAttachment.modifierConfig });
    } else if (initialAttachment) {
      setConfig({
        ...createEmptyModifierConfig(),
        importantDetails: initialAttachment.detail || initialAttachment.label,
      });
    } else {
      setConfig(createEmptyModifierConfig());
    }
  }, [isOpen, initialAttachment]);

  if (!isOpen) {
    return null;
  }

  const isEditing = Boolean(initialAttachment);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const { label, detail } = buildModifierSummary(config);
    if (initialAttachment) {
      onSaveEdit(initialAttachment.id, label, detail, config);
    } else {
      onSaveNew(label, detail, config);
    }
  };

  return (
    <div className="mh-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="mh-modal mh-hb-option-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="hb-modifier-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="mh-hb-card__eyebrow">HOMEBREW FORGE</p>
        <h2 id="hb-modifier-modal-title" className="mh-hb-option-modal__title">
          {isEditing ? 'Edit Modifier' : 'Add Modifier'}
        </h2>
        <p className="mh-hb-option-modal__subtitle">
          Configure a stat bonus, proficiency, or physical-dice modifier.
        </p>

        <form className="mh-hb-modifier-form" onSubmit={handleSubmit}>
          <div className="mh-hb-modifier-form__type-row">
            <div className="mh-field">
              <span id="mod-type-label" className="mh-field__label">
                Modifier Type
              </span>
              <HoardDropdown
                id="mod-type"
                labelId="mod-type-label"
                value={config.modifierType}
                options={MODIFIER_TYPES}
                placeholder="Choose option"
                onChange={(val) => setConfig((prev) => ({ ...prev, modifierType: val }))}
              />
            </div>
          </div>

          <div className="mh-hb-modifier-form__row-4">
            <div className="mh-field">
              <span id="mod-subtype-label" className="mh-field__label">
                Modifier Subtype
              </span>
              <HoardDropdown
                id="mod-subtype"
                labelId="mod-subtype-label"
                value={config.modifierSubtype}
                options={MODIFIER_SUBTYPES}
                placeholder="Choose option"
                onChange={(val) => setConfig((prev) => ({ ...prev, modifierSubtype: val }))}
              />
            </div>

            <div className="mh-field">
              <span id="mod-ability-label" className="mh-field__label">
                Ability Score
              </span>
              <HoardDropdown
                id="mod-ability"
                labelId="mod-ability-label"
                value={config.abilityScore}
                options={ABILITY_SCORES}
                placeholder="Choose option"
                onChange={(val) => setConfig((prev) => ({ ...prev, abilityScore: val }))}
              />
            </div>

            <div className="mh-field">
              <span id="mod-dice-type-label" className="mh-field__label">
                Dice Type
              </span>
              <HoardDropdown
                id="mod-dice-type"
                labelId="mod-dice-type-label"
                value={config.diceType}
                options={DICE_TYPES}
                placeholder="Choose option"
                onChange={(val) => setConfig((prev) => ({ ...prev, diceType: val }))}
              />
            </div>

            <label className="mh-field" htmlFor="mod-dice-count">
              <span className="mh-field__label">Dice Count</span>
              <input
                id="mod-dice-count"
                type="text"
                className="mh-input"
                value={config.diceCount}
                onChange={(e) => setConfig((prev) => ({ ...prev, diceCount: e.target.value }))}
                placeholder="1"
              />
            </label>
          </div>

          <div className="mh-hb-modifier-form__row-bonus">
            <label className="mh-field" htmlFor="mod-fixed-value">
              <span className="mh-field__label">Fixed Value?</span>
              <input
                id="mod-fixed-value"
                type="text"
                className="mh-input"
                value={config.fixedValue}
                onChange={(e) => setConfig((prev) => ({ ...prev, fixedValue: e.target.value }))}
                placeholder="e.g. +2"
              />
            </label>

            <label className="mh-field" htmlFor="mod-additional-bonus">
              <span className="mh-field__label">Additional Bonus?</span>
              <input
                id="mod-additional-bonus"
                type="text"
                className="mh-input"
                value={config.additionalBonus}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, additionalBonus: e.target.value }))
                }
                placeholder="e.g. Proficiency Bonus"
              />
            </label>
          </div>

          <div className="mh-hb-modifier-form__row-2">
            <label className="mh-field" htmlFor="mod-important-details">
              <span className="mh-field__label">Important Details</span>
              <input
                id="mod-important-details"
                type="text"
                className="mh-input"
                value={config.importantDetails}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, importantDetails: e.target.value }))
                }
                placeholder="Applies to melee weapon attacks"
              />
            </label>

            <div className="mh-field">
              <span id="mod-duration-label" className="mh-field__label">
                Duration Interval
              </span>
              <HoardDropdown
                id="mod-duration"
                labelId="mod-duration-label"
                value={config.durationInterval}
                options={DURATION_INTERVALS}
                placeholder="Choose option"
                onChange={(val) => setConfig((prev) => ({ ...prev, durationInterval: val }))}
              />
            </div>
          </div>

          <div className="mh-hb-option-modal__footer">
            <button type="button" className="mh-hb-back-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="mh-hb-primary-btn mh-hb-primary-btn--compact">
              {isEditing ? 'Save Changes' : 'Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
