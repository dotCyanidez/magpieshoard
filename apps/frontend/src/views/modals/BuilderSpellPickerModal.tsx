import type { SpellDto } from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';

export interface BuilderSpellPickerModalProps {
  isOpen: boolean;
  className: string;
  spellcastingAbility: string;
  previewLevel: number;
  maxSlotLevel: number;
  eligibleSpells: SpellDto[];
  selectedSpellIds: string[];
  onToggleSpell: (spellId: string) => void;
  onClose: () => void;
}

type SpellPickerFilter = 'all' | 'selected' | number;

export function BuilderSpellPickerModal({
  isOpen,
  className,
  spellcastingAbility,
  previewLevel,
  maxSlotLevel,
  eligibleSpells,
  selectedSpellIds,
  onToggleSpell,
  onClose,
}: BuilderSpellPickerModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<SpellPickerFilter>('all');
  const [hoveredSpellId, setHoveredSpellId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const availableLevels = Array.from(new Set(eligibleSpells.map((s) => s.level))).sort(
    (a, b) => a - b,
  );
  const hasCantrips = availableLevels.includes(0);

  const effectiveFilter: SpellPickerFilter =
    typeof activeFilter === 'number' && !availableLevels.includes(activeFilter)
      ? 'all'
      : activeFilter;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredSpells = eligibleSpells.filter((spell) => {
    const matchesFilter =
      effectiveFilter === 'all'
        ? true
        : effectiveFilter === 'selected'
          ? selectedSpellIds.includes(spell.id)
          : spell.level === effectiveFilter;
    if (!matchesFilter) return false;
    if (!normalizedQuery) return true;
    return (
      spell.name.toLowerCase().includes(normalizedQuery) ||
      spell.school.toLowerCase().includes(normalizedQuery) ||
      spell.castingTime.toLowerCase().includes(normalizedQuery) ||
      spell.description.toLowerCase().includes(normalizedQuery)
    );
  });

  const visibleLevels =
    typeof effectiveFilter === 'number'
      ? [effectiveFilter]
      : Array.from(new Set(filteredSpells.map((s) => s.level))).sort((a, b) => a - b);

  const selectedSet = new Set(selectedSpellIds);
  const pickedCantrips = eligibleSpells.filter(
    (s) => s.level === 0 && selectedSet.has(s.id),
  ).length;
  const pickedLeveled = eligibleSpells.filter((s) => s.level > 0 && selectedSet.has(s.id)).length;

  const previewSpell =
    eligibleSpells.find((s) => s.id === hoveredSpellId) ??
    filteredSpells[0] ??
    eligibleSpells[0] ??
    null;

  return (
    <div
      className="mh-modal-backdrop mh-spell-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="builder-spell-modal-title"
      onClick={onClose}
    >
      <div className="mh-spell-modal" onClick={(e) => e.stopPropagation()}>
        <header className="mh-spell-modal__header">
          <div>
            <p className="mh-spell-modal__eyebrow">
              CHAPTER II &nbsp;—&nbsp; SPELLBOOK ({spellcastingAbility})
            </p>
            <h2 id="builder-spell-modal-title" className="mh-spell-modal__title">
              {className} Spells · Level {previewLevel}
            </h2>
          </div>

          <div className="mh-spell-modal__header-right">
            <span className="mh-spell-modal__pill">
              {maxSlotLevel > 0 ? `Unlocks up to Lv ${maxSlotLevel}` : 'Cantrips only'}
            </span>
            <button
              type="button"
              className="mh-modal__close"
              aria-label="Close spell picker"
              onClick={onClose}
            >
              ✕
            </button>
          </div>
        </header>

        <div className="mh-spell-modal__body">
          {/* Left column: Search, Level Filters & Grouped Spell Chips */}
          <div className="mh-spell-modal__browser">
            <input
              type="search"
              className="mh-spell-modal__search"
              aria-label="Filter spells"
              placeholder="Search spells by name, school, or effect..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />

            <div className="mh-spell-modal__tabs" role="group" aria-label="Filter spells by level">
              <button
                type="button"
                className={
                  effectiveFilter === 'all'
                    ? 'mh-spell-modal__tab mh-spell-modal__tab--active'
                    : 'mh-spell-modal__tab'
                }
                onClick={() => setActiveFilter('all')}
              >
                All ({eligibleSpells.length})
              </button>
              {availableLevels.map((lv) => (
                <button
                  key={lv}
                  type="button"
                  className={
                    effectiveFilter === lv
                      ? 'mh-spell-modal__tab mh-spell-modal__tab--active'
                      : 'mh-spell-modal__tab'
                  }
                  onClick={() => setActiveFilter(lv)}
                >
                  {lv === 0 ? 'Cantrips' : `Lv ${lv}`}
                </button>
              ))}
              <button
                type="button"
                className={
                  effectiveFilter === 'selected'
                    ? 'mh-spell-modal__tab mh-spell-modal__tab--active'
                    : 'mh-spell-modal__tab'
                }
                onClick={() => setActiveFilter('selected')}
              >
                Selected ({pickedCantrips + pickedLeveled})
              </button>
            </div>

            <div className="mh-spell-modal__groups">
              {filteredSpells.length === 0 ? (
                <p className="mh-spell-modal__empty">
                  {searchQuery.trim()
                    ? `No spells match "${searchQuery.trim()}" for this filter.`
                    : 'No spells selected yet for this filter.'}
                </p>
              ) : (
                visibleLevels.map((lv) => {
                  const groupSpells = filteredSpells.filter((s) => s.level === lv);
                  if (groupSpells.length === 0) return null;
                  return (
                    <section key={lv} className="mh-spell-modal__group">
                      <h3 className="mh-spell-modal__group-title">
                        {lv === 0 ? 'Cantrips (Level 0)' : `Level ${lv} Spells`}
                      </h3>
                      <ul className="mh-spell-modal__list">
                        {groupSpells.map((spell) => {
                          const active = selectedSet.has(spell.id);
                          const lvLabel = spell.level === 0 ? 'Cantrip' : `Lv ${spell.level}`;
                          return (
                            <li
                              key={spell.id}
                              className={
                                active
                                  ? 'mh-spell-modal__row mh-spell-modal__row--active'
                                  : 'mh-spell-modal__row'
                              }
                              onMouseEnter={() => setHoveredSpellId(spell.id)}
                            >
                              <div className="mh-spell-modal__row-info">
                                <span className="mh-spell-modal__row-name">
                                  {spell.name}{' '}
                                  <span className="mh-spell-modal__row-meta">
                                    · {lvLabel} · {spell.school} · {spell.castingTime}
                                  </span>
                                </span>
                                <span className="mh-spell-modal__row-desc">
                                  {spell.description}
                                </span>
                              </div>
                              <button
                                type="button"
                                className={
                                  active
                                    ? 'mh-spell-modal__select-btn mh-spell-modal__select-btn--active'
                                    : 'mh-spell-modal__select-btn'
                                }
                                aria-pressed={active}
                                onFocus={() => setHoveredSpellId(spell.id)}
                                onClick={() => {
                                  setHoveredSpellId(spell.id);
                                  onToggleSpell(spell.id);
                                }}
                              >
                                {active ? '✓ Selected' : '+ Select'}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  );
                })
              )}
            </div>
          </div>

          {/* Right column: Live Hover Spell Preview + Counters */}
          <aside className="mh-spell-modal__sidebar" aria-label="Spell preview and selection count">
            {previewSpell ? (
              <div className="mh-spell-modal__tip">
                <p className="mh-spell-modal__tip-eyebrow">SPELL DETAILS</p>
                <h3 className="mh-spell-modal__tip-name">{previewSpell.name}</h3>
                <p className="mh-spell-modal__tip-meta">
                  {previewSpell.level === 0 ? 'Cantrip' : `Level ${previewSpell.level}`} ·{' '}
                  {previewSpell.school} · {previewSpell.castingTime} · {previewSpell.range}
                </p>
                <p className="mh-spell-modal__tip-desc">{previewSpell.description}</p>
              </div>
            ) : (
              <div className="mh-spell-modal__tip">
                <p className="mh-spell-modal__tip-eyebrow">SPELL DETAILS</p>
                <p className="mh-spell-modal__tip-desc">
                  Hover or select any spell to inspect its casting time, range, and effect.
                </p>
              </div>
            )}

            <div className="mh-spell-modal__counts">
              {hasCantrips && (
                <div className="mh-spell-modal__count-row">
                  <span>Cantrips picked</span>
                  <strong>{pickedCantrips}</strong>
                </div>
              )}
              <div className="mh-spell-modal__count-row">
                <span>Leveled spells picked</span>
                <strong>{pickedLeveled}</strong>
              </div>
            </div>

            <button type="button" className="mh-btn-primary mh-spell-modal__done" onClick={onClose}>
              Done ({pickedCantrips + pickedLeveled} selected)
            </button>
          </aside>
        </div>
      </div>
    </div>
  );
}
