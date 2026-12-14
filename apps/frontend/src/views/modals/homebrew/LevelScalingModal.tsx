import { useState, type FormEvent } from 'react';
import type {
  ClassLevelScalingDraft,
  ClassScalingRow,
} from '../../../viewmodels/classCreatorViewModel';
import { HoardDropdown } from '../../components/HoardDropdown';

export interface LevelScalingModalProps {
  initialScaling: ClassLevelScalingDraft;
  onClose: () => void;
  onSave: (scaling: ClassLevelScalingDraft) => void;
}

const SCALING_TYPE_OPTIONS = [
  'Dice Size / Count',
  'Fixed Bonus',
  'Uses / Charges',
  'Movement / Range',
];

const LEVEL_OPTIONS = Array.from({ length: 20 }, (_, i) => ({
  value: String(i + 1),
  label: `Level ${i + 1}`,
}));

interface EditableScalingRow extends ClassScalingRow {
  localId: string;
}

export function LevelScalingModal({
  initialScaling,
  onClose,
  onSave,
}: LevelScalingModalProps) {
  const [scalingType, setScalingType] = useState(initialScaling.scalingType ?? '');
  const [columnName, setColumnName] = useState(initialScaling.columnName || 'Scaling Die');
  const [snippetPlaceholder, setSnippetPlaceholder] = useState(
    initialScaling.snippetPlaceholder || '{{scalevalue}}',
  );
  const [rows, setRows] = useState<EditableScalingRow[]>(() =>
    initialScaling.rows.length > 0
      ? initialScaling.rows.map((row, index) => ({
          ...row,
          localId: `scale-${index}-${row.level}`,
        }))
      : [
          { localId: 'scale-init-1', level: 1, value: '1d6' },
          { localId: 'scale-init-5', level: 5, value: '1d8' },
          { localId: 'scale-init-10', level: 10, value: '1d10' },
          { localId: 'scale-init-17', level: 17, value: '1d12' },
        ],
  );
  const [newLevel, setNewLevel] = useState('');
  const [newValue, setNewValue] = useState('');

  const handleAddRow = () => {
    const trimmed = newValue.trim();
    if (!trimmed) {
      return;
    }
    const parsedLevel = newLevel ? Number(newLevel) : 1;
    setRows((prev) => [
      ...prev,
      {
        localId: `scale-${Date.now()}-${prev.length}`,
        level: parsedLevel,
        value: trimmed,
      },
    ]);
    setNewLevel('');
    setNewValue('');
  };

  const handleRemoveRow = (localId: string) => {
    setRows((prev) => prev.filter((row) => row.localId !== localId));
  };

  const handleUpdateRowValue = (localId: string, value: string) => {
    setRows((prev) => prev.map((row) => (row.localId === localId ? { ...row, value } : row)));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSave({
      columnName: columnName.trim() || 'Scaling Die',
      scalingType,
      snippetPlaceholder: snippetPlaceholder.trim() || '{{scalevalue}}',
      rows: rows
        .filter((row) => row.value.trim().length > 0)
        .map((row) => ({ level: row.level, value: row.value.trim() })),
    });
  };

  return (
    <div
      className="mh-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="level-scaling-modal-title"
      onClick={onClose}
    >
      <div
        className="mh-modal mh-scaling-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mh-modal__header">
          <div>
            <p className="mh-hb-card__eyebrow">HOMEBREW FORGE</p>
            <h2 id="level-scaling-modal-title" className="mh-modal__title">
              Level Scaling
            </h2>
          </div>
          <button
            type="button"
            className="mh-modal__close"
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <p className="mh-hb-card__subtitle">
          Define how dice, bonuses, or uses scale as the character levels up.
        </p>

        <form className="mh-scaling-modal__form" onSubmit={handleSubmit}>
          <div className="mh-scaling-modal__top-grid">
            <div className="mh-hb-field">
              <label
                id="scaling-type-label"
                htmlFor="scaling-type-select"
                className="mh-hb-field__label"
              >
                Scaling Type
              </label>
              <HoardDropdown
                id="scaling-type-select"
                labelId="scaling-type-label"
                value={scalingType}
                options={SCALING_TYPE_OPTIONS}
                placeholder="Choose option"
                onChange={setScalingType}
              />
            </div>

            <div className="mh-hb-field">
              <label htmlFor="scaling-snippet-input" className="mh-hb-field__label">
                Snippet Placeholder
              </label>
              <input
                id="scaling-snippet-input"
                type="text"
                className="mh-input"
                value={snippetPlaceholder}
                onChange={(event) => setSnippetPlaceholder(event.target.value)}
                placeholder="{{scalevalue}}"
              />
            </div>
          </div>

          <div className="mh-hb-field">
            <label htmlFor="scaling-column-input" className="mh-hb-field__label">
              Table Column Label
            </label>
            <input
              id="scaling-column-input"
              type="text"
              className="mh-input"
              value={columnName}
              onChange={(event) => setColumnName(event.target.value)}
              placeholder="Scaling Die"
            />
          </div>

          <div className="mh-scaling-modal__rows" aria-label="Level scaling entries">
            {rows.map((row) => (
              <div key={row.localId} className="mh-scaling-modal__row">
                <span className="mh-scaling-modal__level">Level {row.level}</span>
                <input
                  type="text"
                  className="mh-input mh-scaling-modal__val-input"
                  value={row.value}
                  aria-label={`Level ${row.level} value`}
                  onChange={(event) => handleUpdateRowValue(row.localId, event.target.value)}
                />
                <button
                  type="button"
                  className="mh-scaling-modal__remove"
                  aria-label={`Remove level ${row.level}`}
                  onClick={() => handleRemoveRow(row.localId)}
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="mh-scaling-modal__add-row">
            <div className="mh-scaling-modal__add-level">
              <span id="new-scaling-level-label" className="sr-only">
                New scaling level
              </span>
              <HoardDropdown
                id="new-scaling-level-select"
                labelId="new-scaling-level-label"
                value={newLevel}
                options={LEVEL_OPTIONS}
                placeholder="Choose option"
                onChange={setNewLevel}
              />
            </div>
            <input
              type="text"
              className="mh-input"
              value={newValue}
              placeholder="e.g. 1d8 or +2"
              aria-label="New scaling value"
              onChange={(event) => setNewValue(event.target.value)}
            />
            <button
              type="button"
              className="mh-hb-add-btn"
              onClick={handleAddRow}
            >
              + Add Row
            </button>
          </div>

          <div className="mh-scaling-modal__footer">
            <button type="button" className="mh-hb-back-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="mh-hb-primary-btn mh-hb-primary-btn--compact">
              Save Scaling
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

