import { useEffect, useState, type FormEvent } from 'react';
import type {
  ActionLevelOverrideDraft,
  OptionActionDraft,
} from '../../../viewmodels/speciesCreatorViewModel';
import { HoardDropdown } from '../../components/HoardDropdown';

const LEVEL_OPTIONS = Array.from({ length: 20 }, (_, index) => ({
  value: String(index + 1),
  label: `Level ${index + 1}`,
}));
const ACTION_TYPES = ['General', 'Weapon', 'Spell'] as const;
const ABILITY_SCORES = [
  'Strength',
  'Dexterity',
  'Constitution',
  'Intelligence',
  'Wisdom',
  'Charisma',
] as const;
const RANGE_TYPES = ['Melee', 'Ranged', 'Self', 'Touch'] as const;
const SAVE_TYPES = [
  'None',
  'Strength',
  'Dexterity',
  'Constitution',
  'Intelligence',
  'Wisdom',
  'Charisma',
] as const;
const ACTIVATION_TYPES = ['Action', 'Bonus Action', 'Reaction', 'Special'] as const;
const DAMAGE_DICE = ['None', 'd4', 'd6', 'd8', 'd10', 'd12'] as const;
const DAMAGE_TYPES = [
  'None',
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
const RESET_TYPES = ['None', 'Short Rest', 'Long Rest', 'Dawn'] as const;
const AOE_TYPES = ['None', 'Cone', 'Cube', 'Cylinder', 'Line', 'Sphere'] as const;
const WEAPON_SUBTYPES = [
  'Any Melee',
  'Any Ranged',
  'Simple Melee',
  'Martial Melee',
  'Unarmed',
] as const;

export function createEmptyOptionAction(): OptionActionDraft {
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? `opt-act-${crypto.randomUUID().slice(0, 8)}`
      : `opt-act-${Date.now()}`;

  return {
    id,
    name: '',
    description: '',
    actionType: '',
    abilityScore: '',
    levelRequired: null,
    isProficient: true,
    rangeType: '',
    saveType: '',
    fixedDc: '',
    activationType: '',
    damageDie: '',
    diceAmount: '',
    fixedValue: '',
    activationTime: '',
    damageType: '',
    displayAsAttack: true,
    martialArts: false,
    resetType: '',
    attackRange: '',
    areaOfEffectType: '',
    weaponSubtype: '',
  };
}

function createEmptyLevelOverride(): ActionLevelOverrideDraft {
  return {
    level: null,
    diceType: '',
    diceCount: '',
    fixedValue: '',
    range: '',
    rangeType: '',
    activationType: '',
    activationTime: '',
  };
}

export function buildActionSummary(action: OptionActionDraft): string {
  const parts: string[] = [];
  if (action.activationType) {
    parts.push(action.activationType);
  }
  if (action.damageDie && action.damageDie !== 'None') {
    const dice = `${action.diceAmount.trim() || '1'}${action.damageDie}`;
    parts.push(
      action.damageType && action.damageType !== 'None' ? `${dice} ${action.damageType}` : dice,
    );
  }
  if (action.resetType && action.resetType !== 'None') {
    parts.push(action.resetType);
  }
  if (action.levelOverride?.level) {
    parts.push(`Lv ${action.levelOverride.level} Override`);
  }
  if (action.description.trim()) {
    parts.push(action.description.trim());
  }
  return parts.join(' · ');
}

export interface ConfigureActionModalProps {
  isOpen: boolean;
  initialAction?: OptionActionDraft | null;
  fallbackName: string;
  backLabel?: string;
  onBack: () => void;
  onCloseBackdrop?: () => void;
  onSave: (action: OptionActionDraft) => void;
}

export function ConfigureActionModal({
  isOpen,
  initialAction = null,
  fallbackName,
  backLabel = '← Back',
  onBack,
  onCloseBackdrop,
  onSave,
}: ConfigureActionModalProps) {
  const [step, setStep] = useState<'configure' | 'overridePrompt' | 'overrideForm'>('configure');
  const [editingAction, setEditingAction] = useState<OptionActionDraft>(createEmptyOptionAction);
  const [overrideDraft, setOverrideDraft] = useState<ActionLevelOverrideDraft>(
    createEmptyLevelOverride,
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setStep('configure');
    if (initialAction) {
      setEditingAction({ ...initialAction });
      setOverrideDraft(
        initialAction.levelOverride
          ? { ...initialAction.levelOverride }
          : createEmptyLevelOverride(),
      );
    } else {
      setEditingAction(createEmptyOptionAction());
      setOverrideDraft(createEmptyLevelOverride());
    }
  }, [isOpen, initialAction]);

  if (!isOpen) {
    return null;
  }

  const isEditing = Boolean(initialAction);

  const buildNormalizedAction = (): OptionActionDraft => ({
    ...editingAction,
    name: editingAction.name.trim() || fallbackName,
    description: editingAction.description.trim(),
  });

  const handleConfigureSubmit = (event: FormEvent) => {
    event.preventDefault();
    setStep('overridePrompt');
  };

  const handleSkipOverride = () => {
    const normalized = buildNormalizedAction();
    onSave(normalized);
  };

  const handleSaveOverride = (event: FormEvent) => {
    event.preventDefault();
    const normalized = buildNormalizedAction();
    onSave({
      ...normalized,
      levelOverride: { ...overrideDraft },
    });
  };

  if (step === 'overridePrompt') {
    return (
      <div
        className="mh-modal-backdrop"
        role="presentation"
        onClick={onCloseBackdrop ?? onBack}
      >
        <div
          className="mh-modal mh-hb-option-modal mh-hb-prompt-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hb-lv-override-prompt-title"
          onClick={(event) => event.stopPropagation()}
        >
          <p className="mh-hb-card__eyebrow">HOMEBREW FORGE</p>
          <h2 id="hb-lv-override-prompt-title" className="mh-hb-option-modal__title">
            Level Override?
          </h2>
          <p className="mh-hb-prompt-modal__body">
            Would you like to add a level override to your action?
          </p>

          <div className="mh-hb-prompt-modal__actions">
            <button
              type="button"
              className="mh-hb-back-btn mh-hb-prompt-modal__btn"
              onClick={handleSkipOverride}
            >
              No
            </button>
            <button
              type="button"
              className="mh-hb-primary-btn mh-hb-prompt-modal__btn"
              onClick={() => setStep('overrideForm')}
            >
              Yes →
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'overrideForm') {
    return (
      <div
        className="mh-modal-backdrop"
        role="presentation"
        onClick={onCloseBackdrop ?? onBack}
      >
        <div
          className="mh-modal mh-hb-option-modal mh-hb-override-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hb-lv-override-form-title"
          onClick={(event) => event.stopPropagation()}
        >
          <p className="mh-hb-card__eyebrow">HOMEBREW FORGE</p>
          <h2 id="hb-lv-override-form-title" className="mh-hb-option-modal__title">
            Action Level Override
          </h2>
          <p className="mh-hb-option-modal__subtitle">
            Override dice, range, or activation scaling at higher levels.
          </p>

          <form className="mh-hb-action-form" onSubmit={handleSaveOverride}>
            <div className="mh-hb-override-grid">
              <div className="mh-field">
                <span id="ovr-level-label" className="mh-field__label">
                  Level
                </span>
                <HoardDropdown
                  id="ovr-level"
                  labelId="ovr-level-label"
                  value={overrideDraft.level !== null ? String(overrideDraft.level) : ''}
                  options={LEVEL_OPTIONS}
                  placeholder="Choose option"
                  onChange={(val) =>
                    setOverrideDraft((prev) => ({
                      ...prev,
                      level: val ? Math.max(1, Math.min(20, Number(val) || 1)) : null,
                    }))
                  }
                />
              </div>

              <div className="mh-field">
                <span id="ovr-dice-type-label" className="mh-field__label">
                  Dice Type
                </span>
                <HoardDropdown
                  id="ovr-dice-type"
                  labelId="ovr-dice-type-label"
                  value={overrideDraft.diceType}
                  options={DAMAGE_DICE}
                  placeholder="Choose option"
                  onChange={(val) => setOverrideDraft((prev) => ({ ...prev, diceType: val }))}
                />
              </div>

              <label className="mh-field" htmlFor="ovr-dice-count">
                <span className="mh-field__label">Dice Count</span>
                <input
                  id="ovr-dice-count"
                  type="text"
                  className="mh-input"
                  value={overrideDraft.diceCount}
                  onChange={(e) =>
                    setOverrideDraft((prev) => ({ ...prev, diceCount: e.target.value }))
                  }
                  placeholder="2"
                />
              </label>

              <label className="mh-field" htmlFor="ovr-fixed-value">
                <span className="mh-field__label">Fixed Value</span>
                <input
                  id="ovr-fixed-value"
                  type="text"
                  className="mh-input"
                  value={overrideDraft.fixedValue}
                  onChange={(e) =>
                    setOverrideDraft((prev) => ({ ...prev, fixedValue: e.target.value }))
                  }
                  placeholder="e.g. +3"
                />
              </label>

              <label className="mh-field" htmlFor="ovr-range">
                <span className="mh-field__label">Range</span>
                <input
                  id="ovr-range"
                  type="text"
                  className="mh-input"
                  value={overrideDraft.range}
                  onChange={(e) =>
                    setOverrideDraft((prev) => ({ ...prev, range: e.target.value }))
                  }
                  placeholder="60 ft"
                />
              </label>

              <div className="mh-field">
                <span id="ovr-range-type-label" className="mh-field__label">
                  Range Type
                </span>
                <HoardDropdown
                  id="ovr-range-type"
                  labelId="ovr-range-type-label"
                  value={overrideDraft.rangeType}
                  options={RANGE_TYPES}
                  placeholder="Choose option"
                  onChange={(val) => setOverrideDraft((prev) => ({ ...prev, rangeType: val }))}
                />
              </div>

              <div className="mh-field">
                <span id="ovr-activation-type-label" className="mh-field__label">
                  Activation Type
                </span>
                <HoardDropdown
                  id="ovr-activation-type"
                  labelId="ovr-activation-type-label"
                  value={overrideDraft.activationType}
                  options={ACTIVATION_TYPES}
                  placeholder="Choose option"
                  onChange={(val) =>
                    setOverrideDraft((prev) => ({ ...prev, activationType: val }))
                  }
                />
              </div>

              <label className="mh-field" htmlFor="ovr-activation-time">
                <span className="mh-field__label">Activation Time</span>
                <input
                  id="ovr-activation-time"
                  type="text"
                  className="mh-input"
                  value={overrideDraft.activationTime}
                  onChange={(e) =>
                    setOverrideDraft((prev) => ({ ...prev, activationTime: e.target.value }))
                  }
                  placeholder="1"
                />
              </label>
            </div>

            <div className="mh-hb-option-modal__footer">
              <button
                type="button"
                className="mh-hb-back-btn"
                onClick={() => setStep('overridePrompt')}
              >
                Cancel
              </button>
              <button type="submit" className="mh-hb-primary-btn mh-hb-primary-btn--compact">
                Save
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div
      className="mh-modal-backdrop"
      role="presentation"
      onClick={onCloseBackdrop ?? onBack}
    >
      <div
        className="mh-modal mh-hb-option-modal mh-hb-option-modal--action"
        role="dialog"
        aria-modal="true"
        aria-labelledby="hb-option-action-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mh-hb-option-modal__top">
          <div>
            <p className="mh-hb-card__eyebrow">HOMEBREW FORGE</p>
            <h2 id="hb-option-action-title" className="mh-hb-option-modal__title">
              Configure Action
            </h2>
            <p className="mh-hb-option-modal__subtitle">
              Define attack, save, activation, and reset rules for tabletop play.
            </p>
          </div>

          <button type="button" className="mh-hb-back-btn" onClick={onBack}>
            {backLabel}
          </button>
        </div>

        <form className="mh-hb-action-form" onSubmit={handleConfigureSubmit}>
          <label className="mh-field" htmlFor="opt-action-desc">
            <span className="mh-field__label">Description</span>
            <textarea
              id="opt-action-desc"
              className="mh-input mh-textarea"
              rows={3}
              value={editingAction.description}
              onChange={(e) =>
                setEditingAction((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Describe how this action works at the table when rolling physical dice..."
            />
          </label>

          <div className="mh-hb-action-form__name-row">
            <label className="mh-field" htmlFor="opt-action-name">
              <span className="mh-field__label">Name</span>
              <input
                id="opt-action-name"
                type="text"
                className="mh-input"
                value={editingAction.name}
                onChange={(e) => setEditingAction((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Tactical Mark"
              />
            </label>
          </div>

          <div className="mh-hb-action-grid">
            <div className="mh-field">
              <span id="opt-action-type-label" className="mh-field__label">
                Action Type
              </span>
              <HoardDropdown
                id="opt-action-type"
                labelId="opt-action-type-label"
                value={editingAction.actionType}
                options={ACTION_TYPES}
                placeholder="Choose option"
                onChange={(val) => setEditingAction((prev) => ({ ...prev, actionType: val }))}
              />
            </div>

            <div className="mh-field">
              <span id="opt-ability-score-label" className="mh-field__label">
                Ability Score
              </span>
              <HoardDropdown
                id="opt-ability-score"
                labelId="opt-ability-score-label"
                value={editingAction.abilityScore}
                options={ABILITY_SCORES}
                placeholder="Choose option"
                onChange={(val) => setEditingAction((prev) => ({ ...prev, abilityScore: val }))}
              />
            </div>

            <div className="mh-field">
              <span id="opt-lv-req-label" className="mh-field__label">
                Lv Requirement
              </span>
              <HoardDropdown
                id="opt-lv-req"
                labelId="opt-lv-req-label"
                value={
                  editingAction.levelRequired !== null ? String(editingAction.levelRequired) : ''
                }
                options={LEVEL_OPTIONS}
                placeholder="Choose option"
                onChange={(val) =>
                  setEditingAction((prev) => ({
                    ...prev,
                    levelRequired: val ? Math.max(1, Math.min(20, Number(val) || 1)) : null,
                  }))
                }
              />
            </div>

            <div className="mh-field">
              <span className="mh-field__label">Are you Proficient?</span>
              <div className="mh-hb-toggle-group">
                <button
                  type="button"
                  className={
                    editingAction.isProficient
                      ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                      : 'mh-hb-toggle-btn'
                  }
                  onClick={() => setEditingAction((prev) => ({ ...prev, isProficient: true }))}
                >
                  Yes
                </button>
                <button
                  type="button"
                  className={
                    !editingAction.isProficient
                      ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                      : 'mh-hb-toggle-btn'
                  }
                  onClick={() => setEditingAction((prev) => ({ ...prev, isProficient: false }))}
                >
                  No
                </button>
              </div>
            </div>

            <div className="mh-field">
              <span id="opt-range-type-label" className="mh-field__label">
                Range Type
              </span>
              <HoardDropdown
                id="opt-range-type"
                labelId="opt-range-type-label"
                value={editingAction.rangeType}
                options={RANGE_TYPES}
                placeholder="Choose option"
                onChange={(val) => setEditingAction((prev) => ({ ...prev, rangeType: val }))}
              />
            </div>

            <div className="mh-field">
              <span id="opt-save-type-label" className="mh-field__label">
                Save Type
              </span>
              <HoardDropdown
                id="opt-save-type"
                labelId="opt-save-type-label"
                value={editingAction.saveType}
                options={SAVE_TYPES}
                placeholder="Choose option"
                onChange={(val) => setEditingAction((prev) => ({ ...prev, saveType: val }))}
              />
            </div>

            <label className="mh-field" htmlFor="opt-fixed-dc">
              <span className="mh-field__label">Fixed DC?</span>
              <input
                id="opt-fixed-dc"
                type="text"
                className="mh-input"
                value={editingAction.fixedDc}
                onChange={(e) => setEditingAction((prev) => ({ ...prev, fixedDc: e.target.value }))}
                placeholder="e.g. 13"
              />
            </label>

            <div className="mh-field">
              <span id="opt-activation-type-label" className="mh-field__label">
                Activation Type
              </span>
              <HoardDropdown
                id="opt-activation-type"
                labelId="opt-activation-type-label"
                value={editingAction.activationType}
                options={ACTIVATION_TYPES}
                placeholder="Choose option"
                onChange={(val) => setEditingAction((prev) => ({ ...prev, activationType: val }))}
              />
            </div>

            <div className="mh-field">
              <span id="opt-damage-die-label" className="mh-field__label">
                Damage Die
              </span>
              <HoardDropdown
                id="opt-damage-die"
                labelId="opt-damage-die-label"
                value={editingAction.damageDie}
                options={DAMAGE_DICE}
                placeholder="Choose option"
                onChange={(val) => setEditingAction((prev) => ({ ...prev, damageDie: val }))}
              />
            </div>

            <label className="mh-field" htmlFor="opt-dice-amount">
              <span className="mh-field__label">Dice Amount</span>
              <input
                id="opt-dice-amount"
                type="text"
                className="mh-input"
                value={editingAction.diceAmount}
                onChange={(e) =>
                  setEditingAction((prev) => ({ ...prev, diceAmount: e.target.value }))
                }
                placeholder="e.g. 1"
              />
            </label>

            <label className="mh-field" htmlFor="opt-fixed-value">
              <span className="mh-field__label">Fixed Value?</span>
              <input
                id="opt-fixed-value"
                type="text"
                className="mh-input"
                value={editingAction.fixedValue}
                onChange={(e) =>
                  setEditingAction((prev) => ({ ...prev, fixedValue: e.target.value }))
                }
                placeholder="e.g. +2"
              />
            </label>

            <label className="mh-field" htmlFor="opt-activation-time">
              <span className="mh-field__label">Activation Time</span>
              <input
                id="opt-activation-time"
                type="text"
                className="mh-input"
                value={editingAction.activationTime}
                onChange={(e) =>
                  setEditingAction((prev) => ({ ...prev, activationTime: e.target.value }))
                }
                placeholder="e.g. 1"
              />
            </label>

            <div className="mh-field">
              <span id="opt-damage-type-label" className="mh-field__label">
                Damage Type
              </span>
              <HoardDropdown
                id="opt-damage-type"
                labelId="opt-damage-type-label"
                value={editingAction.damageType}
                options={DAMAGE_TYPES}
                placeholder="Choose option"
                onChange={(val) => setEditingAction((prev) => ({ ...prev, damageType: val }))}
              />
            </div>

            <div className="mh-field">
              <span className="mh-field__label">Display as Attack?</span>
              <div className="mh-hb-toggle-group">
                <button
                  type="button"
                  className={
                    editingAction.displayAsAttack
                      ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                      : 'mh-hb-toggle-btn'
                  }
                  onClick={() => setEditingAction((prev) => ({ ...prev, displayAsAttack: true }))}
                >
                  Yes
                </button>
                <button
                  type="button"
                  className={
                    !editingAction.displayAsAttack
                      ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                      : 'mh-hb-toggle-btn'
                  }
                  onClick={() => setEditingAction((prev) => ({ ...prev, displayAsAttack: false }))}
                >
                  No
                </button>
              </div>
            </div>

            <div className="mh-field">
              <span className="mh-field__label">Martial Arts?</span>
              <div className="mh-hb-toggle-group">
                <button
                  type="button"
                  className={
                    editingAction.martialArts
                      ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                      : 'mh-hb-toggle-btn'
                  }
                  onClick={() => setEditingAction((prev) => ({ ...prev, martialArts: true }))}
                >
                  Yes
                </button>
                <button
                  type="button"
                  className={
                    !editingAction.martialArts
                      ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                      : 'mh-hb-toggle-btn'
                  }
                  onClick={() => setEditingAction((prev) => ({ ...prev, martialArts: false }))}
                >
                  No
                </button>
              </div>
            </div>

            <div className="mh-field">
              <span id="opt-reset-type-label" className="mh-field__label">
                Reset Type
              </span>
              <HoardDropdown
                id="opt-reset-type"
                labelId="opt-reset-type-label"
                value={editingAction.resetType}
                options={RESET_TYPES}
                placeholder="Choose option"
                onChange={(val) => setEditingAction((prev) => ({ ...prev, resetType: val }))}
              />
            </div>

            <label className="mh-field" htmlFor="opt-attack-range">
              <span className="mh-field__label">Attack Range</span>
              <input
                id="opt-attack-range"
                type="text"
                className="mh-input"
                value={editingAction.attackRange}
                onChange={(e) =>
                  setEditingAction((prev) => ({ ...prev, attackRange: e.target.value }))
                }
                placeholder="30 ft"
              />
            </label>

            <div className="mh-field">
              <span id="opt-aoe-type-label" className="mh-field__label">
                Area of Effect Type
              </span>
              <HoardDropdown
                id="opt-aoe-type"
                labelId="opt-aoe-type-label"
                value={editingAction.areaOfEffectType}
                options={AOE_TYPES}
                placeholder="Choose option"
                onChange={(val) => setEditingAction((prev) => ({ ...prev, areaOfEffectType: val }))}
              />
            </div>

            <div className="mh-field">
              <span id="opt-weapon-subtype-label" className="mh-field__label">
                Weapon Subtype
              </span>
              <HoardDropdown
                id="opt-weapon-subtype"
                labelId="opt-weapon-subtype-label"
                value={editingAction.weaponSubtype}
                options={WEAPON_SUBTYPES}
                placeholder="Choose option"
                onChange={(val) => setEditingAction((prev) => ({ ...prev, weaponSubtype: val }))}
              />
            </div>

            <div className="mh-hb-action-grid__submit">
              <button type="submit" className="mh-hb-primary-btn mh-hb-primary-btn--compact">
                {isEditing ? 'Save Action →' : 'Add Action →'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
