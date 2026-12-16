import {
  RulesCodexResolver,
  type ArchiveSection,
  type CodexCategory,
  type ResolvedArchiveCodex,
  type RulesCatalogBundle,
} from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { ApiClient } from '../models/apiClient.js';
import { RulesModel, type IRulesModel } from '../models/rulesModel.js';
import { sharedCookieConsentViewModel } from './cookieConsentViewModel.js';

type Listener = () => void;

export type ArchiveDisplayMode = 'hub' | 'reader';

export interface RulesSnapshot {
  isLoading: boolean;
  isLoaded: boolean;
  error: string | null;
  archiveMode: ArchiveDisplayMode;
  activeSection: ArchiveSection;
  categoryFilter: CodexCategory | 'All';
  searchQuery: string;
  selectedEntryId: string | null;
  catalog: RulesCatalogBundle;
}

export class RulesViewModel {
  private readonly rulesModel: IRulesModel;
  private readonly resolver: RulesCodexResolver;
  private readonly listeners = new Set<Listener>();

  public isLoading = false;
  public isLoaded = false;
  public error: string | null = null;
  public archiveMode: ArchiveDisplayMode = 'hub';
  public activeSection: ArchiveSection = 'Rules';
  public categoryFilter: CodexCategory | 'All' = 'All';
  public searchQuery = '';
  public selectedEntryId: string | null = null;

  public catalog: RulesCatalogBundle = {
    species: [],
    classes: [],
    backgrounds: [],
    spells: [],
    items: [],
    glossary: [],
    feats: [],
    monsters: [],
  };

  public constructor(
    rulesModel: IRulesModel,
    resolver: RulesCodexResolver = new RulesCodexResolver(),
  ) {
    this.rulesModel = rulesModel;
    this.resolver = resolver;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): RulesSnapshot {
    return {
      isLoading: this.isLoading,
      isLoaded: this.isLoaded,
      error: this.error,
      archiveMode: this.archiveMode,
      activeSection: this.activeSection,
      categoryFilter: this.categoryFilter,
      searchQuery: this.searchQuery,
      selectedEntryId: this.selectedEntryId,
      catalog: this.catalog,
    };
  }

  public async loadCatalog(force = false): Promise<void> {
    if (this.isLoading || (this.isLoaded && !force)) return;
    this.isLoading = true;
    this.error = null;
    this.notify();

    try {
      const [species, classes, backgrounds, spells, items, glossary, feats, monsters] =
        await Promise.all([
          this.rulesModel.getSpecies(),
          this.rulesModel.getClasses(),
          this.rulesModel.getBackgrounds(),
          this.rulesModel.getSpells(),
          this.rulesModel.getItems ? this.rulesModel.getItems() : Promise.resolve([]),
          this.rulesModel.getGlossary ? this.rulesModel.getGlossary() : Promise.resolve([]),
          this.rulesModel.getFeats ? this.rulesModel.getFeats() : Promise.resolve([]),
          this.rulesModel.getMonsters ? this.rulesModel.getMonsters() : Promise.resolve([]),
        ]);

      this.catalog = { species, classes, backgrounds, spells, items, glossary, feats, monsters };
      this.isLoaded = true;
      this.error = null;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to load archive catalog';
    } finally {
      this.isLoading = false;
      this.notify();
    }
  }

  public setActiveSection(section: ArchiveSection): void {
    this.activeSection = section;
    this.searchQuery = '';
    this.selectedEntryId = null;
    this.categoryFilter = section === 'Rules' ? 'Rules' : 'Weapons & Armour';
    this.notify();
  }

  public setCategoryFilter(category: CodexCategory | 'All'): void {
    this.categoryFilter = category;
    this.selectedEntryId = null;
    if (category === 'Rules') {
      this.activeSection = 'Rules';
    } else if (category !== 'All') {
      this.activeSection = 'Official Content';
    }
    this.notify();
  }

  public setSearchQuery(query: string): void {
    this.searchQuery = query;
    this.notify();
  }

  public selectEntry(entryId: string | null): void {
    this.selectedEntryId = entryId;
    this.notify();
  }

  public openArchiveCategory(
    category: CodexCategory | 'All',
    firstEntryId: string | null,
    section?: ArchiveSection,
  ): void {
    this.archiveMode = 'reader';
    this.activeSection = section ?? (category === 'Rules' ? 'Rules' : 'Official Content');
    this.categoryFilter = category;
    this.searchQuery = '';
    this.selectedEntryId = firstEntryId;
    this.notify();
  }

  public openArchiveSearch(query: string): void {
    this.archiveMode = 'reader';
    this.activeSection = 'Official Content';
    this.categoryFilter = 'All';
    this.searchQuery = query;
    this.selectedEntryId = null;
    this.notify();
  }

  public returnToArchiveHub(): void {
    this.archiveMode = 'hub';
    this.searchQuery = '';
    this.categoryFilter = 'All';
    this.selectedEntryId = null;
    this.notify();
  }

  public resolveArchiveCodex(): ResolvedArchiveCodex {
    return this.resolver.resolveArchive(this.catalog);
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

const sharedRulesViewModel = new RulesViewModel(
  new RulesModel(new ApiClient(undefined, sharedCookieConsentViewModel)),
);

export function useRulesViewModel(): { vm: RulesViewModel; state: RulesSnapshot } {
  const [state, setState] = useState<RulesSnapshot>(() => sharedRulesViewModel.getSnapshot());

  useEffect(() => {
    return sharedRulesViewModel.subscribe(() => {
      setState(sharedRulesViewModel.getSnapshot());
    });
  }, []);

  return { vm: sharedRulesViewModel, state };
}
