import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
import type {
  SpellConfigDraft,
  TraitAttachment,
} from '../../../viewmodels/speciesCreatorViewModel';
import { HoardDropdown } from '../../components/HoardDropdown';

const SRD_SPELL_SUGGESTIONS = [
  'Acid Splash',
  'Bless',
  'Burning Hands',
  'Charm Person',
  'Cure Wounds',
  'Dancing Lights',
  'Darkness',
  'Detect Magic',
  'Disguise Self',
  'Faerie Fire',
  'Feather Fall',
  'Fire Bolt',
  'Fireball',
  'Fly',
  'Guidance',
  'Healing Word',
  'Invisibility',
  'Light',
  'Mage Hand',
  'Magic Missile',
  'Minor Illusion',
  'Misty Step',
  'Pass without Trace',
  'Prestidigitation',
  'Shield',
  'Thaumaturgy',
] as const;

const SPELL_LEVEL_RESTRICTIONS = [
  'Cantrip (Level 0)',
  'Level 1 or lower',
  'Level 2 or lower',
  'Level 3 or lower',
  'Level 4 or lower',
  'Level 5 or lower',
  'Any Level',
] as const;

const RITUAL_OPTIONS = ['No', 'Yes'] as const;
const ACTIVATION_TYPES = ['Action', 'Bonus Action', 'Reaction', '1 Minute', '10 Minutes', 'Special'] as const;
const RESET_TYPES = ['Short Rest', 'Long Rest', 'Dawn', 'At Will'] as const;

function createEmptySpellConfig(): SpellConfigDraft {
  return {
    spells: [],
    spellLevelRestriction: '',
    castOnlyAsRitual: '',
    useProficiencyBonus: true,
    activationType: '',
    numberOfUses: '',
    resetType: '',
    countsTowardsSpellsKnown: false,
    additionalInfo: '',
    isInfinite: false,
  };
}

function buildSpellSummary(config: SpellConfigDraft): { label: string; detail: string } {
  const label = config.spells.length > 0 ? config.spells.join(', ') : 'Innate Spell';
  const detailParts: string[] = [];

  if (config.isInfinite) {
    detailParts.push('At Will (Infinite)');
  } else if (config.numberOfUses.trim()) {
    detailParts.push(
      config.resetType
        ? `${config.numberOfUses.trim()}/${config.resetType}`
        : `${config.numberOfUses.trim()} uses`,
    );
  } else if (config.resetType) {
    detailParts.push(config.resetType);
  }

  if (config.activationType) {
    detailParts.push(config.activationType);
  }
  if (config.spellLevelRestriction) {
    detailParts.push(config.spellLevelRestriction);
  }
  if (config.castOnlyAsRitual === 'Yes') {
    detailParts.push('Ritual Only');
  }
  if (config.additionalInfo.trim()) {
    detailParts.push(config.additionalInfo.trim());
  }

  return { label, detail: detailParts.join(' · ') };
}

export interface SpellAttachmentModalProps {
  isOpen: boolean;
  initialAttachment?: TraitAttachment | null;
  onClose: () => void;
  onSaveNew: (label: string, detail: string, config: SpellConfigDraft) => void;
  onSaveEdit: (
    attachmentId: string,
    label: string,
    detail: string,
    config: SpellConfigDraft,
  ) => void;
}

export function SpellAttachmentModal({
  isOpen,
  initialAttachment = null,
  onClose,
  onSaveNew,
  onSaveEdit,
}: SpellAttachmentModalProps) {
  const [config, setConfig] = useState<SpellConfigDraft>(createEmptySpellConfig);
  const [spellQuery, setSpellQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setSpellQuery('');
    setShowSuggestions(false);

    if (initialAttachment?.spellConfig) {
      setConfig({
        ...initialAttachment.spellConfig,
        spells: [...initialAttachment.spellConfig.spells],
      });
    } else if (initialAttachment) {
      setConfig({
        ...createEmptySpellConfig(),
        spells: initialAttachment.label ? [initialAttachment.label] : [],
        additionalInfo: initialAttachment.detail,
      });
    } else {
      setConfig(createEmptySpellConfig());
    }
  }, [isOpen, initialAttachment]);

  if (!isOpen) {
    return null;
  }

  const isEditing = Boolean(initialAttachment);
  const trimmedQuery = spellQuery.trim().toLowerCase();
  const matchingSuggestions = trimmedQuery
    ? SRD_SPELL_SUGGESTIONS.filter(
        (spell) =>
          spell.toLowerCase().includes(trimmedQuery) &&
          !config.spells.some((existing) => existing.toLowerCase() === spell.toLowerCase()),
      ).slice(0, 6)
    : [];

  const addSpellName = (rawName: string) => {
    const cleaned = rawName.trim();
    if (!cleaned) {
      return;
    }
    setConfig((prev) => {
      if (prev.spells.some((existing) => existing.toLowerCase() === cleaned.toLowerCase())) {
        return prev;
      }
      return { ...prev, spells: [...prev.spells, cleaned] };
    });
    setSpellQuery('');
    setShowSuggestions(false);
  };

  const removeSpellName = (spellName: string) => {
    setConfig((prev) => ({
      ...prev,
      spells: prev.spells.filter((spell) => spell !== spellName),
    }));
  };

  const handleQueryKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && spellQuery.trim()) {
      event.preventDefault();
      addSpellName(spellQuery);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const finalSpells =
      config.spells.length === 0 && spellQuery.trim()
        ? [spellQuery.trim()]
        : [...config.spells];
    const finalConfig: SpellConfigDraft = { ...config, spells: finalSpells };
    const { label, detail } = buildSpellSummary(finalConfig);

    if (initialAttachment) {
      onSaveEdit(initialAttachment.id, label, detail, finalConfig);
    } else {
      onSaveNew(label, detail, finalConfig);
    }
  };

  return (
    <div className="mh-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="mh-modal mh-hb-option-modal mh-hb-spell-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="hb-spell-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="mh-hb-card__eyebrow">HOMEBREW FORGE</p>
        <h2 id="hb-spell-modal-title" className="mh-hb-option-modal__title">
          {isEditing ? 'Edit Spell' : 'Add Spell'}
        </h2>
        <p className="mh-hb-option-modal__subtitle">
          Attach SRD spells to this trait with usage and reset rules.
        </p>

        <form className="mh-hb-spell-form" onSubmit={handleSubmit}>
          <div className="mh-field">
            <label className="mh-field__label" htmlFor="hb-spell-search">
              Spell
            </label>
            <div className="mh-hb-spell-search-row">
              <div className="mh-dropdown">
                <input
                  id="hb-spell-search"
                  type="text"
                  className="mh-input"
                  value={spellQuery}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 120)}
                  onChange={(e) => {
                    setSpellQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onKeyDown={handleQueryKeyDown}
                  placeholder="Search SRD 5.2 spells..."
                  autoComplete="off"
                />
                {showSuggestions && matchingSuggestions.length > 0 ? (
                  <ul className="mh-dropdown__menu" role="listbox" aria-label="SRD spell matches">
                    {matchingSuggestions.map((spell) => (
                      <li key={spell} role="none">
                        <button
                          type="button"
                          role="option"
                          aria-selected={false}
                          className="mh-dropdown__option"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => addSpellName(spell)}
                        >
                          {spell}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <button
                type="button"
                className="mh-hb-gold-outline-btn mh-hb-spell-add-btn"
                onClick={() => addSpellName(spellQuery)}
              >
                + Add
              </button>
            </div>

            {config.spells.length > 0 ? (
              <div className="mh-hb-spell-chips" aria-label="Selected spells">
                {config.spells.map((spell) => (
                  <button
                    key={spell}
                    type="button"
                    className="mh-hb-spell-chip"
                    onClick={() => removeSpellName(spell)}
                    aria-label={`Remove ${spell}`}
                  >
                    <span>{spell}</span>
                    <span aria-hidden="true">×</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="mh-hb-spell-row-3">
            <div className="mh-field">
              <span id="spell-lv-restriction-label" className="mh-field__label">
                Spell Lv Restriction
              </span>
              <HoardDropdown
                id="spell-lv-restriction"
                labelId="spell-lv-restriction-label"
                value={config.spellLevelRestriction}
                options={SPELL_LEVEL_RESTRICTIONS}
                placeholder="Choose option"
                onChange={(val) => setConfig((prev) => ({ ...prev, spellLevelRestriction: val }))}
              />
            </div>

            <div className="mh-field">
              <span id="spell-ritual-label" className="mh-field__label">
                Cast Only as Ritual
              </span>
              <HoardDropdown
                id="spell-ritual"
                labelId="spell-ritual-label"
                value={config.castOnlyAsRitual}
                options={RITUAL_OPTIONS}
                placeholder="Choose option"
                onChange={(val) => setConfig((prev) => ({ ...prev, castOnlyAsRitual: val }))}
              />
            </div>

            <div className="mh-field">
              <span className="mh-field__label">Use your Proficiency Bonus?</span>
              <div className="mh-hb-toggle-group">
                <button
                  type="button"
                  className={
                    config.useProficiencyBonus
                      ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                      : 'mh-hb-toggle-btn'
                  }
                  onClick={() => setConfig((prev) => ({ ...prev, useProficiencyBonus: true }))}
                >
                  Yes
                </button>
                <button
                  type="button"
                  className={
                    !config.useProficiencyBonus
                      ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                      : 'mh-hb-toggle-btn'
                  }
                  onClick={() => setConfig((prev) => ({ ...prev, useProficiencyBonus: false }))}
                >
                  No
                </button>
              </div>
            </div>
          </div>

          <div className="mh-hb-spell-row-4">
            <div className="mh-field">
              <span id="spell-activation-label" className="mh-field__label">
                Activation Type
              </span>
              <HoardDropdown
                id="spell-activation"
                labelId="spell-activation-label"
                value={config.activationType}
                options={ACTIVATION_TYPES}
                placeholder="Choose option"
                onChange={(val) => setConfig((prev) => ({ ...prev, activationType: val }))}
              />
            </div>

            <label className="mh-field" htmlFor="spell-num-uses">
              <span className="mh-field__label">Number of Uses</span>
              <input
                id="spell-num-uses"
                type="text"
                className="mh-input"
                value={config.numberOfUses}
                disabled={config.isInfinite}
                onChange={(e) => setConfig((prev) => ({ ...prev, numberOfUses: e.target.value }))}
                placeholder={config.isInfinite ? '∞' : '1'}
              />
            </label>

            <div className="mh-field">
              <span id="spell-reset-label" className="mh-field__label">
                Reset Type
              </span>
              <HoardDropdown
                id="spell-reset"
                labelId="spell-reset-label"
                value={config.resetType}
                options={RESET_TYPES}
                placeholder="Choose option"
                onChange={(val) => setConfig((prev) => ({ ...prev, resetType: val }))}
              />
            </div>

            <div className="mh-field">
              <span className="mh-field__label">Counts towards Spells Known?</span>
              <div className="mh-hb-toggle-group">
                <button
                  type="button"
                  className={
                    config.countsTowardsSpellsKnown
                      ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                      : 'mh-hb-toggle-btn'
                  }
                  onClick={() =>
                    setConfig((prev) => ({ ...prev, countsTowardsSpellsKnown: true }))
                  }
                >
                  Yes
                </button>
                <button
                  type="button"
                  className={
                    !config.countsTowardsSpellsKnown
                      ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                      : 'mh-hb-toggle-btn'
                  }
                  onClick={() =>
                    setConfig((prev) => ({ ...prev, countsTowardsSpellsKnown: false }))
                  }
                >
                  No
                </button>
              </div>
            </div>
          </div>

          <div className="mh-hb-spell-row-bottom">
            <label className="mh-field" htmlFor="spell-additional-info">
              <span className="mh-field__label">Additional Info</span>
              <textarea
                id="spell-additional-info"
                className="mh-input mh-textarea"
                rows={3}
                value={config.additionalInfo}
                onChange={(e) => setConfig((prev) => ({ ...prev, additionalInfo: e.target.value }))}
                placeholder="Spellcasting ability is Intelligence, Wisdom, or Charisma..."
              />
            </label>

            <div className="mh-field">
              <span className="mh-field__label">Is it infinite?</span>
              <div className="mh-hb-toggle-group">
                <button
                  type="button"
                  className={
                    config.isInfinite
                      ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                      : 'mh-hb-toggle-btn'
                  }
                  onClick={() => setConfig((prev) => ({ ...prev, isInfinite: true }))}
                >
                  Yes
                </button>
                <button
                  type="button"
                  className={
                    !config.isInfinite
                      ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                      : 'mh-hb-toggle-btn'
                  }
                  onClick={() => setConfig((prev) => ({ ...prev, isInfinite: false }))}
                >
                  No
                </button>
              </div>
            </div>
          </div>

          <div className="mh-hb-option-modal__footer">
            <button type="button" className="mh-hb-back-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="mh-hb-primary-btn mh-hb-primary-btn--compact">
              {isEditing ? 'Save Changes' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
