import type {
  RulesActionDto,
  RulesConditionDto,
  RulesReferenceDto,
  RulesTopicDto,
} from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { ApiClient } from '../models/apiClient.js';
import { RulesReferenceModel, type IRulesReferenceModel } from '../models/rulesReferenceModel.js';
import { sharedCookieConsentViewModel } from './cookieConsentViewModel.js';

type Listener = () => void;

export const ALL_CHAPTER_ID = 'all';
const ALL_CHAPTER_NAME = 'Quick reference';
const CONDITIONS_CHAPTER_ID = 'conditions';
const ACTIONS_CHAPTER_ID = 'actions';

/** Quick searches offered under the search box (Figma-style "Popular:" row). */
export const POPULAR_SEARCHES: readonly string[] = [
  'Grappled',
  'Opportunity Attack',
  'Short Rest',
  'Concentration',
];

export interface RulesChapterNavItem {
  id: string;
  name: string;
  isActive: boolean;
}

export interface RulesTopicView extends RulesTopicDto {
  isExpanded: boolean;
}

export interface RulesConditionChip {
  id: string;
  name: string;
  isSelected: boolean;
}

export interface RulesSnapshot {
  isLoading: boolean;
  error: string | null;
  hasLoaded: boolean;
  searchQuery: string;
  popularSearches: string[];
  activeChapterId: string;
  chapters: RulesChapterNavItem[];
  topicsHeading: string;
  topics: RulesTopicView[];
  conditions: RulesConditionChip[];
  selectedCondition: RulesConditionDto | null;
  isConditionExpanded: boolean;
  actions: RulesActionDto[];
  resultCount: number;
}

/**
 * Rules page ViewModel: holds the SRD rules reference and derives what is visible from the
 * active chapter and the search query. Pure UI state — no rules math lives here.
 */
export class RulesViewModel {
  private readonly model: IRulesReferenceModel;
  private readonly listeners = new Set<Listener>();
  private readonly expandedTopicIds = new Set<string>();

  private reference: RulesReferenceDto | null = null;
  private isLoading = false;
  private error: string | null = null;
  private searchQuery = '';
  private activeChapterId = ALL_CHAPTER_ID;
  private selectedConditionId: string | null = null;
  private isConditionExpanded = true;

  public constructor(model: IRulesReferenceModel) {
    this.model = model;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): RulesSnapshot {
    const reference = this.reference;
    const needle = this.searchQuery.trim().toLowerCase();
    const chapterId = this.activeChapterId;

    const topics = (reference?.topics ?? [])
      .filter((topic) => chapterId === ALL_CHAPTER_ID || topic.chapterId === chapterId)
      .filter((topic) => matches(needle, topicSearchText(topic)))
      .map((topic) => ({ ...topic, isExpanded: this.expandedTopicIds.has(topic.id) }));

    const showConditions = chapterId === ALL_CHAPTER_ID || chapterId === CONDITIONS_CHAPTER_ID;
    const visibleConditions = showConditions
      ? (reference?.conditions ?? []).filter((c) => matches(needle, conditionSearchText(c)))
      : [];

    const showActions = chapterId === ALL_CHAPTER_ID || chapterId === ACTIONS_CHAPTER_ID;
    const actions = showActions
      ? (reference?.actions ?? []).filter((a) => matches(needle, [a.name, a.summary]))
      : [];

    const selectedCondition =
      visibleConditions.find((c) => c.id === this.selectedConditionId) ??
      visibleConditions[0] ??
      null;

    const chapters: RulesChapterNavItem[] = [
      { id: ALL_CHAPTER_ID, name: ALL_CHAPTER_NAME },
      ...(reference?.chapters ?? []),
    ].map((chapter) => ({
      id: chapter.id,
      name: chapter.name,
      isActive: chapter.id === chapterId,
    }));

    return {
      isLoading: this.isLoading,
      error: this.error,
      hasLoaded: reference !== null,
      searchQuery: this.searchQuery,
      popularSearches: [...POPULAR_SEARCHES],
      activeChapterId: chapterId,
      chapters,
      topicsHeading:
        chapters.find((c) => c.isActive && c.id !== ALL_CHAPTER_ID)?.name ?? ALL_CHAPTER_NAME,
      topics,
      conditions: visibleConditions.map((c) => ({
        id: c.id,
        name: c.name,
        isSelected: c.id === selectedCondition?.id,
      })),
      selectedCondition,
      isConditionExpanded: this.isConditionExpanded,
      actions,
      resultCount: topics.length + visibleConditions.length + actions.length,
    };
  }

  public async load(): Promise<void> {
    this.isLoading = true;
    this.error = null;
    this.notify();
    try {
      this.reference = await this.model.getRulesReference();
    } catch (err) {
      this.error = err instanceof Error && err.message ? err.message : 'Failed to load rules';
    } finally {
      this.isLoading = false;
      this.notify();
    }
  }

  public setSearchQuery(query: string): void {
    this.searchQuery = query;
    this.notify();
  }

  public clearSearch(): void {
    this.setSearchQuery('');
  }

  public selectChapter(id: string): void {
    const known =
      id === ALL_CHAPTER_ID || (this.reference?.chapters ?? []).some((c) => c.id === id);
    if (!known) return;
    this.activeChapterId = id;
    this.notify();
  }

  public selectCondition(id: string): void {
    this.selectedConditionId = id;
    this.isConditionExpanded = true;
    this.notify();
  }

  public toggleConditionExpanded(): void {
    this.isConditionExpanded = !this.isConditionExpanded;
    this.notify();
  }

  public toggleTopic(id: string): void {
    if (this.expandedTopicIds.has(id)) {
      this.expandedTopicIds.delete(id);
    } else {
      this.expandedTopicIds.add(id);
    }
    this.notify();
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

function matches(needle: string, fields: readonly string[]): boolean {
  if (!needle) return true;
  return fields.some((field) => field.toLowerCase().includes(needle));
}

function topicSearchText(topic: RulesTopicDto): string[] {
  return [
    topic.name,
    topic.keyValue,
    topic.summary,
    ...topic.details,
    ...(topic.scale ?? []).map((step) => step.label),
  ];
}

function conditionSearchText(condition: RulesConditionDto): string[] {
  return [
    condition.name,
    condition.summary,
    condition.howItEnds,
    ...condition.effects.flatMap((effect) => [effect.label, effect.text]),
  ];
}

const sharedRulesViewModel = new RulesViewModel(
  new RulesReferenceModel(new ApiClient(undefined, sharedCookieConsentViewModel)),
);

export function useRulesViewModel(): { vm: RulesViewModel; state: RulesSnapshot } {
  const [state, setState] = useState<RulesSnapshot>(() => sharedRulesViewModel.getSnapshot());

  useEffect(() => {
    const unsubscribe = sharedRulesViewModel.subscribe(() => {
      setState(sharedRulesViewModel.getSnapshot());
    });
    // Child effects (e.g. RulesPage starting `load()`) run before this parent effect subscribes,
    // so pick up any change that happened in between — otherwise "Loading rules…" is missed.
    setState(sharedRulesViewModel.getSnapshot());
    return unsubscribe;
  }, []);

  return { vm: sharedRulesViewModel, state };
}
