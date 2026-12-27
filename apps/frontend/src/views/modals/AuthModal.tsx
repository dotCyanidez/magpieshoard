import { useEffect, useState, type FormEvent } from 'react';
import type { AuthModalMode, AuthSnapshot } from '../../viewmodels/authViewModel.js';

export interface AuthModalProps {
  state: AuthSnapshot;
  googleOAuthUrl: string;
  cookiesAccepted?: boolean;
  onAcceptCookies?: () => void;
  onClose: () => void;
  onModeChange: (mode: AuthModalMode) => void;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (email: string, password: string, displayName?: string) => Promise<void>;
}

export function AuthModal({
  state,
  googleOAuthUrl,
  cookiesAccepted = true,
  onAcceptCookies,
  onClose,
  onModeChange,
  onLogin,
  onRegister,
}: AuthModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');

  useEffect(() => {
    if (!state.isModalOpen) {
      setPassword('');
    }
  }, [state.isModalOpen]);

  useEffect(() => {
    if (!cookiesAccepted) {
      setEmail('');
      setPassword('');
      setDisplayName('');
    }
  }, [cookiesAccepted]);

  useEffect(() => {
    if (!state.isModalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Backspace') {
        const target = event.target as HTMLElement | null;
        const isEditable =
          target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement ||
          Boolean(target?.isContentEditable);
        if (!isEditable) {
          event.preventDefault();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state.isModalOpen]);

  if (!state.isModalOpen) {
    return null;
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (state.mode === 'register') {
      void onRegister(email, password, displayName || undefined);
    } else {
      void onLogin(email, password);
    }
  };

  return (
    <div
      className="mh-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="mh-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mh-modal__header">
          <h2 id="auth-modal-title" className="mh-modal__title">
            {state.mode === 'register' ? 'Create Your Hoard Account' : 'Sign In to Magpies Hoard'}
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

        {!cookiesAccepted ? (
          <div className="mh-cookie-gate" data-testid="auth-cookie-gate" role="status">
            <h3 className="mh-cookie-gate__title">Cookies are required to sign in</h3>
            <p className="mh-cookie-gate__copy">
              Magpies Hoard does not remember cookies or login information unless you accept
              cookies. Accept cookies to sign in, create an account, or continue with Google.
            </p>
            <button
              type="button"
              className="mh-btn-primary mh-cookie-gate__btn"
              onClick={() => onAcceptCookies?.()}
            >
              Accept cookies
            </button>
          </div>
        ) : (
          <>
            <a href={googleOAuthUrl} className="mh-btn-secondary mh-modal__google">
              Continue with Google
            </a>

            <div className="mh-modal__divider" aria-hidden="true">
              <span>or use email</span>
            </div>

            <div className="mh-modal__tabs" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={state.mode === 'login'}
                className={
                  state.mode === 'login' ? 'mh-modal__tab mh-modal__tab--active' : 'mh-modal__tab'
                }
                onClick={() => onModeChange('login')}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={state.mode === 'register'}
                className={
                  state.mode === 'register'
                    ? 'mh-modal__tab mh-modal__tab--active'
                    : 'mh-modal__tab'
                }
                onClick={() => onModeChange('register')}
              >
                Create Account
              </button>
            </div>

            <form className="mh-modal__form" onSubmit={handleSubmit}>
              {state.mode === 'register' && (
                <label className="mh-field">
                  <span className="mh-field__label">Display Name (optional)</span>
                  <input
                    type="text"
                    className="mh-field__input"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={80}
                    placeholder="e.g. Rowan"
                  />
                </label>
              )}

              <label className="mh-field">
                <span className="mh-field__label">Email</span>
                <input
                  type="email"
                  className="mh-field__input"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="adventurer@example.com"
                />
              </label>

              <label className="mh-field">
                <span className="mh-field__label">Password</span>
                <input
                  type="password"
                  className="mh-field__input"
                  required
                  minLength={state.mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    state.mode === 'register' ? 'At least 8 characters' : 'Your password'
                  }
                />
              </label>

              {state.error && (
                <p className="mh-modal__error" role="alert">
                  {state.error}
                </p>
              )}

              <button
                type="submit"
                className="mh-btn-primary mh-modal__submit"
                disabled={state.isLoading}
              >
                {state.isLoading
                  ? 'Working...'
                  : state.mode === 'register'
                    ? 'Create Account'
                    : 'Sign In'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
