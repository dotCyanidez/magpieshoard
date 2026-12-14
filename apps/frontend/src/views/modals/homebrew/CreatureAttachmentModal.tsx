import { useEffect, useState, type FormEvent } from 'react';
import type {
  CreatureConfigDraft,
  TraitAttachment,
} from '../../../viewmodels/speciesCreatorViewModel';
import { HoardDropdown } from '../../components/HoardDropdown';

const CREATURE_RULES = [
  'Find Familiar / Companion',
  'Wild Shape',
  'Summoned Spirit',
  'Mount / Steed',
  'Pet / Retainer',
] as const;

const CREATURE_TYPES = [
  'Beast',
  'Fey',
  'Beast / Fey',
  'Celestial',
  'Construct',
  'Dragon',
  'Elemental',
  'Fiend',
  'Monstrosity',
  'Plant',
  'Undead',
] as const;

const SRD_CREATURE_SUGGESTIONS = [
  'Magpie',
  'Raven',
  'Owl',
  'Cat',
  'Hawk',
  'Bat',
  'Weasel',
  'Spider',
  'Rat',
  'Wolf',
  'Black Bear',
  'Brown Bear',
  'Tiger',
  'Velociraptor',
  'Panther',
  'Dire Wolf',
  'Giant Eagle',
  'Pseudodragon',
  'Imp',
  'Sprite',
] as const;

function createEmptyCreatureConfig(): CreatureConfigDraft {
  return {
    creatureRules: '',
    creatureType: '',
    creatureName: '',
  };
}

function buildCreatureSummary(config: CreatureConfigDraft): { label: string; detail: string } {
  const label = config.creatureName.trim() || config.creatureType || 'Attached Creature';
  const detailParts = [config.creatureRules, config.creatureType].filter(Boolean);
  return { label, detail: detailParts.join(' · ') };
}

export interface CreatureAttachmentModalProps {
  isOpen: boolean;
  initialAttachment?: TraitAttachment | null;
  onClose: () => void;
  onSaveNew: (label: string, detail: string, config: CreatureConfigDraft) => void;
  onSaveEdit: (
    attachmentId: string,
    label: string,
    detail: string,
    config: CreatureConfigDraft,
  ) => void;
}

export function CreatureAttachmentModal({
  isOpen,
  initialAttachment = null,
  onClose,
  onSaveNew,
  onSaveEdit,
}: CreatureAttachmentModalProps) {
  const [config, setConfig] = useState<CreatureConfigDraft>(createEmptyCreatureConfig);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setShowSuggestions(false);
    if (initialAttachment?.creatureConfig) {
      setConfig({ ...initialAttachment.creatureConfig });
    } else if (initialAttachment) {
      setConfig({
        ...createEmptyCreatureConfig(),
        creatureName: initialAttachment.label,
      });
    } else {
      setConfig(createEmptyCreatureConfig());
    }
  }, [isOpen, initialAttachment]);

  if (!isOpen) {
    return null;
  }

  const isEditing = Boolean(initialAttachment);
  const query = config.creatureName.trim().toLowerCase();
  const matches = query
    ? SRD_CREATURE_SUGGESTIONS.filter((c) => c.toLowerCase().includes(query))
    : [...SRD_CREATURE_SUGGESTIONS];

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const { label, detail } = buildCreatureSummary(config);
    if (initialAttachment) {
      onSaveEdit(initialAttachment.id, label, detail, config);
    } else {
      onSaveNew(label, detail, config);
    }
  };

  return (
    <div className="mh-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="mh-modal mh-hb-option-modal mh-hb-creature-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="hb-creature-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="mh-hb-card__eyebrow">HOMEBREW FORGE</p>
        <h2 id="hb-creature-modal-title" className="mh-hb-option-modal__title">
          {isEditing ? 'Edit Creature' : 'Add Creature'}
        </h2>
        <p className="mh-hb-option-modal__subtitle">
          Attach a companion, familiar, or summoned creature rule.
        </p>

        <form className="mh-hb-creature-form" onSubmit={handleSubmit}>
          <div className="mh-hb-creature-row-2">
            <div className="mh-field">
              <span id="creature-rules-label" className="mh-field__label">
                Creature Rules
              </span>
              <HoardDropdown
                id="creature-rules"
                labelId="creature-rules-label"
                value={config.creatureRules}
                options={CREATURE_RULES}
                placeholder="Choose option"
                onChange={(val) => setConfig((prev) => ({ ...prev, creatureRules: val }))}
              />
            </div>

            <div className="mh-field">
              <span id="creature-type-label" className="mh-field__label">
                Creature Type
              </span>
              <HoardDropdown
                id="creature-type"
                labelId="creature-type-label"
                value={config.creatureType}
                options={CREATURE_TYPES}
                placeholder="Choose option"
                onChange={(val) => setConfig((prev) => ({ ...prev, creatureType: val }))}
              />
            </div>
          </div>

          <div className="mh-hb-creature-center">
            <label className="mh-field" htmlFor="creature-search">
              <span className="mh-field__label">Creature</span>
              <div className="mh-dropdown">
                <input
                  id="creature-search"
                  type="text"
                  className="mh-input"
                  value={config.creatureName}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 120)}
                  onChange={(e) => {
                    setConfig((prev) => ({ ...prev, creatureName: e.target.value }));
                    setShowSuggestions(true);
                  }}
                  placeholder="Search creature (e.g., Magpie, Raven, Owl)..."
                  autoComplete="off"
                />
                {showSuggestions && matches.length > 0 ? (
                  <ul
                    className="mh-dropdown__menu"
                    role="listbox"
                    aria-label="Creature suggestions"
                  >
                    {matches.map((creature) => (
                      <li key={creature} role="none">
                        <button
                          type="button"
                          role="option"
                          aria-selected={
                            config.creatureName.toLowerCase() === creature.toLowerCase()
                          }
                          className={
                            config.creatureName.toLowerCase() === creature.toLowerCase()
                              ? 'mh-dropdown__option mh-dropdown__option--selected'
                              : 'mh-dropdown__option'
                          }
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setConfig((prev) => ({ ...prev, creatureName: creature }));
                            setShowSuggestions(false);
                          }}
                        >
                          {creature}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </label>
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
