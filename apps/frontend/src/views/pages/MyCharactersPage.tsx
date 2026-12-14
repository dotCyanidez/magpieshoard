import { useEffect } from 'react';
import type { UserDto } from '@magpies-hoard/domain';
import { Link } from 'react-router-dom';
import type { RosterSnapshot, RosterViewModel } from '../../viewmodels/rosterViewModel';

export interface MyCharactersPageProps {
  user: UserDto | null;
  authLoading: boolean;
  vm: RosterViewModel;
  state: RosterSnapshot;
  onOpenSignIn: () => void;
}

export function MyCharactersPage({
  user,
  authLoading,
  vm,
  state,
  onOpenSignIn,
}: MyCharactersPageProps) {
  useEffect(() => {
    if (user) {
      void vm.loadCharacters();
    } else if (!authLoading) {
      vm.reset();
    }
  }, [user, authLoading, vm]);

  if (!authLoading && !user) {
    return (
      <main className="mh-roster-page">
        <section className="mh-roster-empty">
          <div className="mh-roster-emblem" aria-hidden="true">
            d20
          </div>
          <h1 className="mh-roster-empty__title">Sign in to open your hoard</h1>
          <p className="mh-roster-empty__copy">
            Your saved characters and live tabletop sheets stay safely locked to your account.
          </p>
          <button type="button" className="mh-btn mh-btn--gold" onClick={onOpenSignIn}>
            Sign in to My Characters
          </button>
        </section>
      </main>
    );
  }

  const pendingCharacter = state.characters.find((c) => c.id === state.pendingDeleteId) ?? null;

  return (
    <main className="mh-roster-page">
      <div className="mh-roster-header">
        <div>
          <h1 className="mh-roster-header__title">My Characters</h1>
          <p className="mh-roster-header__subtitle">
            Select a hero to open their Live Character Sheet for tabletop play.
          </p>
        </div>
        <Link to="/builder/species" className="mh-btn mh-btn--gold">
          Create a character →
        </Link>
      </div>

      {state.error && (
        <div className="mh-sheet-banner-error" role="alert">
          <span>{state.error}</span>
          <button
            type="button"
            className="mh-btn mh-btn--ghost"
            onClick={() => void vm.loadCharacters()}
          >
            Retry
          </button>
        </div>
      )}

      {state.isLoading && state.characters.length === 0 ? (
        <p className="mh-sheet-loading">Opening your hoard…</p>
      ) : state.characters.length === 0 ? (
        <section className="mh-roster-empty" aria-label="Empty Character Hoard">
          <div className="mh-roster-emblem" aria-hidden="true">
            20
          </div>
          <h2 className="mh-roster-empty__title">Your hoard is empty</h2>
          <p className="mh-roster-empty__copy">
            Oh no! It looks like a rogue snuck past our guards and stole your hoard!
          </p>
          <Link to="/builder/species" className="mh-btn mh-btn--gold">
            Create a character →
          </Link>
        </section>
      ) : (
        <section className="mh-roster-grid" aria-label="Saved Characters">
          {state.characters.map((character) => (
            <article key={character.id} className="mh-roster-card">
              <div className="mh-roster-card__top">
                <div className="mh-roster-card__avatar" aria-hidden="true">
                  {character.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h2 className="mh-roster-card__name">{character.name}</h2>
                  <p className="mh-roster-card__meta">
                    Level {character.level} · {character.speciesName} · {character.className}
                  </p>
                </div>
              </div>

              <div className="mh-roster-card__actions">
                <Link to={`/characters/${character.id}`} className="mh-btn mh-btn--gold">
                  Open Sheet
                </Link>
                <Link
                  to={`/builder/species?edit=${encodeURIComponent(character.id)}`}
                  className="mh-btn mh-btn--ghost"
                >
                  Edit
                </Link>
                <button
                  type="button"
                  className="mh-btn mh-btn--danger"
                  onClick={() => vm.requestDelete(character.id)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {pendingCharacter && (
        <div className="mh-modal-backdrop" onClick={() => vm.cancelDelete()}>
          <div
            className="mh-modal mh-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-confirm-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="delete-confirm-title" className="mh-modal__title">
              Delete {pendingCharacter.name}?
            </h2>
            <p className="mh-modal__subtitle">
              This permanently removes <strong>{pendingCharacter.name}</strong> from your hoard.
              This action cannot be undone.
            </p>
            {state.error && (
              <div className="mh-sheet-banner-error" role="alert">
                <span>{state.error}</span>
              </div>
            )}
            <div className="mh-confirm-modal__actions">
              <button
                type="button"
                className="mh-btn mh-btn--ghost"
                onClick={() => vm.cancelDelete()}
              >
                Cancel
              </button>
              <button
                type="button"
                className="mh-btn mh-btn--danger"
                disabled={state.isLoading}
                onClick={() => void vm.confirmDelete()}
              >
                Delete Character
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
