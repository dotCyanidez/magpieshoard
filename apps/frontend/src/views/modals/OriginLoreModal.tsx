export interface OriginLoreModalProps {
  isOpen: boolean;
  backgroundName: string;
  originFeatName: string;
  originLore: string;
  onClose: () => void;
}

export function OriginLoreModal({
  isOpen,
  backgroundName,
  originFeatName,
  originLore,
  onClose,
}: OriginLoreModalProps) {
  if (!isOpen) return null;

  return (
    <div className="mh-modal-backdrop" onClick={onClose}>
      <div
        className="mh-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="origin-lore-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mh-modal__header">
          <h2 id="origin-lore-title" className="mh-modal__title">
            {backgroundName} — Origin Lore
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
        <p className="mh-home__eyebrow">Origin Feat: {originFeatName}</p>
        <p className="mh-panel__lore">{originLore}</p>
        <button
          type="button"
          className="mh-btn-primary mh-modal__submit"
          style={{ marginTop: '20px' }}
          onClick={onClose}
        >
          Close
        </button>
      </div>
    </div>
  );
}
