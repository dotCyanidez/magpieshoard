import { useEffect, useRef, useState, type FormEvent } from 'react';
import type {
  TraitAttachment,
  TraitAttachmentCategory,
} from '../../../viewmodels/speciesCreatorViewModel';

const LEVEL_OPTIONS = Array.from({ length: 20 }, (_, index) => index + 1);

interface CategoryCopy {
  title: string;
  editTitle: string;
  labelPrompt: string;
  labelPlaceholder: string;
  detailPrompt: string;
  detailPlaceholder: string;
  showLevel?: boolean;
}

const CATEGORY_COPY: Record<TraitAttachmentCategory, CategoryCopy> = {
  prerequisites: {
    title: 'Add Prerequisite',
    editTitle: 'Edit Prerequisite',
    labelPrompt: 'Requirement',
    labelPlaceholder: 'e.g. Level 5 or Twilight Lineage',
    detailPrompt: 'Details',
    detailPlaceholder: 'Describe when this trait unlocks at the table...',
    showLevel: true,
  },
  options: {
    title: 'Add Trait Option',
    editTitle: 'Edit Trait Option',
    labelPrompt: 'Option Name',
    labelPlaceholder: 'e.g. Umbral Sight',
    detailPrompt: 'Option Mechanics',
    detailPlaceholder: 'Describe what this selectable option grants...',
  },
  modifiers: {
    title: 'Add Modifier',
    editTitle: 'Edit Modifier',
    labelPrompt: 'Modifier Name',
    labelPlaceholder: 'e.g. Darkvision 60 ft or Radiant Resistance',
    detailPrompt: 'Mechanical Effect',
    detailPlaceholder: 'e.g. Sense -> Darkvision 60 ft or Resistance to radiant damage',
  },
  spells: {
    title: 'Add Innate Spell',
    editTitle: 'Edit Innate Spell',
    labelPrompt: 'Spell Name',
    labelPlaceholder: 'e.g. Faerie Fire',
    detailPrompt: 'Casting Notes',
    detailPlaceholder: 'e.g. Cast once per Long Rest without a spell slot',
    showLevel: true,
  },
  actions: {
    title: 'Add Action',
    editTitle: 'Edit Action',
    labelPrompt: 'Action Name',
    labelPlaceholder: 'e.g. Winged Glide (Reaction)',
    detailPrompt: 'Action Description',
    detailPlaceholder: 'Describe action economy, recharge, and tabletop effect (no digital dice)...',
    showLevel: true,
  },
  creatures: {
    title: 'Add Creature',
    editTitle: 'Edit Creature',
    labelPrompt: 'Creature Name',
    labelPlaceholder: 'e.g. Starlight Owl Familiar',
    detailPrompt: 'Companion Notes',
    detailPlaceholder: 'Describe role (familiar, companion, or wildshape) and notes...',
  },
};

export interface TraitAttachmentModalProps {
  category: TraitAttachmentCategory | null;
  initialAttachment?: TraitAttachment | null;
  onClose: () => void;
  onSubmit: (
    category: TraitAttachmentCategory,
    label: string,
    detail: string,
    levelRequired?: number,
  ) => void;
  onUpdate?: (
    category: TraitAttachmentCategory,
    attachmentId: string,
    label: string,
    detail: string,
    levelRequired?: number,
  ) => void;
}

export function TraitAttachmentModal({
  category,
  initialAttachment = null,
  onClose,
  onSubmit,
  onUpdate,
}: TraitAttachmentModalProps) {
  const [label, setLabel] = useState('');
  const [detail, setDetail] = useState('');
  const [levelInput, setLevelInput] = useState('1');
  const [isLevelMenuOpen, setIsLevelMenuOpen] = useState(false);
  const levelDropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!category) {
      return;
    }
    if (initialAttachment) {
      setLabel(initialAttachment.label);
      setDetail(initialAttachment.detail);
      setLevelInput(
        initialAttachment.levelRequired !== undefined
          ? String(initialAttachment.levelRequired)
          : '1',
      );
    } else {
      setLabel('');
      setDetail('');
      setLevelInput('1');
    }
    setIsLevelMenuOpen(false);
  }, [category, initialAttachment]);

  useEffect(() => {
    if (!isLevelMenuOpen) {
      return;
    }

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        levelDropdownRef.current &&
        !levelDropdownRef.current.contains(event.target as Node)
      ) {
        setIsLevelMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsLevelMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLevelMenuOpen]);

  if (!category) {
    return null;
  }

  const copy = CATEGORY_COPY[category];
  const isEditing = Boolean(initialAttachment);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!label.trim()) {
      return;
    }
    const parsedLevel = copy.showLevel ? Number(levelInput) : undefined;
    const validLevel =
      parsedLevel !== undefined && Number.isFinite(parsedLevel) && parsedLevel >= 1
        ? Math.min(20, Math.floor(parsedLevel))
        : undefined;

    if (initialAttachment && onUpdate) {
      onUpdate(category, initialAttachment.id, label, detail, validLevel);
    } else {
      onSubmit(category, label, detail, validLevel);
    }
    setLabel('');
    setDetail('');
    setLevelInput('1');
    setIsLevelMenuOpen(false);
  };

  return (
    <div className="mh-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="mh-modal mh-hb-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="hb-attachment-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mh-modal__header">
          <h2 id="hb-attachment-modal-title" className="mh-modal__title">
            {isEditing ? copy.editTitle : copy.title}
          </h2>
          <button
            type="button"
            className="mh-modal__close"
            onClick={onClose}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form className="mh-modal__form" onSubmit={handleSubmit}>
          <label className="mh-field">
            <span className="mh-field__label">{copy.labelPrompt}</span>
            <input
              type="text"
              className="mh-input"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder={copy.labelPlaceholder}
              required
            />
          </label>

          <label className="mh-field">
            <span className="mh-field__label">{copy.detailPrompt}</span>
            <textarea
              className="mh-input mh-textarea"
              rows={3}
              value={detail}
              onChange={(event) => setDetail(event.target.value)}
              placeholder={copy.detailPlaceholder}
            />
          </label>

          {copy.showLevel ? (
            <div className="mh-field">
              <span id="hb-attachment-unlock-level-label" className="mh-field__label">
                Unlock Level (1–20)
              </span>
              <div className="mh-dropdown" ref={levelDropdownRef}>
                <button
                  type="button"
                  id="hb-attachment-unlock-level"
                  className={
                    isLevelMenuOpen
                      ? 'mh-input mh-dropdown__trigger mh-dropdown__trigger--open'
                      : 'mh-input mh-dropdown__trigger'
                  }
                  aria-haspopup="listbox"
                  aria-expanded={isLevelMenuOpen}
                  aria-labelledby="hb-attachment-unlock-level-label hb-attachment-unlock-level"
                  onClick={() => setIsLevelMenuOpen((open) => !open)}
                >
                  <span>Level {levelInput}</span>
                  <span className="mh-dropdown__chevron" aria-hidden="true">
                    {isLevelMenuOpen ? '▴' : '▾'}
                  </span>
                </button>

                {isLevelMenuOpen ? (
                  <ul
                    className="mh-dropdown__menu"
                    role="listbox"
                    aria-labelledby="hb-attachment-unlock-level-label"
                  >
                    {LEVEL_OPTIONS.map((level) => {
                      const value = String(level);
                      const isSelected = levelInput === value;

                      return (
                        <li key={level} role="none">
                          <button
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            className={
                              isSelected
                                ? 'mh-dropdown__option mh-dropdown__option--selected'
                                : 'mh-dropdown__option'
                            }
                            onClick={() => {
                              setLevelInput(value);
                              setIsLevelMenuOpen(false);
                            }}
                          >
                            Level {level}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="mh-hb-modal__actions">
            <button type="button" className="mh-btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="mh-btn-primary">
              {isEditing ? 'Save Changes' : 'Add Attachment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
