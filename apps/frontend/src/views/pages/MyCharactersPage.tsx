import { useEffect } from 'react';
import type { UserDto } from '@magpies-hoard/domain';
import { Link } from 'react-router-dom';
import type {
  RosterCardView,
  RosterSnapshot,
  RosterViewModel,
} from '../../viewmodels/rosterViewModel';

export interface MyCharactersPageProps {
  user: UserDto | null;
  authLoading: boolean;
  vm: RosterViewModel;
  state: RosterSnapshot;
  onOpenSignIn: () => void;
}

const BUILDER_ROUTE = '/builder/species';
const SEARCH_LABEL = 'Find a character by name or class';

/** Figma V8 `00b — My Characters` (empty) & `00c — My Characters (Saved)`. */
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

  const isSignedOut = !authLoading && !user;
  const pendingCharacter = state.cards.find((c) => c.id === state.pendingDeleteId) ?? null;

  return (
    <main className="mh-hoard">
      <header className="mh-hoard__header">
        <div>
          <p className="mh-hoard__eyebrow">YOUR PERSONAL HOARD</p>
          <h1 className="mh-hoard__title">My characters</h1>
          <p className="mh-hoard__subtitle">
            Every hero, every possibility. Keep their stories close.
          </p>
        </div>
        <Link to={BUILDER_ROUTE} className="mh-hoard__create">
          {'+  Create character'}
        </Link>
      </header>

      {isSignedOut ? (
        <section className="mh-hoard__state mh-hoard__state--signin" aria-label="Sign in required">
          <D20Emblem />
          <h2 className="mh-hoard__state-title">Sign in to open your hoard</h2>
          <p className="mh-hoard__state-copy">
            Your saved characters and live tabletop sheets stay safely locked to your account.
          </p>
          <button type="button" className="mh-hoard__state-cta" onClick={onOpenSignIn}>
            Sign in to My Characters
            <ArrowRightIcon />
          </button>
        </section>
      ) : (
        <>
          <div className="mh-hoard__toolbar">
            <button
              type="button"
              className="mh-hoard__pill"
              aria-pressed="true"
              onClick={() => vm.clearSearch()}
            >
              All characters <span className="mh-hoard__pill-count">{state.totalCount}</span>
            </button>
            <label className="mh-hoard__search">
              <span className="mh-hoard__search-icon" aria-hidden="true">
                ⌕
              </span>
              <input
                type="search"
                className="mh-hoard__search-input"
                placeholder={SEARCH_LABEL}
                aria-label={SEARCH_LABEL}
                value={state.searchQuery}
                onChange={(event) => vm.setSearchQuery(event.target.value)}
              />
            </label>
          </div>

          <p className="mh-hoard__counter">{`YOUR CHARACTERS  /  ${state.visibleCount}`}</p>

          {state.error && !pendingCharacter && (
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

          {authLoading || (state.isLoading && state.totalCount === 0) ? (
            <section
              className="mh-hoard__state mh-hoard__state--centered"
              aria-label="Loading characters"
              aria-busy="true"
            >
              <p className="mh-hoard__state-copy">Opening your hoard…</p>
            </section>
          ) : state.totalCount === 0 && !state.error ? (
            <section className="mh-hoard__state" aria-label="Empty character hoard">
              <D20Emblem />
              <h2 className="mh-hoard__state-title">Who will you be next?</h2>
              <p className="mh-hoard__state-copy">
                Oh no! It looks like a rogue snuck past our guards and stole your hoard!
              </p>
              <Link to={BUILDER_ROUTE} className="mh-hoard__state-cta">
                Start a new character
                <ArrowRightIcon />
              </Link>
            </section>
          ) : state.visibleCount === 0 ? (
            <section
              className="mh-hoard__state mh-hoard__state--centered"
              aria-label="No matching characters"
            >
              <h2 className="mh-hoard__state-title">No characters match your search</h2>
              <p className="mh-hoard__state-copy">
                Try another name, class, or species, or clear the search to see your whole hoard.
              </p>
              <button
                type="button"
                className="mh-hoard__state-cta"
                onClick={() => vm.clearSearch()}
              >
                Clear search
              </button>
            </section>
          ) : (
            <section className="mh-hoard__grid" aria-label="Saved characters">
              {state.cards.map((card) => (
                <CharacterCard
                  key={card.id}
                  card={card}
                  onDelete={() => vm.requestDelete(card.id)}
                />
              ))}
              <Link to={BUILDER_ROUTE} className="mh-hoard-new">
                <span className="mh-hoard-new__plus" aria-hidden="true">
                  +
                </span>
                <span className="mh-hoard-new__title">Who will you be next?</span>
                <span className="mh-hoard-new__cta">Start a new character</span>
              </Link>
            </section>
          )}
        </>
      )}

      <aside className="mh-hoard__callout">
        <p className="mh-hoard__callout-title">An idea is all you need.</p>
        <p className="mh-hoard__callout-copy">
          The character builder guides you through species, class, background, abilities, and
          equipment. Your next hero is only a few choices away.
        </p>
      </aside>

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

function CharacterCard({ card, onDelete }: { card: RosterCardView; onDelete: () => void }) {
  return (
    <article className="mh-hoard-card">
      <div className="mh-hoard-card__portrait">
        {card.portraitUrl ? (
          <img className="mh-hoard-card__img" src={card.portraitUrl} alt={card.name} />
        ) : (
          <span className="mh-hoard-card__initials" aria-hidden="true">
            {card.initials}
          </span>
        )}
      </div>

      <button
        type="button"
        className="mh-hoard-card__delete"
        aria-label={`Delete ${card.name}`}
        onClick={onDelete}
      >
        <TrashIcon />
      </button>

      <div className="mh-hoard-card__level">
        <span className="mh-hoard-card__level-label">LEVEL</span>
        <span className="mh-hoard-card__level-value">{card.level}</span>
      </div>

      <div className="mh-hoard-card__body">
        <h2 className="mh-hoard-card__name">{card.name}</h2>
        <p className="mh-hoard-card__meta">{card.metaLine}</p>
        <p className="mh-hoard-card__activity">{card.activityLabel}</p>
        <p className="mh-hoard-card__status">
          <span className="mh-hoard-card__status-dot" aria-hidden="true" />
          Ready for adventure
        </p>
        <div className="mh-hoard-card__actions">
          <Link to={card.viewHref} className="mh-hoard-card__btn mh-hoard-card__btn--view">
            View
            <ArrowRightIcon />
          </Link>
          <Link to={card.editHref} className="mh-hoard-card__btn mh-hoard-card__btn--edit">
            <span aria-hidden="true">✎</span>
            Edit
          </Link>
        </div>
      </div>
    </article>
  );
}

/** Golden d20 outline exported from Figma V8 (`Icon: d20`, 52×56). */
function D20Emblem() {
  return (
    <svg
      className="mh-hoard__d20"
      aria-hidden="true"
      width="52"
      height="56"
      viewBox="0 0 52 56"
      fill="none"
    >
      <path
        d="M26 2.33334L49.3334 15.1667V40.8333L26 53.6667L2.66669 40.8333V15.1667L26 2.33334Z"
        strokeWidth="1.51667"
        stroke="#D6AB61"
      />
      <path d="M26 2.33334L40 23.3333H12L26 2.33334Z" strokeWidth="1.16667" stroke="#D6AB61" />
      <path d="M26 53.6667L40 23.3333H12L26 53.6667Z" strokeWidth="1.16667" stroke="#D6AB61" />
      <path d="M2.66669 15.1667L12 23.3333" strokeWidth="1.16667" stroke="#D6AB61" />
      <path d="M49.3333 15.1667L40 23.3333" strokeWidth="1.16667" stroke="#D6AB61" />
      <path d="M2.66669 40.8333L12 23.3333" strokeWidth="1.16667" stroke="#D6AB61" />
      <path d="M49.3333 40.8333L40 23.3333" strokeWidth="1.16667" stroke="#D6AB61" />
    </svg>
  );
}

/** Short bold arrow matching the DM Sans "→" glyph used in Figma V8. */
function ArrowRightIcon() {
  return (
    <svg
      aria-hidden="true"
      width="11"
      height="10"
      viewBox="0 0 11 10"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1 5h9" />
      <path d="M6 1l4 4-4 4" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 7h16" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
      <path d="M9 7V4h6v3" />
    </svg>
  );
}
