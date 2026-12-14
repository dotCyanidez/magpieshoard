import type { CreateHomebrewRequest, HomebrewEntryDto, HomebrewType } from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import {
  HomebrewModel,
  type IDeleteHomebrewModel,
  type IHomebrewModel,
  type IWriteHomebrewModel,
} from '../models/homebrewModel.js';

export type HomebrewTypeFilter = HomebrewType | 'all';

export type HomebrewTypeCounts = Record<HomebrewType, number>;

export interface HomebrewBlueprint {
  readonly number: string;
  readonly type: HomebrewType;
  readonly badge: string;
  readonly title: string;
  readonly description: string;
  readonly ctaLabel: string;
  readonly creatorRoute: string;
}

export const HOMEBREW_CREATION_BLUEPRINTS: readonly HomebrewBlueprint[] = [
  {
    number: '01',
    type: 'species',
    badge: 'Lineage & Traits',
    title: 'Species',
    description:
      'Define size, speed, creature type, and custom Species Traits with Modifiers, Options, Actions, and Spells.',
    ctaLabel: 'Create Species →',
    creatorRoute: '/homebrew/new/species',
  },
  {
    number: '02',
    type: 'class',
    badge: 'L1–20 Chassis ★',
    title: 'Full Class',
    description:
      'Build an entire custom 1–20 class with Hit Die, Typical Key Stats, Saving Throws, Spellcasting, and progression.',
    ctaLabel: 'Create Full Class →',
    creatorRoute: '/homebrew/new/class',
  },
  {
    number: '03',
    type: 'subclass',
    badge: 'L3+ Archetype',
    title: 'Subclass',
    description:
      'Attach a custom archetype to any SRD 5.2 class with auto-mapped 2024 subclass level gaps.',
    ctaLabel: 'Create Subclass →',
    creatorRoute: '/homebrew/new/subclass',
  },
  {
    number: '04',
    type: 'background',
    badge: 'Origin & Story',
    title: 'Background',
    description:
      'Craft a 2024 Origin with ability bonus choices, skill & tool proficiencies, Origin Feat, and starting gear.',
    ctaLabel: 'Create Background →',
    creatorRoute: '/homebrew/new/background',
  },
  {
    number: '05',
    type: 'item',
    badge: 'Gear & Relics',
    title: 'Magic Item',
    description:
      'Forge custom weapons, armor, or wondrous items with base item inheritance, rarity, attunement, and charges.',
    ctaLabel: 'Create Magic Item →',
    creatorRoute: '/homebrew/new/item',
  },
  {
    number: '06',
    type: 'feat',
    badge: 'Origin & General',
    title: 'Feat',
    description:
      'Create Origin, General, Fighting Style, or Epic Boon feats with prerequisites, options, spells, and actions.',
    ctaLabel: 'Create Feat →',
    creatorRoute: '/homebrew/new/feat',
  },
];

type Listener = () => void;

export interface HomebrewSnapshot {
  items: HomebrewEntryDto[];
  filteredItems: HomebrewEntryDto[];
  typeCounts: HomebrewTypeCounts;
  activeTypeFilter: HomebrewTypeFilter;
  searchQuery: string;
  isLoading: boolean;
  isSaving: boolean;
  deletingId: string | null;
  error: string | null;
  blueprints: readonly HomebrewBlueprint[];
  selectedCreationType: HomebrewType | null;
  selectedEntry: HomebrewEntryDto | null;
}

export class HomebrewViewModel {
  private readonly homebrewModel: IHomebrewModel;
  private readonly deleteModel?: IDeleteHomebrewModel;
  private readonly writeModel?: IWriteHomebrewModel;
  private readonly listeners = new Set<Listener>();
  private loadRequestSeq = 0;

  public readonly blueprints: readonly HomebrewBlueprint[] = HOMEBREW_CREATION_BLUEPRINTS;
  public items: HomebrewEntryDto[] = [];
  public activeTypeFilter: HomebrewTypeFilter = 'all';
  public searchQuery = '';
  public isLoading = false;
  public isSaving = false;
  public deletingId: string | null = null;
  public error: string | null = null;
  public selectedCreationType: HomebrewType | null = null;
  public selectedEntry: HomebrewEntryDto | null = null;

  public constructor(
    homebrewModel: IHomebrewModel,
    deleteModel?: IDeleteHomebrewModel,
    writeModel?: IWriteHomebrewModel,
  ) {
    this.homebrewModel = homebrewModel;
    this.deleteModel =
      deleteModel ??
      (typeof (homebrewModel as Partial<IDeleteHomebrewModel>).delete === 'function'
        ? (homebrewModel as IHomebrewModel & IDeleteHomebrewModel)
        : undefined);
    this.writeModel =
      writeModel ??
      (typeof (homebrewModel as Partial<IWriteHomebrewModel>).create === 'function'
        ? (homebrewModel as IHomebrewModel & IWriteHomebrewModel)
        : undefined);
  }

  public get typeCounts(): HomebrewTypeCounts {
    const counts: HomebrewTypeCounts = {
      species: 0,
      class: 0,
      subclass: 0,
      background: 0,
      item: 0,
      feat: 0,
    };

    for (const entry of this.items) {
      counts[entry.type] += 1;
    }

    return counts;
  }

  public get filteredItems(): HomebrewEntryDto[] {
    const normalizedQuery = this.searchQuery.trim().toLowerCase();

    return this.items.filter((entry) => {
      if (this.activeTypeFilter !== 'all' && entry.type !== this.activeTypeFilter) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      return (
        entry.name.toLowerCase().includes(normalizedQuery) ||
        entry.type.toLowerCase().includes(normalizedQuery) ||
        (entry.shortDescription ?? '').toLowerCase().includes(normalizedQuery) ||
        entry.description.toLowerCase().includes(normalizedQuery)
      );
    });
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): HomebrewSnapshot {
    return {
      items: this.items,
      filteredItems: this.filteredItems,
      typeCounts: this.typeCounts,
      activeTypeFilter: this.activeTypeFilter,
      searchQuery: this.searchQuery,
      isLoading: this.isLoading,
      isSaving: this.isSaving,
      deletingId: this.deletingId,
      error: this.error,
      blueprints: this.blueprints,
      selectedCreationType: this.selectedCreationType,
      selectedEntry: this.selectedEntry,
    };
  }

  public async loadHomebrew(): Promise<void> {
    const seq = ++this.loadRequestSeq;
    this.isLoading = true;
    this.error = null;
    this.notify();

    try {
      const list = await this.homebrewModel.list();
      if (seq !== this.loadRequestSeq) {
        return;
      }
      this.items = list;
      this.error = null;
    } catch (err) {
      if (seq !== this.loadRequestSeq) {
        return;
      }
      this.items = [];
      this.error = err instanceof Error ? err.message : 'Failed to load homebrew vault';
    } finally {
      if (seq === this.loadRequestSeq) {
        this.isLoading = false;
        this.notify();
      }
    }
  }

  public async loadEntryById(id: string): Promise<HomebrewEntryDto | null> {
    const seq = ++this.loadRequestSeq;
    const cached = this.items.find((item) => item.id === id) ?? null;
    this.selectedEntry = cached;
    this.isLoading = true;
    this.error = null;
    this.notify();

    try {
      const entry = this.homebrewModel.getById
        ? await this.homebrewModel.getById(id)
        : ((await this.homebrewModel.list()).find((item) => item.id === id) ?? null);
      if (seq !== this.loadRequestSeq) {
        return null;
      }
      this.selectedEntry = entry;
      if (!entry) {
        this.error = 'Homebrew entry not found';
      }
      return entry;
    } catch (err) {
      if (seq !== this.loadRequestSeq) {
        return null;
      }
      this.selectedEntry = cached;
      this.error = err instanceof Error ? err.message : 'Failed to load homebrew entry';
      return null;
    } finally {
      if (seq === this.loadRequestSeq) {
        this.isLoading = false;
        this.notify();
      }
    }
  }

  public async updateEntry(
    id: string,
    input: CreateHomebrewRequest,
  ): Promise<HomebrewEntryDto | null> {
    if (!this.writeModel?.update) {
      this.error = 'Update operation is not configured';
      this.notify();
      return null;
    }

    this.isSaving = true;
    this.error = null;
    this.notify();

    try {
      const updated = await this.writeModel.update(id, input);
      this.selectedEntry = updated;
      this.items = this.items.map((item) => (item.id === id ? updated : item));
      this.error = null;
      return updated;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to update homebrew entry';
      return null;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public async deleteHomebrew(id: string): Promise<boolean> {
    if (!this.deleteModel) {
      this.error = 'Delete operation is not configured';
      this.notify();
      return false;
    }

    this.deletingId = id;
    this.error = null;
    this.notify();

    try {
      await this.deleteModel.delete(id);
      this.items = this.items.filter((entry) => entry.id !== id);
      if (this.selectedEntry?.id === id) {
        this.selectedEntry = null;
      }
      this.error = null;
      return true;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to delete homebrew entry';
      return false;
    } finally {
      this.deletingId = null;
      this.notify();
    }
  }

  public reset(): void {
    this.loadRequestSeq += 1;
    this.items = [];
    this.activeTypeFilter = 'all';
    this.searchQuery = '';
    this.isLoading = false;
    this.isSaving = false;
    this.deletingId = null;
    this.error = null;
    this.selectedCreationType = null;
    this.selectedEntry = null;
    this.notify();
  }

  public setTypeFilter(filter: HomebrewTypeFilter): void {
    this.activeTypeFilter = filter;
    this.notify();
  }

  public setSearchQuery(query: string): void {
    this.searchQuery = query;
    this.notify();
  }

  public selectCreationType(type: HomebrewType): void {
    this.selectedCreationType = type;
    this.notify();
  }

  public clearSelectedCreationType(): void {
    this.selectedCreationType = null;
    this.notify();
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

const sharedHomebrewViewModel = new HomebrewViewModel(new HomebrewModel());

export function useHomebrewViewModel(): { vm: HomebrewViewModel; state: HomebrewSnapshot } {
  const [state, setState] = useState<HomebrewSnapshot>(() => sharedHomebrewViewModel.getSnapshot());

  useEffect(() => {
    const unsubscribe = sharedHomebrewViewModel.subscribe(() => {
      setState(sharedHomebrewViewModel.getSnapshot());
    });
    return unsubscribe;
  }, []);

  return { vm: sharedHomebrewViewModel, state };
}
