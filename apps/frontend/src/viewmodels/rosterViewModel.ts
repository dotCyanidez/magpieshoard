import type { CharacterSummaryDto } from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { ApiClient } from '../models/apiClient.js';
import { CharacterModel, type ICharacterModel } from '../models/characterModel.js';
import { sharedCookieConsentViewModel } from './cookieConsentViewModel.js';

type Listener = () => void;
type Clock = () => Date;

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
const ACTIVITY_PREFIX = 'Magpies Hoard · ';

/** Species with bundled Figma V8 artwork in `public/assets/species-<id>.png`. */
const SPECIES_WITH_PORTRAIT = new Set(['human', 'elf', 'orc', 'dwarf', 'tiefling', 'dragonborn']);

/** Display-ready data for one saved character card (Figma V8 `00c`). */
export interface RosterCardView {
  id: string;
  name: string;
  level: number;
  metaLine: string;
  activityLabel: string;
  portraitUrl: string | null;
  initials: string;
  viewHref: string;
  editHref: string;
}

export interface RosterSnapshot {
  characters: CharacterSummaryDto[];
  cards: RosterCardView[];
  searchQuery: string;
  totalCount: number;
  visibleCount: number;
  isLoading: boolean;
  error: string | null;
  pendingDeleteId: string | null;
}

export class RosterViewModel {
  private readonly characterModel: ICharacterModel;
  private readonly now: Clock;
  private readonly listeners = new Set<Listener>();

  public characters: CharacterSummaryDto[] = [];
  public searchQuery = '';
  public isLoading = false;
  public error: string | null = null;
  public pendingDeleteId: string | null = null;

  public constructor(characterModel: ICharacterModel, now: Clock = () => new Date()) {
    this.characterModel = characterModel;
    this.now = now;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): RosterSnapshot {
    const now = this.now();
    const cards = this.filterCharacters().map((summary) => toCardView(summary, now));
    return {
      characters: [...this.characters],
      cards,
      searchQuery: this.searchQuery,
      totalCount: this.characters.length,
      visibleCount: cards.length,
      isLoading: this.isLoading,
      error: this.error,
      pendingDeleteId: this.pendingDeleteId,
    };
  }

  public setSearchQuery(query: string): void {
    this.searchQuery = query;
    this.notify();
  }

  public clearSearch(): void {
    this.setSearchQuery('');
  }

  private loadRequestSeq = 0;

  public async loadCharacters(): Promise<void> {
    const requestSeq = ++this.loadRequestSeq;
    this.isLoading = true;
    this.error = null;
    this.notify();
    try {
      const list = await this.characterModel.list();
      if (requestSeq !== this.loadRequestSeq) return;
      this.characters = list;
      this.error = null;
    } catch (err) {
      if (requestSeq !== this.loadRequestSeq) return;
      this.error = err instanceof Error ? err.message : 'Failed to load characters';
    } finally {
      if (requestSeq === this.loadRequestSeq) {
        this.isLoading = false;
        this.notify();
      }
    }
  }

  public requestDelete(id: string): void {
    this.pendingDeleteId = id;
    this.error = null;
    this.notify();
  }

  public cancelDelete(): void {
    this.pendingDeleteId = null;
    this.error = null;
    this.notify();
  }

  public async confirmDelete(): Promise<void> {
    const targetId = this.pendingDeleteId;
    if (!targetId) return;

    this.isLoading = true;
    this.error = null;
    this.notify();
    try {
      await this.characterModel.delete(targetId);
      this.characters = this.characters.filter((c) => c.id !== targetId);
      this.pendingDeleteId = null;
      this.error = null;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to delete character';
    } finally {
      this.isLoading = false;
      this.notify();
    }
  }

  public clearError(): void {
    this.error = null;
    this.notify();
  }

  public reset(): void {
    this.loadRequestSeq += 1;
    if (
      this.characters.length === 0 &&
      this.pendingDeleteId === null &&
      this.error === null &&
      this.searchQuery === '' &&
      !this.isLoading
    ) {
      return;
    }
    this.characters = [];
    this.searchQuery = '';
    this.pendingDeleteId = null;
    this.error = null;
    this.isLoading = false;
    this.notify();
  }

  private filterCharacters(): CharacterSummaryDto[] {
    const needle = this.searchQuery.trim().toLowerCase();
    if (!needle) return this.characters;
    return this.characters.filter((c) =>
      [c.name, c.className, c.speciesName].some((field) => field.toLowerCase().includes(needle)),
    );
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

function toCardView(summary: CharacterSummaryDto, now: Date): RosterCardView {
  return {
    id: summary.id,
    name: summary.name,
    level: summary.level,
    metaLine: `${summary.speciesName} · ${summary.className} · ${summary.backgroundName}`,
    activityLabel: ACTIVITY_PREFIX + describeActivity(summary, now),
    portraitUrl: SPECIES_WITH_PORTRAIT.has(summary.speciesId)
      ? `/assets/species-${summary.speciesId}.png`
      : null,
    initials: toInitials(summary.name),
    viewHref: `/characters/${summary.id}`,
    editHref: `/builder/species?edit=${encodeURIComponent(summary.id)}`,
  };
}

function describeActivity(summary: CharacterSummaryDto, now: Date): string {
  const created = Date.parse(summary.createdAt);
  const updated = Date.parse(summary.updatedAt);
  if (Number.isNaN(updated)) {
    return 'Saved in hoard';
  }
  const neverEdited = !Number.isNaN(created) && Math.abs(updated - created) <= MINUTE_MS;
  if (neverEdited && now.getTime() - created < DAY_MS) {
    return 'Just created';
  }

  const sinceUpdate = Math.max(0, now.getTime() - updated);
  if (sinceUpdate < DAY_MS) return 'Updated today';
  if (sinceUpdate < 2 * DAY_MS) return 'Updated yesterday';
  return `Updated ${Math.floor(sinceUpdate / DAY_MS)} days ago`;
}

function toInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

const sharedRosterViewModel = new RosterViewModel(
  new CharacterModel(new ApiClient(undefined, sharedCookieConsentViewModel)),
);

export function useRosterViewModel(): { vm: RosterViewModel; state: RosterSnapshot } {
  const [state, setState] = useState<RosterSnapshot>(() => sharedRosterViewModel.getSnapshot());

  useEffect(() => {
    return sharedRosterViewModel.subscribe(() => {
      setState(sharedRosterViewModel.getSnapshot());
    });
  }, []);

  return { vm: sharedRosterViewModel, state };
}
