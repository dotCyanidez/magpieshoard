import type { CodexArticleDto, CodexCategory, RulesLens, UserDto } from '@magpies-hoard/domain';
import { useEffect, useMemo } from 'react';
import type { BuilderSnapshot } from '../../../viewmodels/builderViewModel';
import type { RosterSnapshot, RosterViewModel } from '../../../viewmodels/rosterViewModel';
import type { RulesSnapshot, RulesViewModel } from '../../../viewmodels/rulesViewModel';
import { RulesArchiveHub } from './RulesArchiveHub';
import { RulesContextCard } from './RulesContextCard';
import { RulesSplitCodex } from './RulesSplitCodex';

export interface RulesPageProps {
  user: UserDto | null;
  authLoading: boolean;
  rulesVm: RulesViewModel;
  rulesState: RulesSnapshot;
  rosterVm: RosterViewModel;
  rosterState: RosterSnapshot;
  builderState: BuilderSnapshot;
  onOpenSignIn: () => void;
}

const SUB_TABS: ReadonlyArray<{ id: RulesLens; label: string }> = [
  { id: 'live', label: 'Live View' },
  { id: 'builder', label: 'Character Creation' },
  { id: 'campaign', label: 'Campaign' },
  { id: 'archive', label: 'Archive Hub' },
];

function filterCodexEntries(
  entries: readonly CodexArticleDto[],
  category: CodexCategory | 'All',
  query: string,
): CodexArticleDto[] {
  const normalized = query.trim().toLowerCase();
  return entries.filter((entry) => {
    if (category !== 'All' && entry.category !== category) return false;
    if (normalized) {
      return (
        entry.title.toLowerCase().includes(normalized) ||
        entry.subtitle.toLowerCase().includes(normalized) ||
        entry.description.toLowerCase().includes(normalized)
      );
    }
    return true;
  });
}

export function RulesPage({
  user,
  authLoading,
  rulesVm,
  rulesState,
  rosterVm,
  rosterState,
  builderState,
  onOpenSignIn,
}: RulesPageProps) {
  // Load SRD 5.2 rules catalog once
  useEffect(() => {
    void rulesVm.loadCatalog();
  }, [rulesVm]);

  // Load user's saved character roster when authenticated
  useEffect(() => {
    if (authLoading) return;
    if (user) {
      if (rosterState.characters.length === 0 && !rosterState.isLoading) {
        void rosterVm.loadCharacters();
      }
    } else {
      rulesVm.clearCharacter();
    }
  }, [user, authLoading, rosterVm, rosterState.characters.length, rosterState.isLoading, rulesVm]);

  // Auto-select the first saved character in Live View when available
  useEffect(() => {
    if (!user || rosterState.characters.length === 0) return;
    const firstId = rosterState.characters[0]?.id;
    if (!firstId) return;
    const currentValid = rosterState.characters.some(
      (c) => c.id === rulesState.selectedCharacterId,
    );
    if (!currentValid) {
      void rulesVm.selectCharacter(firstId);
    }
  }, [user, rosterState.characters, rulesState.selectedCharacterId, rulesVm]);

  const archiveData = useMemo(
    () => (rulesState.isLoaded ? rulesVm.resolveArchiveCodex() : null),
    [rulesVm, rulesState.isLoaded, rulesState.catalog],
  );

  const liveCodex = useMemo(
    () => rulesVm.resolveLiveCharacterCodex(rulesState.activeCharacter),
    [rulesVm, rulesState.activeCharacter, rulesState.isLoaded, rulesState.catalog],
  );

  const builderCodex = useMemo(
    () => rulesVm.resolveBuilderDraftCodex(builderState),
    [rulesVm, builderState, rulesState.isLoaded, rulesState.catalog],
  );

  // Pick the active codex bundle for the current lens
  const activeLensData = useMemo(() => {
    if (!archiveData) return null;

    if (rulesState.activeLens === 'live' && liveCodex) {
      return {
        proficiencyChips: liveCodex.proficiencyChips,
        proficiencyArticlesById: liveCodex.proficiencyArticlesById,
        codexEntries: liveCodex.codexEntries,
        tooltips: liveCodex.glossaryTooltipById,
      };
    }

    if (rulesState.activeLens === 'builder' && builderCodex) {
      return {
        proficiencyChips: builderCodex.proficiencyChips,
        proficiencyArticlesById: builderCodex.proficiencyArticlesById,
        codexEntries: builderCodex.codexEntries,
        tooltips: builderCodex.glossaryTooltipById,
      };
    }

    // Fallback (Campaign or unauthenticated/empty character): show core SRD rules & spells
    const fallbackEntries = archiveData.allEntries.filter(
      (e) =>
        (e.category === 'Rules' &&
          e.id !== 'prof-simple-weapons' &&
          e.id !== 'prof-martial-weapons') ||
        e.category === 'Spells',
    );
    return {
      proficiencyChips: [],
      proficiencyArticlesById: {} as Record<string, CodexArticleDto>,
      codexEntries: fallbackEntries,
      tooltips: archiveData.glossaryTooltipById,
    };
  }, [archiveData, rulesState.activeLens, liveCodex, builderCodex]);

  // Compute categories + filtered list + active article
  const isArchiveCodex = rulesState.activeLens === 'archive' && rulesState.archiveMode === 'codex';
  const baseEntries = isArchiveCodex
    ? (archiveData?.allEntries ?? [])
    : (activeLensData?.codexEntries ?? []);

  const availableCategories = useMemo<Array<CodexCategory | 'All'>>(() => {
    const unique = new Set<CodexCategory>();
    for (const entry of baseEntries) {
      if (entry.category !== 'Proficiency') {
        unique.add(entry.category);
      }
    }
    return ['All', ...Array.from(unique)];
  }, [baseEntries]);

  const filteredEntries = useMemo(
    () => filterCodexEntries(baseEntries, rulesState.categoryFilter, rulesState.searchQuery),
    [baseEntries, rulesState.categoryFilter, rulesState.searchQuery],
  );

  const activeArticle = useMemo<CodexArticleDto | null>(() => {
    const targetId = rulesState.selectedEntryId;
    if (targetId) {
      const fromProficiency = activeLensData?.proficiencyArticlesById[targetId];
      if (fromProficiency) return fromProficiency;
      const fromFiltered = filteredEntries.find((e) => e.id === targetId);
      if (fromFiltered) return fromFiltered;
      const fromBase = baseEntries.find((e) => e.id === targetId);
      if (fromBase) return fromBase;
      const fromArchive = archiveData?.allEntries.find((e) => e.id === targetId);
      if (fromArchive) return fromArchive;
    }
    return filteredEntries[0] ?? baseEntries[0] ?? null;
  }, [rulesState.selectedEntryId, activeLensData, filteredEntries, baseEntries, archiveData]);

  // Left card character identity summary
  const leftCardMeta = useMemo(() => {
    if (rulesState.activeLens === 'live' && rulesState.activeCharacter) {
      const c = rulesState.activeCharacter;
      const speciesName =
        rulesState.catalog.species.find((s) => s.id === c.speciesId)?.name ?? c.speciesId;
      const className =
        rulesState.catalog.classes.find((cl) => cl.id === c.classId)?.name ?? c.classId;
      const bgName =
        rulesState.catalog.backgrounds.find((b) => b.id === c.backgroundId)?.name ?? c.backgroundId;
      return {
        name: c.name,
        level: c.level,
        speciesId: c.speciesId,
        subtitle: [speciesName, className, bgName].filter(Boolean).join(' · '),
      };
    }

    if (rulesState.activeLens === 'builder') {
      const sp =
        builderState.selectedSpecies ??
        rulesState.catalog.species.find((s) => s.id === builderState.selectedSpeciesId) ??
        null;
      const cl =
        builderState.selectedClass ??
        rulesState.catalog.classes.find((c) => c.id === builderState.selectedClassId) ??
        null;
      const bg =
        builderState.selectedBackground ??
        rulesState.catalog.backgrounds.find((b) => b.id === builderState.selectedBackgroundId) ??
        null;
      if (!sp && !cl && !bg) {
        return { name: null, level: null, speciesId: null, subtitle: null };
      }
      return {
        name: builderState.characterName.trim() || 'Unnamed Adventurer',
        level: builderState.previewLevel || 1,
        speciesId: sp?.id ?? null,
        subtitle: [sp?.name, cl?.name, bg?.name].filter(Boolean).join(' · ') || 'In progress',
      };
    }

    return { name: null, level: null, speciesId: null, subtitle: null };
  }, [rulesState.activeLens, rulesState.activeCharacter, rulesState.catalog, builderState]);

  const handleSelectEntry = (entryId: string) => {
    // If jumping to a rule not in the currently filtered category, reset category to All
    const inFiltered = filteredEntries.some((e) => e.id === entryId);
    const isProficiency = Boolean(activeLensData?.proficiencyArticlesById[entryId]);
    if (!inFiltered && !isProficiency && rulesState.categoryFilter !== 'All') {
      rulesVm.setCategoryFilter('All');
    }
    rulesVm.selectEntry(entryId);
  };

  return (
    <div className="mh-rules-page">
      {/* Centered Slim Sub-Navigation matching GlobalNav */}
      <nav className="mh-rules-subnav" aria-label="Rules views">
        <div className="mh-rules-subnav__inner" role="tablist">
          {SUB_TABS.map((tab) => {
            const isActive = rulesState.activeLens === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`rules-subtab-${tab.id}`}
                className={
                  isActive
                    ? 'mh-rules-subnav__link mh-rules-subnav__link--active'
                    : 'mh-rules-subnav__link'
                }
                onClick={() => rulesVm.setLens(tab.id)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      <main className="mh-rules-main">
        {rulesState.error && (
          <div className="mh-rules-error" role="alert">
            <span>{rulesState.error}</span>
            <button
              type="button"
              className="mh-rules-error__retry"
              onClick={() => void rulesVm.loadCatalog(true)}
            >
              Retry
            </button>
          </div>
        )}

        {rulesState.isLoading && !rulesState.isLoaded ? (
          <p className="mh-rules-loading">Opening the SRD 5.2 archive…</p>
        ) : rulesState.activeLens === 'archive' ? (
          rulesState.archiveMode === 'hub' ? (
            <RulesArchiveHub
              cards={archiveData?.categoryCards ?? []}
              onSelectCard={(cat, firstId) => rulesVm.openArchiveCategory(cat, firstId)}
              onSubmitSearch={(q) => rulesVm.openArchiveSearch(q)}
            />
          ) : (
            <div className="mh-rules-archive-codex">
              <button
                type="button"
                className="mh-rules-back-link"
                onClick={() => rulesVm.returnToArchiveHub()}
              >
                ← Back to Archive Hub
              </button>
              <div className="mh-rules-codex-frame">
                <RulesSplitCodex
                  entries={filteredEntries}
                  activeArticle={activeArticle}
                  categories={availableCategories}
                  activeCategory={rulesState.categoryFilter}
                  searchQuery={rulesState.searchQuery}
                  glossaryTooltips={archiveData?.glossaryTooltipById ?? {}}
                  onSelectCategory={(cat) => rulesVm.setCategoryFilter(cat)}
                  onSearchChange={(q) => rulesVm.setSearchQuery(q)}
                  onSelectEntry={handleSelectEntry}
                />
              </div>
            </div>
          )
        ) : (
          <div className="mh-rules-split-workspace" data-testid="rules-split-workspace">
            <RulesContextCard
              lens={rulesState.activeLens}
              isAuthenticated={Boolean(user)}
              isLoadingCharacter={rulesState.isLoadingCharacter}
              roster={rosterState.characters}
              selectedCharacterId={rulesState.selectedCharacterId}
              characterName={leftCardMeta.name}
              level={leftCardMeta.level}
              speciesId={leftCardMeta.speciesId}
              subtitle={leftCardMeta.subtitle}
              proficiencyChips={activeLensData?.proficiencyChips ?? []}
              activeEntryId={activeArticle?.id ?? null}
              onSelectCharacter={(id) => void rulesVm.selectCharacter(id)}
              onSelectProficiency={(targetId) => rulesVm.selectEntry(targetId)}
              onOpenSignIn={onOpenSignIn}
            />

            <RulesSplitCodex
              entries={filteredEntries}
              activeArticle={activeArticle}
              categories={availableCategories}
              activeCategory={rulesState.categoryFilter}
              searchQuery={rulesState.searchQuery}
              glossaryTooltips={activeLensData?.tooltips ?? {}}
              onSelectCategory={(cat) => rulesVm.setCategoryFilter(cat)}
              onSearchChange={(q) => rulesVm.setSearchQuery(q)}
              onSelectEntry={handleSelectEntry}
            />
          </div>
        )}
      </main>
    </div>
  );
}
