import type {
  ArchiveSection,
  CodexArticleDto,
  CodexCategory,
  OfficialContentCategory,
} from '@magpies-hoard/domain';
import { useEffect, useMemo } from 'react';
import type { RulesSnapshot, RulesViewModel } from '../../../viewmodels/rulesViewModel';
import { RulesArchiveHub } from './RulesArchiveHub';
import { RulesSplitCodex } from './RulesSplitCodex';

export interface RulesPageProps {
  rulesVm: RulesViewModel;
  rulesState: RulesSnapshot;
}

const OFFICIAL_CATEGORIES: readonly OfficialContentCategory[] = [
  'Weapons & Armour',
  'Spells',
  'Classes & Subclasses',
  'Species',
  'Feats & Backgrounds',
  'Monsters',
  'Items',
];

function filterArchiveEntries(
  entries: readonly CodexArticleDto[],
  section: ArchiveSection,
  category: CodexCategory | 'All',
  query: string,
): CodexArticleDto[] {
  const normalized = query.trim().toLowerCase();
  const filtered = entries.filter((entry) => {
    if (category === 'All') {
      if (normalized) {
        return (
          entry.title.toLowerCase().includes(normalized) ||
          entry.subtitle.toLowerCase().includes(normalized) ||
          entry.description.toLowerCase().includes(normalized)
        );
      }
      return section === 'Rules'
        ? entry.archiveSection === 'Rules'
        : entry.archiveSection !== 'Rules';
    }
    if (entry.category !== category) return false;
    if (normalized) {
      return (
        entry.title.toLowerCase().includes(normalized) ||
        entry.subtitle.toLowerCase().includes(normalized) ||
        entry.description.toLowerCase().includes(normalized)
      );
    }
    return true;
  });

  return filtered.sort((a, b) => a.title.localeCompare(b.title));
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
    if (rulesState.activeSection === 'Rules' && rulesState.categoryFilter !== 'All') {
      return [];
    }
    if (rulesState.categoryFilter === 'All') {
      return ['All', 'Rules', ...OFFICIAL_CATEGORIES];
    }
    return [...OFFICIAL_CATEGORIES];
  }, [rulesState.activeSection, rulesState.categoryFilter]);

  const filteredEntries = useMemo(
    () =>
      filterArchiveEntries(
        allEntries,
        rulesState.activeSection,
        rulesState.categoryFilter,
        rulesState.searchQuery,
      ),
    [allEntries, rulesState.activeSection, rulesState.categoryFilter, rulesState.searchQuery],
  );

  const activeArticle = useMemo<CodexArticleDto | null>(() => {
    const targetId = rulesState.selectedEntryId;
    if (targetId) {
      const fromFiltered = filteredEntries.find((e) => e.id === targetId);
      if (fromFiltered) return fromFiltered;
      const fromAll = allEntries.find((e) => e.id === targetId);
      if (fromAll) return fromAll;
    }
    const firstNonSub = filteredEntries.find((e) => !e.isSubclass);
    return firstNonSub ?? filteredEntries[0] ?? allEntries[0] ?? null;
  }, [rulesState.selectedEntryId, filteredEntries, allEntries]);

  const handleSelectEntry = (entryId: string) => {
    const target = allEntries.find((e) => e.id === entryId);
    const inFiltered = filteredEntries.some((e) => e.id === entryId);
    if (!inFiltered && target && target.category !== 'Proficiency') {
      rulesVm.setCategoryFilter(target.category);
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
            onSelectCard={(cat, firstId, section) =>
              rulesVm.openArchiveCategory(cat, firstId, section)
            }
            onSubmitSearch={(q) => rulesVm.openArchiveSearch(q)}
          />
        ) : (
          <div className="mh-rules-archive-codex">
            <div className="mh-archive-codex-bar">
              <button
                type="button"
                className="mh-rules-back-link"
                onClick={() => rulesVm.returnToArchiveHub()}
              >
                ← Back to Archive
              </button>
              <div className="mh-archive-section-tabs" role="tablist" aria-label="Archive sections">
                <button
                  type="button"
                  role="tab"
                  aria-selected={rulesState.activeSection === 'Rules'}
                  className={
                    rulesState.activeSection === 'Rules'
                      ? 'mh-archive-section-tab mh-archive-section-tab--active'
                      : 'mh-archive-section-tab'
                  }
                  onClick={() => rulesVm.setActiveSection('Rules')}
                >
                  Rules
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={rulesState.activeSection === 'Official Content'}
                  className={
                    rulesState.activeSection === 'Official Content'
                      ? 'mh-archive-section-tab mh-archive-section-tab--active'
                      : 'mh-archive-section-tab'
                  }
                  onClick={() => rulesVm.setActiveSection('Official Content')}
                >
                  Official Content
                </button>
              </div>
            </div>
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
