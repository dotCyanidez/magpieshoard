import type { HomebrewEntryDto, HomebrewType } from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { ApiClient } from '../models/apiClient.js';
import {
  HomebrewModel,
  type IDeleteHomebrewModel,
  type IHomebrewModel,
} from '../models/homebrewModel.js';
import { sharedCookieConsentViewModel } from './cookieConsentViewModel.js';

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
  deletingId: string | null;
  error: string | null;
  authRequired: boolean;
  blueprints: readonly HomebrewBlueprint[];
  selectedCreationType: HomebrewType | null;
}

export class HomebrewViewModel {
  private readonly homebrewModel: IHomebrewModel;
  private readonly deleteModel?: IDeleteHomebrewModel;
  private readonly listeners = new Set<Listener>();
  private loadSeq = 0;

  public readonly blueprints: readonly HomebrewBlueprint[] = HOMEBREW_CREATION_BLUEPRINTS;
  public items: HomebrewEntryDto[] = [];
  public activeTypeFilter: HomebrewTypeFilter = 'all';
  public searchQuery = '';
  public isLoading = false;
  public deletingId: string | null = null;
  public error: string | null = null;
  public authRequired = false;
  public selectedCreationType: HomebrewType | null = null;

  public constructor(homebrewModel: IHomebrewModel, deleteModel?: IDeleteHomebrewModel) {
    this.homebrewModel = homebrewModel;
    this.deleteModel =
      deleteModel ??
      (typeof (homebrewModel as Partial<IDeleteHomebrewModel>).delete === 'function'
        ? (homebrewModel as IHomebrewModel & IDeleteHomebrewModel)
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
      deletingId: this.deletingId,
      error: this.error,
      authRequired: this.authRequired,
      blueprints: this.blueprints,
      selectedCreationType: this.selectedCreationType,
    };
  }

  public async loadHomebrew(): Promise<void> {
    const seq = ++this.loadSeq;
    this.isLoading = true;
    this.error = null;
    this.authRequired = false;
    this.notify();

    try {
      const loaded = await this.homebrewModel.list();
      if (seq !== this.loadSeq) {
        return;
      }
      this.items = loaded;
      this.error = null;
      this.authRequired = false;
    } catch (err) {
      if (seq !== this.loadSeq) {
        return;
      }
      this.items = [];
      const message = err instanceof Error ? err.message : 'Failed to load homebrew vault';
      if (/not authenticated|unauthorized|401/i.test(message)) {
        this.authRequired = true;
        this.error = null;
      } else {
        this.authRequired = false;
        this.error = message;
      }
    } finally {
      if (seq === this.loadSeq) {
        this.isLoading = false;
        this.notify();
      }
    }
  }

  public async getById(id: string): Promise<HomebrewEntryDto | null> {
    const cached = this.items.find((entry) => entry.id === id);
    if (cached) {
      return cached;
    }
    if (!this.homebrewModel.getById) {
      return null;
    }
    try {
      return await this.homebrewModel.getById(id);
    } catch {
      return null;
    }
  }

  public reset(): void {
    this.loadSeq += 1;
    this.items = [];
    this.activeTypeFilter = 'all';
    this.searchQuery = '';
    this.isLoading = false;
    this.deletingId = null;
    this.error = null;
    this.authRequired = false;
    this.selectedCreationType = null;
    this.notify();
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

const sharedHomebrewViewModel = new HomebrewViewModel(
  new HomebrewModel(new ApiClient(undefined, sharedCookieConsentViewModel)),
);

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
