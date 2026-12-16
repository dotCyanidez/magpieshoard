import type { CodexArticleDto, CodexCategory } from '@magpies-hoard/domain';
import { useEffect, useMemo, useRef, useState } from 'react';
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
  const [expandedClasses, setExpandedClasses] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (readerRef.current) {
      readerRef.current.scrollTop = 0;
    }
  }, [activeArticle?.id]);

  // Auto-expand parent class when a subclass is selected
  useEffect(() => {
    if (activeArticle?.parentClassId) {
      const parentId = activeArticle.parentClassId;
      setExpandedClasses((prev) => (prev[parentId] ? prev : { ...prev, [parentId]: true }));
    }
  }, [activeArticle?.parentClassId]);

  const isClassTreeMode = activeCategory === 'Classes & Subclasses';

  const { topLevelClasses, subclassesByParent } = useMemo(() => {
    if (!isClassTreeMode) {
      return {
        topLevelClasses: [] as CodexArticleDto[],
        subclassesByParent: new Map<string, CodexArticleDto[]>(),
      };
    }
    const classes: CodexArticleDto[] = [];
    const subMap = new Map<string, CodexArticleDto[]>();
    for (const entry of entries) {
      if (entry.isSubclass && entry.parentClassId) {
        const list = subMap.get(entry.parentClassId) ?? [];
        list.push(entry);
        subMap.set(entry.parentClassId, list);
      } else {
        classes.push(entry);
      }
    }
    return { topLevelClasses: classes, subclassesByParent: subMap };
  }, [entries, isClassTreeMode]);

  const toggleClassDropdown = (classId: string) => {
    setExpandedClasses((prev) => ({ ...prev, [classId]: !prev[classId] }));
  };

  const statColumns =
    activeArticle && activeArticle.stats.length >= 4
      ? 4
      : activeArticle && activeArticle.stats.length === 3
        ? 3
        : 2;

  const descriptionParagraphs = activeArticle
    ? activeArticle.description
        .split(/\n\n+/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  return (
    <section className="mh-rules-codex" aria-label="Archive Split Codex">
      <div className="mh-rules-codex__toolbar">
        <input
          type="search"
          aria-label="Search archive"
          placeholder="Search A–Z..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="mh-rules-codex__search"
        />

        {categories.length > 0 && (
          <div className="mh-rules-codex__filters" role="tablist" aria-label="Archive categories">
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
        )}
      </div>

      <div className="mh-rules-codex__split">
        <div className="mh-rules-codex__list" role="listbox" aria-label="Archive entries">
          {entries.length === 0 ? (
            <p className="mh-rules-codex__empty">No matching entries.</p>
          ) : isClassTreeMode ? (
            topLevelClasses.map((cls) => {
              const subs = subclassesByParent.get(cls.id) ?? [];
              const isExpanded = Boolean(expandedClasses[cls.id]);
              const isSelected = activeArticle?.id === cls.id;
              return (
                <div key={cls.id} className="mh-class-tree__group">
                  <div className="mh-class-tree__head">
                    {subs.length > 0 ? (
                      <button
                        type="button"
                        className="mh-class-tree__toggle"
                        aria-expanded={isExpanded}
                        aria-label={`Toggle ${cls.title} subclasses`}
                        onClick={() => toggleClassDropdown(cls.id)}
                      >
                        {isExpanded ? '▾' : '▸'}
                      </button>
                    ) : (
                      <span className="mh-class-tree__spacer" aria-hidden="true" />
                    )}
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      data-testid={`codex-entry-${cls.id}`}
                      className={
                        isSelected
                          ? 'mh-rules-codex__row mh-class-tree__class-btn mh-rules-codex__row--active'
                          : 'mh-rules-codex__row mh-class-tree__class-btn'
                      }
                      onClick={() => onSelectEntry(cls.id)}
                    >
                      <span className="mh-rules-codex__row-title">{cls.title}</span>
                      <span className="mh-rules-codex__row-tag">{cls.tag}</span>
                    </button>
                  </div>
                  {isExpanded &&
                    subs.map((sub) => {
                      const isSubSelected = activeArticle?.id === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          role="option"
                          aria-selected={isSubSelected}
                          data-testid={`codex-entry-${sub.id}`}
                          className={
                            isSubSelected
                              ? 'mh-rules-codex__row mh-class-tree__sub-btn mh-rules-codex__row--active'
                              : 'mh-rules-codex__row mh-class-tree__sub-btn'
                          }
                          onClick={() => onSelectEntry(sub.id)}
                        >
                          <span className="mh-rules-codex__row-title">{sub.title}</span>
                          <span className="mh-rules-codex__row-tag">Subclass</span>
                        </button>
                      );
                    })}
                </div>
              );
            })
          ) : (
            entries
              .filter((e) => !e.isSubclass || searchQuery.trim().length > 0)
              .map((entry) => {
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

        <article ref={readerRef} className="mh-rules-codex__reader" aria-label="Entry details">
          {!activeArticle ? (
            <p className="mh-rules-codex__empty">Select an entry to read.</p>
          ) : (
            <>
              <header className="mh-rules-reader__head">
                {activeArticle.sourceLabel && (
                  <p className="mh-rules-reader__source">Source: {activeArticle.sourceLabel}</p>
                )}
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

              {activeArticle.levelTable && (
                <section className="mh-level-table-section" aria-label="Class level progression">
                  <h2 className="mh-rules-reader__section-title">Level Progression (1–20)</h2>
                  <div className="mh-level-table-wrap">
                    <table className="mh-level-table">
                      <thead>
                        <tr>
                          {activeArticle.levelTable.columns.map((col) => (
                            <th key={col}>{col}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {activeArticle.levelTable.rows.map((row) => (
                          <tr key={row[0]}>
                            {row.map((cell, idx) => (
                              <td key={`${row[0]}-${idx}`}>{cell}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {activeArticle.category === 'Classes & Subclasses' && (
                <h2 className="mh-rules-reader__section-title">Lore</h2>
              )}

              <div className="mh-rules-reader__body">
                {descriptionParagraphs.map((paragraph, idx) => (
                  <p key={idx} className="mh-rules-reader__desc">
                    {paragraph}
                  </p>
                ))}
              </div>

              {activeArticle.higherLevels && (
                <div className="mh-spell-upgrade">
                  <strong>
                    {activeArticle.tag === 'Cantrip'
                      ? 'Cantrip Upgrade. '
                      : 'Using a Higher-Level Spell Slot. '}
                  </strong>
                  {activeArticle.higherLevels}
                </div>
              )}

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
                  {activeArticle.category === 'Classes & Subclasses' && (
                    <h2 className="mh-rules-reader__section-title">
                      {activeArticle.isSubclass ? 'Subclass Features' : 'Class Features'}
                    </h2>
                  )}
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
