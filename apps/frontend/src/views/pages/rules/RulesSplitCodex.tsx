import type { CodexArticleDto, CodexCategory } from '@magpies-hoard/domain';
import { useEffect, useRef } from 'react';
import { SeamlessCollapsible } from '../../components/SeamlessCollapsible';

export interface RulesSplitCodexProps {
  entries: readonly CodexArticleDto[];
  activeArticle: CodexArticleDto | null;
  categories: readonly (CodexCategory | 'All')[];
  activeCategory: CodexCategory | 'All';
  searchQuery: string;
  glossaryTooltips: Readonly<Record<string, { title: string; summary: string }>>;
  onSelectCategory: (category: CodexCategory | 'All') => void;
  onSearchChange: (query: string) => void;
  onSelectEntry: (entryId: string) => void;
}

export function RulesSplitCodex({
  entries,
  activeArticle,
  categories,
  activeCategory,
  searchQuery,
  glossaryTooltips,
  onSelectCategory,
  onSearchChange,
  onSelectEntry,
}: RulesSplitCodexProps) {
  const readerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (readerRef.current) {
      readerRef.current.scrollTop = 0;
    }
  }, [activeArticle?.id]);

  const statColumns =
    activeArticle && activeArticle.stats.length >= 4
      ? 4
      : activeArticle && activeArticle.stats.length === 3
        ? 3
        : 2;

  return (
    <section className="mh-rules-codex" aria-label="Rules Split Codex">
      <div className="mh-rules-codex__toolbar">
        <input
          type="search"
          aria-label="Search rules"
          placeholder="Search rules, properties, spells..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="mh-rules-codex__search"
        />

        <div className="mh-rules-codex__filters" role="tablist" aria-label="Rule categories">
          {categories.map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={
                  isActive
                    ? 'mh-rules-filter-pill mh-rules-filter-pill--active'
                    : 'mh-rules-filter-pill'
                }
                onClick={() => onSelectCategory(cat)}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mh-rules-codex__split">
        <div className="mh-rules-codex__list" role="listbox" aria-label="Rule entries">
          {entries.length === 0 ? (
            <p className="mh-rules-codex__empty">No matching rules.</p>
          ) : (
            entries.map((entry) => {
              const isSelected = activeArticle?.id === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  data-testid={`codex-entry-${entry.id}`}
                  className={
                    isSelected
                      ? 'mh-rules-codex__row mh-rules-codex__row--active'
                      : 'mh-rules-codex__row'
                  }
                  onClick={() => onSelectEntry(entry.id)}
                >
                  <span className="mh-rules-codex__row-title">{entry.title}</span>
                  <span className="mh-rules-codex__row-tag">{entry.tag}</span>
                </button>
              );
            })
          )}
        </div>

        <article ref={readerRef} className="mh-rules-codex__reader" aria-label="Rule details">
          {!activeArticle ? (
            <p className="mh-rules-codex__empty">Select a rule or proficiency to read.</p>
          ) : (
            <>
              <header className="mh-rules-reader__head">
                <h1 className="mh-rules-reader__title">{activeArticle.title}</h1>
                <p className="mh-rules-reader__subtitle">{activeArticle.subtitle}</p>
              </header>

              {activeArticle.stats.length > 0 && (
                <div
                  className={`mh-rules-reader__stats mh-rules-reader__stats--cols-${statColumns}`}
                >
                  {activeArticle.stats.map((stat) => (
                    <div key={`${stat.label}-${stat.value}`} className="mh-rules-stat-cell">
                      <span className="mh-rules-stat-cell__label">{stat.label}</span>
                      <span className="mh-rules-stat-cell__value">{stat.value}</span>
                    </div>
                  ))}
                </div>
              )}

              <p className="mh-rules-reader__desc">{activeArticle.description}</p>

              {activeArticle.weaponRows && activeArticle.weaponRows.length > 0 && (
                <div className="mh-rules-weapons-table" aria-label="Proficient weapons">
                  <div className="mh-rules-weapons-table__head">
                    <span>Weapon</span>
                    <span>Damage</span>
                    <span>Properties</span>
                  </div>
                  <div className="mh-rules-weapons-table__body">
                    {activeArticle.weaponRows.map((weapon) => (
                      <div key={weapon.id} className="mh-rules-weapons-table__row">
                        <span className="mh-rules-weapons-table__name">{weapon.name}</span>

                        <span>
                          {weapon.damageTypeEntryId ? (
                            <button
                              type="button"
                              className="mh-rules-inline-link"
                              onClick={() => onSelectEntry(weapon.damageTypeEntryId!)}
                            >
                              {weapon.damageType}
                            </button>
                          ) : (
                            <span className="mh-rules-weapons-table__muted">
                              {weapon.damageType}
                            </span>
                          )}
                        </span>

                        <span className="mh-rules-weapons-table__props">
                          {weapon.properties.length === 0 ? (
                            <span className="mh-rules-weapons-table__muted">—</span>
                          ) : (
                            weapon.properties.map((prop, index) => (
                              <span key={`${weapon.id}-${prop.label}`}>
                                {index > 0 && ', '}
                                {prop.entryId ? (
                                  <button
                                    type="button"
                                    className="mh-rules-inline-link"
                                    onClick={() => onSelectEntry(prop.entryId!)}
                                  >
                                    {prop.label}
                                  </button>
                                ) : (
                                  <span className="mh-rules-weapons-table__muted">
                                    {prop.label}
                                  </span>
                                )}
                              </span>
                            ))
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeArticle.relatedTerms && activeArticle.relatedTerms.length > 0 && (
                <div className="mh-rules-related" aria-label="Related rules">
                  <span className="mh-rules-related__label">Related:</span>
                  {activeArticle.relatedTerms.map((termId) => {
                    const tip = glossaryTooltips[termId];
                    if (!tip) return null;
                    return (
                      <button
                        key={termId}
                        type="button"
                        className="mh-rules-term-chip"
                        title={tip.summary}
                        onClick={() => onSelectEntry(termId)}
                      >
                        {tip.title}
                      </button>
                    );
                  })}
                </div>
              )}

              {activeArticle.collapsibles.length > 0 && (
                <div className="mh-rules-reader__collapsibles">
                  {activeArticle.collapsibles.map((col) => (
                    <SeamlessCollapsible
                      key={`${activeArticle.id}-${col.title}`}
                      title={col.title}
                      summary={col.summary}
                    >
                      <p className="mh-rules-reader__collapsible-text">{col.content}</p>
                    </SeamlessCollapsible>
                  ))}
                </div>
              )}
            </>
          )}
        </article>
      </div>
    </section>
  );
}
