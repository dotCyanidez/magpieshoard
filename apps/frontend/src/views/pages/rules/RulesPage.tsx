import type { CodexArticleDto, CodexCategory } from '@magpies-hoard/domain';
import { useEffect, useMemo } from 'react';
import type { RulesSnapshot, RulesViewModel } from '../../../viewmodels/rulesViewModel';
import { RulesArchiveHub } from './RulesArchiveHub';
import { RulesSplitCodex } from './RulesSplitCodex';

export interface RulesPageProps {
  rulesVm: RulesViewModel;
  rulesState: RulesSnapshot;
}

function filterArchiveEntries(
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

export function RulesPage({ rulesVm, rulesState }: RulesPageProps) {
  useEffect(() => {
    void rulesVm.loadCatalog();
  }, [rulesVm]);

  const archiveData = useMemo(
    () => (rulesState.isLoaded ? rulesVm.resolveArchiveCodex() : null),
    [rulesVm, rulesState.isLoaded],
  );

  const allEntries = useMemo(() => archiveData?.allEntries ?? [], [archiveData]);

  const availableCategories = useMemo<Array<CodexCategory | 'All'>>(() => {
    const unique = new Set<CodexCategory>();
    for (const entry of allEntries) {
      if (entry.category !== 'Proficiency') {
        unique.add(entry.category);
      }
    }
    return ['All', ...Array.from(unique)];
  }, [allEntries]);

  const filteredEntries = useMemo(
    () => filterArchiveEntries(allEntries, rulesState.categoryFilter, rulesState.searchQuery),
    [allEntries, rulesState.categoryFilter, rulesState.searchQuery],
  );

  const activeArticle = useMemo<CodexArticleDto | null>(() => {
    const targetId = rulesState.selectedEntryId;
    if (targetId) {
      const fromFiltered = filteredEntries.find((e) => e.id === targetId);
      if (fromFiltered) return fromFiltered;
      const fromAll = allEntries.find((e) => e.id === targetId);
      if (fromAll) return fromAll;
    }
    return filteredEntries[0] ?? allEntries[0] ?? null;
  }, [rulesState.selectedEntryId, filteredEntries, allEntries]);

  const handleSelectEntry = (entryId: string) => {
    const inFiltered = filteredEntries.some((e) => e.id === entryId);
    if (!inFiltered && rulesState.categoryFilter !== 'All') {
      rulesVm.setCategoryFilter('All');
    }
    rulesVm.selectEntry(entryId);
  };

  return (
    <div className="mh-rules-page">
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
        ) : rulesState.archiveMode === 'hub' ? (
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
        )}
      </main>
    </div>
  );
}
