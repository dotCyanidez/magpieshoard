import { useEffect } from 'react';
import type { ResumeDraftSummary } from '../../viewmodels/builderViewModel.js';

export interface ResumeDraftModalProps {
  isOpen: boolean;
  summary: ResumeDraftSummary | null;
  onContinue: () => void;
  onStartOver: () => void;
}

function formatSavedTime(savedAt: string): string {
  const ts = Date.parse(savedAt);
  if (Number.isNaN(ts)) return 'Saved draft';
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return 'Saved just now';
  if (diffMin < 60) return `Saved ${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Saved ${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `Saved ${diffDays}d ago`;
}

export function ResumeDraftModal({
  isOpen,
  summary,
  onContinue,
  onStartOver,
}: ResumeDraftModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onContinue();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onContinue]);

  if (!isOpen || !summary) {
    return null;
  }

  return (
    <div
      className="mh-modal-backdrop mh-resume-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-draft-modal-title"
    >
      <div className="mh-resume-modal">
        <div className="mh-resume-modal__header">
          <p className="mh-resume-modal__eyebrow">Unfinished Character Draft</p>
          <h2 id="resume-draft-modal-title" className="mh-resume-modal__title">
            Continue where you left off?
          </h2>
        </div>

        <div className="mh-resume-modal__body">
          <p className="mh-resume-modal__copy">
            We found an unsaved character draft in this browser. You can pick up right where you
            stopped, or discard it and start fresh.
          </p>

          <div className="mh-resume-summary">
            <div>
              <p className="mh-resume-summary__name">{summary.name}</p>
              <p className="mh-resume-summary__meta">{summary.metaLine}</p>
            </div>
            <span className="mh-resume-summary__badge">{formatSavedTime(summary.savedAt)}</span>
          </div>

          <div className="mh-resume-modal__actions">
            <button type="button" className="mh-btn-primary mh-resume-btn" onClick={onContinue}>
              Continue where I left off →
            </button>
            <button
              type="button"
              className="mh-btn-secondary mh-resume-btn mh-resume-btn--danger"
              onClick={onStartOver}
            >
              Start over with a blank character
            </button>
          </div>

          <p className="mh-resume-modal__hint">
            Starting over only clears this unsaved draft — your saved characters are untouched.
          </p>
        </div>
      </div>
    </div>
  );
}
