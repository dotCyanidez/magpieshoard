import { useState } from 'react';
import type {
  CharacterSpellsDto,
  ClassDto,
  DerivedCharacterStatsDto,
  SpellDto,
} from '@magpies-hoard/domain';
import type { SpellLevelFilter } from '../../../viewmodels/characterSheetViewModel';
import { GoldHoverTip } from '../../components/GoldHoverTip';

export interface SpellsTabProps {
  level?: number;
  classRules: ClassDto | null;
  derived: DerivedCharacterStatsDto;
  characterSpells: CharacterSpellsDto;
  spellsCatalog: readonly SpellDto[];
  expendedSpellSlots: Record<string, number>;
  spellLevelFilter: SpellLevelFilter;
  disabled?: boolean;
  onSetFilter: (filter: SpellLevelFilter) => void;
  onToggleSpellSlot: (spellLevel: number, slotIndex: number) => void;
  onCastSpell?: (spellLevel: number, slotLevel: number) => void;
  onTogglePreparedSpell: (spellId: string) => void;
  onToggleKnownSpell?: (spellId: string) => void;
}

function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

export function SpellsTab({
  level = 1,
  classRules,
  derived,
  characterSpells,
  spellsCatalog,
  expendedSpellSlots,
  spellLevelFilter,
  disabled = false,
  onSetFilter,
  onToggleSpellSlot,
  onCastSpell,
  onTogglePreparedSpell,
  onToggleKnownSpell,
}: SpellsTabProps) {
  const [manageMode, setManageMode] = useState(false);
  const [manageQuery, setManageQuery] = useState('');
  const [manageFilter, setManageFilter] = useState<'all' | 'prepared' | number>('all');
  const [selectedCastSlots, setSelectedCastSlots] = useState<Record<string, number>>({});

  const catalogById = new Map(spellsCatalog.map((spell) => [spell.id, spell]));
  const knownIds = Array.from(
    new Set([...characterSpells.knownSpellIds, ...characterSpells.preparedSpellIds]),
  );

  const resolvedSpells: SpellDto[] = knownIds.map((id) => {
    const found = catalogById.get(id);
    if (found) return found;
    return {
      id,
      name: id
        .split('-')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' '),
      level: 1,
      school: 'Unknown',
      castingTime: '1 Action',
      range: '—',
      duration: '—',
      components: '—',
      classIds: [],
      description: 'Spell details unavailable in current catalog.',
      source: 'srd-2024',
    };
  });

  const slotLevels = Object.keys(derived.spellSlotsMax)
    .map(Number)
    .sort((a, b) => a - b);

  const spellLevels = Array.from(
    new Set([...resolvedSpells.map((s) => s.level), ...slotLevels]),
  ).sort((a, b) => a - b);

  const leveledFilterOptions = spellLevels.filter((lv) => lv > 0);

  const visibleLevels =
    spellLevelFilter === 'all' ? spellLevels : spellLevels.filter((lv) => lv === spellLevelFilter);

  const maxCastableSpellLevel = slotLevels.length > 0 ? Math.max(...slotLevels) : 0;
  const isSpellcaster = Boolean(classRules?.spellcastingAbility) || slotLevels.length > 0;

  const eligibleCatalogSpells =
    classRules && isSpellcaster
      ? spellsCatalog
          .filter(
            (spell) =>
              knownIds.includes(spell.id) ||
              (spell.classIds.includes(classRules.id) &&
                (spell.level === 0 || spell.level <= maxCastableSpellLevel)),
          )
          .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))
      : [];

  const manageFilterLevels = Array.from(
    new Set(eligibleCatalogSpells.map((s) => s.level).filter((lv) => lv > 0)),
  ).sort((a, b) => a - b);

  const effectiveManageFilter =
    typeof manageFilter === 'number' &&
    manageFilter > 0 &&
    !manageFilterLevels.includes(manageFilter)
      ? 'all'
      : manageFilter;

  const normalizedManageQuery = manageQuery.trim().toLowerCase();
  const filteredManageSpells = eligibleCatalogSpells.filter((spell) => {
    const isPrepared = characterSpells.preparedSpellIds.includes(spell.id);
    const filterMatch =
      effectiveManageFilter === 'all'
        ? true
        : effectiveManageFilter === 'prepared'
          ? isPrepared
          : spell.level === effectiveManageFilter;
    if (!filterMatch) return false;
    if (!normalizedManageQuery) return true;
    return (
      spell.name.toLowerCase().includes(normalizedManageQuery) ||
      spell.school.toLowerCase().includes(normalizedManageQuery) ||
      spell.castingTime.toLowerCase().includes(normalizedManageQuery) ||
      spell.description.toLowerCase().includes(normalizedManageQuery)
    );
  });

  return (
    <div className="mh-tab-panel" role="tabpanel" aria-labelledby="rail-tab-3">
      <div className="mh-spells-header">
        <div className="mh-spells-stats">
          <GoldHoverTip
            tip="Spellcasting Ability — The core attribute that powers your class's magic."
            placement="top"
          >
            <div className="mh-spell-stat">
              <span className="mh-spell-stat__label">Ability</span>
              <span className="mh-spell-stat__value">
                {classRules?.spellcastingAbility ?? 'None'}
              </span>
            </div>
          </GoldHoverTip>
          <GoldHoverTip
            tip="Spell Save DC (8 + Proficiency + Spell Mod) — The target number enemies must roll to resist your spells."
            placement="top"
          >
            <div className="mh-spell-stat">
              <span className="mh-spell-stat__label">Spell Save DC</span>
              <span className="mh-spell-stat__value">{derived.spellSaveDc ?? '—'}</span>
            </div>
          </GoldHoverTip>
          <GoldHoverTip
            tip="Spell Attack Bonus — Add this to a physical d20 roll when casting a spell that makes an attack roll."
            placement="top"
          >
            <div className="mh-spell-stat">
              <span className="mh-spell-stat__label">Spell Attack</span>
              <span className="mh-spell-stat__value">
                {derived.spellAttackBonus !== null ? formatSigned(derived.spellAttackBonus) : '—'}
              </span>
            </div>
          </GoldHoverTip>
        </div>

        <button
          type="button"
          className="mh-btn mh-btn--ghost"
          onClick={() => setManageMode((prev) => !prev)}
        >
          {manageMode ? 'Done' : 'Manage spells'}
        </button>
      </div>

      <div className="mh-spell-filters" role="group" aria-label="Filter spells by level">
        <button
          type="button"
          className={spellLevelFilter === 'all' ? 'mh-pill-btn mh-pill-btn--active' : 'mh-pill-btn'}
          onClick={() => onSetFilter('all')}
        >
          All
        </button>
        <button
          type="button"
          className={spellLevelFilter === 0 ? 'mh-pill-btn mh-pill-btn--active' : 'mh-pill-btn'}
          onClick={() => onSetFilter(0)}
        >
          Cantrips
        </button>
        {leveledFilterOptions.map((lv) => (
          <button
            key={lv}
            type="button"
            className={spellLevelFilter === lv ? 'mh-pill-btn mh-pill-btn--active' : 'mh-pill-btn'}
            onClick={() => onSetFilter(lv)}
          >
            Lv {lv}
          </button>
        ))}
      </div>

      {manageMode && onToggleKnownSpell && (
        <section className="mh-manage-drawer mh-manage-drawer--v8" aria-label="Manage Class Spells">
          {!isSpellcaster ? (
            <p className="mh-empty-note">
              {classRules?.name ?? 'This class'} does not have spellcasting at Level {level}.
            </p>
          ) : (
            <>
              <input
                type="search"
                className="mh-manage-search"
                aria-label="Search spells"
                placeholder="Search spells by name, school, casting time, or effect..."
                value={manageQuery}
                onChange={(e) => setManageQuery(e.target.value)}
              />

              <div className="mh-spell-filters" role="group" aria-label="Filter manage spells">
                <button
                  type="button"
                  className={
                    manageFilter === 'all'
                      ? 'mh-filter-pill mh-filter-pill--active'
                      : 'mh-filter-pill'
                  }
                  onClick={() => setManageFilter('all')}
                >
                  All
                </button>
                <button
                  type="button"
                  className={
                    manageFilter === 0 ? 'mh-filter-pill mh-filter-pill--active' : 'mh-filter-pill'
                  }
                  onClick={() => setManageFilter(0)}
                >
                  Cantrips
                </button>
                {manageFilterLevels.map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    className={
                      manageFilter === lv
                        ? 'mh-filter-pill mh-filter-pill--active'
                        : 'mh-filter-pill'
                    }
                    onClick={() => setManageFilter(lv)}
                  >
                    Lv {lv}
                  </button>
                ))}
                <button
                  type="button"
                  className={
                    manageFilter === 'prepared'
                      ? 'mh-filter-pill mh-filter-pill--active'
                      : 'mh-filter-pill'
                  }
                  onClick={() => setManageFilter('prepared')}
                >
                  Prepared
                </button>
              </div>

              <div className="mh-manage-catalog-box">
                <div className="mh-manage-catalog-head">
                  <span>
                    Showing {filteredManageSpells.length} of {eligibleCatalogSpells.length} spells
                  </span>
                  <span>Toggle Learned / Prepared</span>
                </div>

                {filteredManageSpells.length === 0 ? (
                  <p className="mh-manage-catalog-empty">
                    {manageQuery.trim()
                      ? `No spells match "${manageQuery.trim()}" for this filter.`
                      : 'No spells for this filter.'}
                  </p>
                ) : (
                  <ul className="mh-manage-catalog-list">
                    {filteredManageSpells.map((spell) => {
                      const isKnown = knownIds.includes(spell.id);
                      const isPrepared = characterSpells.preparedSpellIds.includes(spell.id);
                      const lvLabel = spell.level === 0 ? 'Cantrip' : `Lv ${spell.level}`;
                      return (
                        <li key={spell.id} className="mh-manage-catalog-row">
                          <div className="mh-gear-row__info">
                            <span className="mh-gear-row__name">
                              {spell.name}{' '}
                              <span className="mh-gear-row__stat mh-gear-row__stat--gold">
                                · {lvLabel} · {spell.school} · {spell.castingTime}
                              </span>
                            </span>
                            <span className="mh-gear-row__sub">{spell.description}</span>
                          </div>
                          <div className="mh-manage-catalog-actions">
                            <button
                              type="button"
                              className={
                                isKnown
                                  ? 'mh-btn mh-btn--gold-outline mh-btn--compact'
                                  : 'mh-btn mh-btn--ghost mh-btn--compact'
                              }
                              data-testid={`learn-spell-${spell.id}`}
                              disabled={disabled}
                              onClick={() => onToggleKnownSpell(spell.id)}
                            >
                              {isKnown ? '✓ Known' : '+ Learn'}
                            </button>
                            {isKnown && spell.level > 0 && (
                              <button
                                type="button"
                                className={
                                  isPrepared
                                    ? 'mh-btn mh-btn--gold-outline mh-btn--compact'
                                    : 'mh-btn mh-btn--ghost mh-btn--compact'
                                }
                                data-testid={`prepare-spell-${spell.id}`}
                                disabled={disabled}
                                onClick={() => onTogglePreparedSpell(spell.id)}
                              >
                                {isPrepared ? 'Prepared' : 'Prepare'}
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </>
          )}
        </section>
      )}

      {visibleLevels.length === 0 ? (
        <p className="mh-empty-note">No spells available for this filter.</p>
      ) : (
        visibleLevels.map((lv) => {
          const maxSlots = derived.spellSlotsMax[String(lv)] ?? 0;
          const usedSlots = expendedSpellSlots[String(lv)] ?? 0;
          const levelSpells = resolvedSpells.filter((s) => s.level === lv);

          return (
            <section key={lv} className="mh-sheet-block">
              <div className="mh-sheet-block__header">
                <h3 className="mh-sheet-subhead">
                  {lv === 0 ? 'Cantrips (At Will)' : `Level ${lv} Spells`}
                </h3>

                {lv > 0 && maxSlots > 0 && (
                  <div className="mh-slot-pips" aria-label={`Level ${lv} Spell Slots`}>
                    <span className="mh-slot-pips__label">
                      Slots ({Math.max(0, maxSlots - usedSlots)}/{maxSlots})
                    </span>
                    {Array.from({ length: maxSlots }, (_, idx) => {
                      const slotIndex = idx + 1;
                      const expended = usedSlots >= slotIndex;
                      return (
                        <button
                          key={slotIndex}
                          type="button"
                          data-testid={`spell-slot-${lv}-${slotIndex}`}
                          aria-label={`Level ${lv} Spell Slot ${slotIndex}`}
                          aria-pressed={expended}
                          disabled={disabled}
                          className={expended ? 'mh-slot-pip mh-slot-pip--used' : 'mh-slot-pip'}
                          onClick={() => onToggleSpellSlot(lv, slotIndex)}
                        >
                          {expended ? '◆' : '◇'}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {levelSpells.length === 0 ? (
                <p className="mh-empty-note">No Level {lv} spells known or prepared.</p>
              ) : (
                <ul className="mh-spell-list">
                  {levelSpells.map((spell) => {
                    const isPrepared = characterSpells.preparedSpellIds.includes(spell.id);
                    const availableSlotLevels =
                      spell.level > 0
                        ? slotLevels.filter((slotLv) => {
                            if (slotLv < spell.level) return false;
                            const maxForLv = derived.spellSlotsMax[String(slotLv)] ?? 0;
                            const usedForLv = expendedSpellSlots[String(slotLv)] ?? 0;
                            return usedForLv < maxForLv;
                          })
                        : [];
                    const preferredSlot = selectedCastSlots[spell.id];
                    const activeCastSlot =
                      preferredSlot !== undefined && availableSlotLevels.includes(preferredSlot)
                        ? preferredSlot
                        : (availableSlotLevels[0] ?? null);

                    return (
                      <li key={spell.id} className="mh-spell-row">
                        <div className="mh-spell-row__main">
                          <div className="mh-spell-row__title">
                            <strong>{spell.name}</strong>
                            <span className="mh-spell-row__school">{spell.school}</span>
                            {spell.level === 0 ? (
                              <span className="mh-badge-sage">At Will</span>
                            ) : (
                              isPrepared && <span className="mh-badge-sage">Prepared</span>
                            )}
                          </div>
                          <p className="mh-spell-row__meta">
                            {spell.castingTime} · {spell.range} · {spell.duration} ·{' '}
                            {spell.components}
                          </p>
                          <p className="mh-spell-row__desc">{spell.description}</p>
                        </div>

                        <div className="mh-spell-row__actions">
                          {!manageMode && spell.level > 0 && onCastSpell && (
                            <div className="mh-qty-controls">
                              {isPrepared &&
                                availableSlotLevels.length > 1 &&
                                activeCastSlot !== null && (
                                  <select
                                    aria-label={`Slot level for ${spell.name}`}
                                    data-testid={`cast-slot-select-${spell.id}`}
                                    className="mh-spell-slot-select"
                                    value={activeCastSlot}
                                    disabled={disabled}
                                    onChange={(e) =>
                                      setSelectedCastSlots((prev) => ({
                                        ...prev,
                                        [spell.id]: Number(e.target.value),
                                      }))
                                    }
                                  >
                                    {availableSlotLevels.map((slotLv) => (
                                      <option key={slotLv} value={slotLv}>
                                        Lv {slotLv}
                                      </option>
                                    ))}
                                  </select>
                                )}
                              <button
                                type="button"
                                className="mh-btn mh-btn--gold-outline mh-btn--compact"
                                data-testid={`cast-spell-${spell.id}`}
                                aria-label={`Cast ${spell.name}`}
                                title={
                                  !isPrepared
                                    ? 'Prepare this spell in Manage spells before casting.'
                                    : undefined
                                }
                                disabled={disabled || !isPrepared || activeCastSlot === null}
                                onClick={() => {
                                  if (isPrepared && activeCastSlot !== null) {
                                    onCastSpell(spell.level, activeCastSlot);
                                  }
                                }}
                              >
                                {!isPrepared
                                  ? 'Unprepared'
                                  : activeCastSlot === null
                                    ? 'No slots'
                                    : availableSlotLevels.length === 1 &&
                                        activeCastSlot > spell.level
                                      ? `Cast (Lv ${activeCastSlot})`
                                      : 'Cast'}
                              </button>
                            </div>
                          )}

                          {manageMode && !onToggleKnownSpell && (
                            <div className="mh-qty-controls">
                              {spell.level > 0 && (
                                <button
                                  type="button"
                                  className="mh-btn mh-btn--ghost mh-btn--compact"
                                  data-testid={`prepare-spell-${spell.id}`}
                                  disabled={disabled}
                                  onClick={() => onTogglePreparedSpell(spell.id)}
                                >
                                  {isPrepared ? 'Unprepare' : 'Prepare'}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}
