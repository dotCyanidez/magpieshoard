import type { HomebrewEntryDto, HomebrewType, UserDto } from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { HomebrewTypeCounts, HomebrewTypeFilter } from '../../../viewmodels/homebrewViewModel';

export interface MyHomebrewPageProps {
  user?: UserDto | null;
  items: HomebrewEntryDto[];
  filteredItems: HomebrewEntryDto[];
  typeCounts: HomebrewTypeCounts;
  activeTypeFilter: HomebrewTypeFilter;
  searchQuery: string;
  isLoading: boolean;
  deletingId: string | null;
  error: string | null;
  onLoadHomebrew: () => void;
  onTypeFilterChange: (filter: HomebrewTypeFilter) => void;
  onSearchChange: (query: string) => void;
  onDeleteHomebrew: (id: string) => Promise<boolean> | void;
  onOpenSignIn?: () => void;
}

const TYPE_BADGE_LABELS: Record<HomebrewType, string> = {
  species: 'SPECIES',
  class: 'FULL CLASS',
  subclass: 'SUBCLASS',
  background: 'BACKGROUND',
  item: 'MAGIC ITEM',
  feat: 'FEAT',
};

const VAULT_FILTER_PILLS: ReadonlyArray<{
  filter: HomebrewTypeFilter;
  label: string;
  optional?: boolean;
}> = [
  { filter: 'all', label: 'All' },
  { filter: 'species', label: 'Species' },
  { filter: 'class', label: 'Classes' },
  { filter: 'subclass', label: 'Subclasses' },
  { filter: 'background', label: 'Backgrounds', optional: true },
  { filter: 'item', label: 'Items' },
  { filter: 'feat', label: 'Feats' },
];

function formatVaultMetadata(entry: HomebrewEntryDto): string {
  const payload = entry.payload ?? {};

  switch (entry.type) {
    case 'species': {
      const parts: string[] = [];
      if (typeof payload.size === 'string' && payload.size.trim()) {
        parts.push(payload.size.trim());
      }
      if (typeof payload.speedFt === 'number' && payload.speedFt > 0) {
        parts.push(`${payload.speedFt} ft`);
      }
      if (Array.isArray(payload.traits)) {
        const count = payload.traits.length;
        parts.push(`${count} ${count === 1 ? 'Trait' : 'Traits'}`);
      }
      return parts.length > 0 ? parts.join(' · ') : 'Custom Species Lineage';
    }

    case 'class': {
      const parts: string[] = [];
      if (typeof payload.hitDie === 'number' && payload.hitDie > 0) {
        parts.push(`d${payload.hitDie} Hit Die`);
      } else if (typeof payload.hitDie === 'string' && payload.hitDie.trim()) {
        const normalizedDie = payload.hitDie.trim().toLowerCase().startsWith('d')
          ? payload.hitDie.trim()
          : `d${payload.hitDie.trim()}`;
        parts.push(`${normalizedDie} Hit Die`);
      }
      const casterLabel =
        typeof payload.casterType === 'string' && payload.casterType.trim()
          ? payload.casterType.trim()
          : typeof payload.spellcasting === 'string' && payload.spellcasting.trim()
            ? payload.spellcasting.trim()
            : '';
      if (casterLabel) {
        parts.push(casterLabel);
      }
      if (Array.isArray(payload.primaryAbilities) && payload.primaryAbilities.length > 0) {
        parts.push(payload.primaryAbilities.join(' / '));
      } else if (typeof payload.keyStats === 'string' && payload.keyStats.trim()) {
        parts.push(payload.keyStats.trim());
      }
      return parts.length > 0 ? parts.join(' · ') : 'L1–20 Custom Class';
    }

    case 'subclass': {
      const parts: string[] = [];
      const parent =
        typeof payload.parentClass === 'string'
          ? payload.parentClass
          : typeof payload.parentClassName === 'string'
            ? payload.parentClassName
            : '';
      if (parent.trim()) {
        parts.push(parent.trim());
      }
      if (Array.isArray(payload.featureLevels) && payload.featureLevels.length > 0) {
        parts.push(`Lv ${payload.featureLevels.join(', ')}`);
      }
      return parts.length > 0 ? parts.join(' · ') : 'Custom Subclass Archetype';
    }

    case 'background': {
      const parts: string[] = [];
      if (typeof payload.originFeat === 'string' && payload.originFeat.trim()) {
        parts.push(`Origin Feat: ${payload.originFeat.trim()}`);
      }
      if (Array.isArray(payload.skills) && payload.skills.length > 0) {
        parts.push(`${payload.skills.length} Skills`);
      }
      return parts.length > 0 ? parts.join(' · ') : '2024 Custom Origin';
    }

    case 'item': {
      const parts: string[] = [];
      const rarity =
        typeof payload.rarity === 'string' && payload.rarity.trim()
          ? payload.rarity.trim().charAt(0).toUpperCase() + payload.rarity.trim().slice(1)
          : '';
      const itemType =
        typeof payload.itemType === 'string' && payload.itemType.trim()
          ? payload.itemType.trim()
          : 'Magic Item';
      if (rarity) {
        parts.push(`${rarity} ${itemType}`);
      } else {
        parts.push(itemType);
      }
      if (payload.requiresAttunement === true) {
        parts.push('Attunement');
      }
      if (typeof payload.charges === 'number' && payload.charges > 0) {
        parts.push(`${payload.charges} Charges`);
      }
      return parts.join(' · ');
    }

    case 'feat': {
      const parts: string[] = [];
      if (typeof payload.minLevel === 'number' && payload.minLevel > 0) {
        parts.push(`Level ${payload.minLevel}+`);
      } else if (typeof payload.category === 'string' && payload.category.trim()) {
        parts.push(`${payload.category.trim()} Feat`);
      }
      if (Array.isArray(payload.options) && payload.options.length > 0) {
        const count = payload.options.length;
        parts.push(`${count} ${count === 1 ? 'Option' : 'Options'}`);
      }
      if (Array.isArray(payload.spells) && payload.spells.length > 0) {
        const count = payload.spells.length;
        parts.push(`${count} ${count === 1 ? 'Spell' : 'Spells'}`);
      }
      return parts.length > 0 ? parts.join(' · ') : 'Custom Feat';
    }
  }
}

export function MyHomebrewPage({
  user = null,
  items,
  filteredItems,
  typeCounts,
  activeTypeFilter,
  searchQuery,
  isLoading,
  deletingId,
  error,
  onLoadHomebrew,
  onTypeFilterChange,
  onSearchChange,
  onDeleteHomebrew,
  onOpenSignIn,
}: MyHomebrewPageProps) {
  const [pendingDelete, setPendingDelete] = useState<HomebrewEntryDto | null>(null);

  useEffect(() => {
    onLoadHomebrew();
  }, [onLoadHomebrew, user]);

  const totalCount = items.length;
  const visibleCount = filteredItems.length;
  const hasSavedItems = totalCount > 0;
  const isAuthError = Boolean(!user && error && /not authenticated|unauthorized|401/i.test(error));

  const handleConfirmDelete = async () => {
    if (!pendingDelete) {
      return;
    }
    const targetId = pendingDelete.id;
    await onDeleteHomebrew(targetId);
    setPendingDelete(null);
  };

  const handleClearFilters = () => {
    onTypeFilterChange('all');
    onSearchChange('');
  };

  return (
    <main className="mh-homebrew">
      <header className="mh-homebrew__header">
        <div>
          <p className="mh-homebrew__eyebrow">YOUR HOMEBREW FORGE</p>
          <h1 className="mh-homebrew__title">My homebrew</h1>
          <p className="mh-homebrew__subtitle">
            Every custom lineage, class, relic, and feat. Keep your creations close.
          </p>
        </div>

        <Link to="/homebrew/new" className="mh-homebrew__cta">
          + Create homebrew
        </Link>
      </header>

      {hasSavedItems ? (
        <section
          className="mh-homebrew__toolbar mh-homebrew__toolbar--vault"
          aria-label="Filter and search homebrew"
        >
          <div className="mh-vault__pills" role="group" aria-label="Filter by homebrew category">
            {VAULT_FILTER_PILLS.map((pill) => {
              const count = pill.filter === 'all' ? totalCount : typeCounts[pill.filter];
              if (pill.optional && count === 0) {
                return null;
              }
              const isActive = activeTypeFilter === pill.filter;
              return (
                <button
                  key={pill.filter}
                  type="button"
                  className={
                    isActive
                      ? 'mh-vault__filter-pill mh-vault__filter-pill--active'
                      : 'mh-vault__filter-pill'
                  }
                  aria-pressed={isActive}
                  onClick={() => onTypeFilterChange(pill.filter)}
                >
                  <span>{pill.label}</span>
                  <span className="mh-homebrew__filter-count">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="mh-homebrew__search mh-homebrew__search--vault">
            <span className="mh-homebrew__search-icon" aria-hidden="true">
              ⌕
            </span>
            <input
              type="search"
              className="mh-homebrew__search-input"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Find homebrew by name, tag, or class..."
              aria-label="Find homebrew by name, tag, or class"
            />
          </div>
        </section>
      ) : (
        <section className="mh-homebrew__toolbar" aria-label="Filter and search homebrew">
          <button
            type="button"
            className={
              activeTypeFilter === 'all'
                ? 'mh-homebrew__filter-pill mh-homebrew__filter-pill--active'
                : 'mh-homebrew__filter-pill'
            }
            onClick={() => onTypeFilterChange('all')}
          >
            <span>All creations</span>
            <span className="mh-homebrew__filter-count">{totalCount}</span>
          </button>

          <div className="mh-homebrew__search">
            <span className="mh-homebrew__search-icon" aria-hidden="true">
              ⌕
            </span>
            <input
              type="search"
              className="mh-homebrew__search-input"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Find homebrew by name or type"
              aria-label="Find homebrew by name or type"
            />
          </div>
        </section>
      )}

      {isAuthError ? (
        <section className="mh-homebrew__empty-card" aria-label="Sign in required">
          <h2 className="mh-homebrew__empty-title">Sign in to open your homebrew vault</h2>
          <p className="mh-homebrew__empty-body">
            Your private homebrew creations stay safely tied to your account.
          </p>
          {onOpenSignIn ? (
            <button type="button" className="mh-homebrew__empty-cta" onClick={onOpenSignIn}>
              Sign in to My Homebrew →
            </button>
          ) : null}
        </section>
      ) : (
        <>
          {error ? (
            <p className="mh-modal__error mh-vault__error" role="alert">
              {error}
            </p>
          ) : null}

          <p className="mh-homebrew__counter">YOUR CREATIONS &nbsp;/&nbsp; {visibleCount}</p>

          {!hasSavedItems ? (
            <>
              <section
                className="mh-homebrew__empty-card"
                aria-label="Empty homebrew vault"
                aria-busy={isLoading}
              >
                <div className="mh-homebrew__emblem">
                  <img
                    src="/assets/golden-d20-emblem.svg"
                    alt="Golden d20 emblem"
                    width={64}
                    height={64}
                  />
                </div>

                <h2 className="mh-homebrew__empty-title">What will you forge next?</h2>

                <p className="mh-homebrew__empty-body">
                  Oh no! Your homebrew vault is empty — forge your first species, class, subclass,
                  item, or feat step by step.
                </p>

                <Link to="/homebrew/new" className="mh-homebrew__empty-cta">
                  Start a new homebrew →
                </Link>
              </section>

              <aside className="mh-homebrew__tip-banner" aria-label="Homebrew guidance">
                <p className="mh-homebrew__tip-title">An idea is all you need.</p>
                <p className="mh-homebrew__tip-body">
                  Start from scratch or copy an official SRD 5.2 template — every homebrew creation
                  plugs cleanly into your character sheets without digital dice.
                </p>
              </aside>
            </>
          ) : filteredItems.length === 0 ? (
            <section className="mh-vault__no-matches" aria-label="No matching homebrew creations">
              <h2 className="mh-vault__no-matches-title">
                No creations match your current filters
              </h2>
              <p className="mh-vault__no-matches-body">
                Try clearing your search or switching back to all categories to view your saved
                vault.
              </p>
              <button type="button" className="mh-vault__clear-btn" onClick={handleClearFilters}>
                Clear filters
              </button>
            </section>
          ) : (
            <section
              className="mh-vault__grid"
              aria-label="Saved homebrew creations"
              aria-busy={isLoading}
            >
              {filteredItems.map((entry) => {
                const isDeleting = deletingId === entry.id;
                const summaryText =
                  (entry.shortDescription ?? '').trim() || entry.description.trim();

                return (
                  <article key={entry.id} className="mh-vault-card">
                    <div className="mh-vault-card__top">
                      <span className="mh-vault-card__badge">{TYPE_BADGE_LABELS[entry.type]}</span>
                      <span className="mh-vault-card__status">● Active in Builder</span>
                    </div>

                    <h2 className="mh-vault-card__title">{entry.name}</h2>

                    <p className="mh-vault-card__meta">{formatVaultMetadata(entry)}</p>

                    <p className="mh-vault-card__desc">{summaryText}</p>

                    <div className="mh-vault-card__actions">
                      <Link
                        to={`/homebrew/${entry.id}`}
                        className="mh-vault-card__btn mh-vault-card__btn--view"
                      >
                        View ↗
                      </Link>
                      <Link
                        to={`/homebrew/${entry.id}?edit=1`}
                        className="mh-vault-card__btn mh-vault-card__btn--secondary"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        className="mh-vault-card__btn mh-vault-card__btn--secondary"
                        disabled={isDeleting}
                        onClick={() => setPendingDelete(entry)}
                      >
                        {isDeleting ? 'Deleting…' : 'Delete'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </>
      )}

      {pendingDelete && (
        <div
          className="mh-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vault-delete-title"
          onClick={() => setPendingDelete(null)}
        >
          <div className="mh-modal mh-vault-confirm" onClick={(event) => event.stopPropagation()}>
            <div className="mh-modal__header">
              <h2 id="vault-delete-title" className="mh-modal__title">
                Delete homebrew creation?
              </h2>
              <button
                type="button"
                className="mh-modal__close"
                aria-label="Close"
                onClick={() => setPendingDelete(null)}
              >
                ×
              </button>
            </div>
            <p className="mh-vault-confirm__body">
              Remove <strong>{pendingDelete.name}</strong> from your homebrew vault? This action
              cannot be undone.
            </p>
            <div className="mh-vault-confirm__actions">
              <button
                type="button"
                className="mh-hb-back-btn"
                onClick={() => setPendingDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="mh-vault-confirm__delete-btn"
                disabled={deletingId === pendingDelete.id}
                onClick={() => void handleConfirmDelete()}
              >
                {deletingId === pendingDelete.id ? 'Deleting…' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
