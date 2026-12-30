import { useEffect, useState, type FormEvent } from 'react';
import type {
  OptionActionDraft,
  TraitAttachment,
} from '../../../viewmodels/speciesCreatorViewModel';
import { SmartScrollBody } from '../../components/SmartScrollBody';
import { ConfigureActionModal } from './ConfigureActionModal';

export interface OptionAttachmentModalProps {
  isOpen: boolean;
  initialAttachment?: TraitAttachment | null;
  onClose: () => void;
  onSaveNew: (label: string, detail: string, actions: OptionActionDraft[]) => void;
  onSaveEdit: (
    attachmentId: string,
    label: string,
    detail: string,
    actions: OptionActionDraft[],
  ) => void;
}

export function OptionAttachmentModal({
  isOpen,
  initialAttachment = null,
  onClose,
  onSaveNew,
  onSaveEdit,
}: OptionAttachmentModalProps) {
  const [step, setStep] = useState<'option' | 'action'>('option');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [actions, setActions] = useState<OptionActionDraft[]>([]);
  const [editingAction, setEditingAction] = useState<OptionActionDraft | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setStep('option');
    setEditingAction(null);
    if (initialAttachment) {
      setName(initialAttachment.label);
      setDescription(initialAttachment.detail);
      setActions(initialAttachment.actions ? initialAttachment.actions.map((a) => ({ ...a })) : []);
    } else {
      setName('');
      setDescription('');
      setActions([]);
    }
  }, [isOpen, initialAttachment]);

  if (!isOpen) {
    return null;
  }

  const isEditingOption = Boolean(initialAttachment);

  const handleOpenAddAction = () => {
    setEditingAction(null);
    setStep('action');
  };

  const handleOpenEditAction = (action: OptionActionDraft) => {
    setEditingAction({ ...action });
    setStep('action');
  };

  const handleRemoveAction = (actionId: string) => {
    setActions((prev) => prev.filter((item) => item.id !== actionId));
  };

  const handleSaveAction = (saved: OptionActionDraft) => {
    setActions((prev) =>
      editingAction ? prev.map((item) => (item.id === saved.id ? saved : item)) : [...prev, saved],
    );
    setEditingAction(null);
    setStep('option');
  };

  const handleSaveOption = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      return;
    }
    if (initialAttachment) {
      onSaveEdit(initialAttachment.id, name, description, actions);
    } else {
      onSaveNew(name, description, actions);
    }
  };

  if (step === 'action') {
    return (
      <ConfigureActionModal
        isOpen
        initialAction={editingAction}
        fallbackName={`Action ${actions.length + 1}`}
        onBack={() => setStep('option')}
        onCloseBackdrop={onClose}
        onSave={handleSaveAction}
      />
    );
  }

  return (
    <div className="mh-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="mh-modal mh-hb-option-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="hb-option-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="mh-hb-card__eyebrow">HOMEBREW FORGE</p>
        <h2 id="hb-option-modal-title" className="mh-hb-option-modal__title">
          {isEditingOption ? 'Edit Option' : 'Add Option'}
        </h2>
        <p className="mh-hb-option-modal__subtitle">
          Define a selectable option and attach custom actions to it.
        </p>

        <form onSubmit={handleSaveOption}>
          <div className="mh-hb-option-modal__grid">
            <div className="mh-hb-form">
              <label className="mh-field" htmlFor="hb-option-name">
                <span className="mh-field__label">Name</span>
                <input
                  id="hb-option-name"
                  type="text"
                  className="mh-input"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Glint Sense"
                  required
                />
              </label>

              <label className="mh-field" htmlFor="hb-option-desc">
                <span className="mh-field__label">Description</span>
                <textarea
                  id="hb-option-desc"
                  className="mh-input mh-textarea mh-hb-option-modal__textarea"
                  rows={8}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Describe what this option grants the player when selected..."
                />
              </label>
            </div>

            <aside
              className="mh-hb-option-actions mh-hb-option-actions--fill"
              aria-label="Option Actions"
            >
              <div className="mh-hb-option-actions__inner">
                <div className="mh-panel__header">
                  <button
                    type="button"
                    className="mh-hb-gold-outline-btn mh-hb-option-actions__add"
                    onClick={handleOpenAddAction}
                  >
                    + Add an Action
                  </button>
                </div>

                <SmartScrollBody>
                  {actions.length === 0 ? (
                    <p className="mh-hb-option-actions__empty">No custom actions attached yet.</p>
                  ) : (
                    <ul className="mh-hb-option-actions__list">
                      {actions.map((action, index) => (
                        <li key={action.id} className="mh-hb-option-actions__item">
                          <span className="mh-hb-option-actions__name">
                            Action {index + 1} — {action.name}
                          </span>
                          <div className="mh-hb-option-actions__btns">
                            <button
                              type="button"
                              className="mh-hb-mini-btn mh-hb-mini-btn--gold"
                              onClick={() => handleOpenEditAction(action)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="mh-hb-mini-btn"
                              onClick={() => handleRemoveAction(action.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </SmartScrollBody>
              </div>
            </aside>
          </div>

          <div className="mh-hb-option-modal__footer">
            <button type="button" className="mh-hb-back-btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="mh-hb-primary-btn mh-hb-primary-btn--compact"
              disabled={!name.trim()}
            >
              {isEditingOption ? 'Save Option →' : 'Next →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
