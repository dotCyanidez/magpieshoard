import { useEffect, useRef } from 'react';
import type { CookieConsentSnapshot } from '../../viewmodels/cookieConsentViewModel.js';

export interface CookieConsentModalProps {
  state: CookieConsentSnapshot;
  onAccept: () => void;
  onDecline: () => void;
  onClose: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function CookieConsentModal({
  state,
  onAccept,
  onDecline,
  onClose,
}: CookieConsentModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const canDismissRef = useRef(state.canDismiss);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    canDismissRef.current = state.canDismiss;
    onCloseRef.current = onClose;
  }, [state.canDismiss, onClose]);

  useEffect(() => {
    if (!state.isModalOpen) {
      return;
    }

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialogEl = dialogRef.current;

    if (dialogEl) {
      const focusables = dialogEl.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      const firstFocusable = focusables[0];
      if (firstFocusable) {
        firstFocusable.focus();
      } else {
        dialogEl.focus();
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (canDismissRef.current) {
          onCloseRef.current();
        }
        return;
      }

      if (event.key === 'Tab' && dialogEl) {
        const focusables = Array.from(dialogEl.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
        if (focusables.length === 0) {
          event.preventDefault();
          dialogEl.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (!first || !last) {
          return;
        }
        if (event.shiftKey) {
          if (active === first || !dialogEl.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !dialogEl.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      if (
        previouslyFocused &&
        previouslyFocused !== document.body &&
        previouslyFocused.isConnected
      ) {
        previouslyFocused.focus();
      }
    };
  }, [state.isModalOpen]);

  if (!state.isModalOpen) {
    return null;
  }

  const handleBackdropClick = () => {
    if (state.canDismiss) {
      onClose();
    }
  };

  const currentStatusLabel = state.status === 'accepted' ? 'Accepted' : 'Declined (this session)';

  return (
    <div
      className="mh-modal-backdrop mh-cookie-backdrop"
      data-testid="cookie-consent-backdrop"
      onClick={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        className="mh-modal mh-cookie-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cookie-consent-title"
        data-testid="cookie-consent-modal"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mh-cookie-modal__header">
          <div>
            <p className="mh-cookie-modal__eyebrow">PRIVACY &amp; COOKIES</p>
            <h2 id="cookie-consent-title" className="mh-cookie-modal__title">
              Cookie preferences
            </h2>
          </div>
          {state.canDismiss && (
            <button
              type="button"
              className="mh-modal__close"
              aria-label="Close cookie settings"
              onClick={onClose}
            >
              ✕
            </button>
          )}
        </div>

        {state.hasDecided && (
          <div className="mh-cookie-modal__status">
            <span className="mh-cookie-modal__status-label">Current choice:</span>
            <span
              className={
                state.hasAcceptedCookies
                  ? 'mh-cookie-modal__badge mh-cookie-modal__badge--accepted'
                  : 'mh-cookie-modal__badge'
              }
            >
              {currentStatusLabel}
            </span>
          </div>
        )}

        <p className="mh-cookie-modal__copy">
          Magpies Hoard uses cookies solely to sign you in and remember your account session. We do
          not use advertising or third-party tracking cookies.
        </p>

        <p className="mh-cookie-modal__copy">
          If you decline cookies, no cookies or login information will be remembered, and signing
          in, creating an account, or continuing with Google will stay disabled. You can still
          browse the Rules and build unsaved characters locally.
        </p>

        <div className="mh-cookie-modal__actions">
          <button type="button" className="mh-btn-primary mh-cookie-modal__btn" onClick={onAccept}>
            Accept cookies
          </button>
          <button
            type="button"
            className="mh-btn-secondary mh-cookie-modal__btn"
            onClick={onDecline}
          >
            Decline cookies
          </button>
        </div>

        <p className="mh-cookie-modal__hint">
          You can change or revoke your choice at any time from Cookie settings in the footer.
        </p>
      </div>
    </div>
  );
}
