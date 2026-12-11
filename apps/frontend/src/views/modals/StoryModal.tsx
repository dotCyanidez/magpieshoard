import { useEffect, useState } from 'react';

export interface StoryModalProps {
  isOpen: boolean;
  backstory: string;
  onSave: (backstory: string) => void;
  onClose: () => void;
}

export function StoryModal({ isOpen, backstory, onSave, onClose }: StoryModalProps) {
  const [draft, setDraft] = useState(backstory);

  useEffect(() => {
    if (isOpen) setDraft(backstory);
  }, [isOpen, backstory]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  return (
    <div className="mh-modal-backdrop" onClick={onClose}>
      <div
        className="mh-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="story-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mh-modal__header">
          <h2 id="story-modal-title" className="mh-modal__title">
            Tell Us Your Story
          </h2>
          <button
            type="button"
            className="mh-modal__close"
            aria-label="Close dialog"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <label className="mh-field">
          <span className="mh-field__label">Character Backstory (up to 5,000 characters)</span>
          <textarea
            className="mh-field__input mh-textarea"
            rows={7}
            maxLength={5000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Where did your adventurer come from, and what drives them forward?"
          />
        </label>

        <button
          type="button"
          className="mh-btn-primary mh-modal__submit"
          style={{ marginTop: '16px' }}
          onClick={handleSave}
        >
          Save Story
        </button>
      </div>
    </div>
  );
}
