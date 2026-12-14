import { useEffect, useState } from 'react';
import {
  matchTourRouteKey,
  TOUR_STOPS,
  type TourStepRouteKey,
  type TourStop,
} from '../models/tourStops.js';
import {
  TourStorageModel,
  type ITourStorageModel,
  type TourPersistedState,
} from '../models/tourStorageModel.js';

type Listener = () => void;

export interface GuidedTourSnapshot {
  showWelcomePrompt: boolean;
  isActive: boolean;
  currentStopIndex: number;
  currentStop: TourStop | null;
  totalStops: number;
  canGoBack: boolean;
  canGoNext: boolean;
  isLastStopOnRoute: boolean;
  isFinalStop: boolean;
  hasCompleted: boolean;
  hasDismissed: boolean;
}

export class GuidedTourViewModel {
  private readonly storage: ITourStorageModel;
  private readonly listeners = new Set<Listener>();
  private persisted: TourPersistedState;

  public showWelcomePrompt = false;
  public isActive = false;
  public currentStopIndex = 0;
  private activeRouteKey: TourStepRouteKey | null = null;

  public constructor(storage: ITourStorageModel = new TourStorageModel()) {
    this.storage = storage;
    this.persisted = storage.load();
  }

  public get currentStop(): TourStop | null {
    if (!this.isActive) return null;
    return TOUR_STOPS[this.currentStopIndex] ?? null;
  }

  public get canGoBack(): boolean {
    if (!this.isActive || this.currentStopIndex <= 0) return false;
    const prev = TOUR_STOPS[this.currentStopIndex - 1];
    const curr = TOUR_STOPS[this.currentStopIndex];
    return Boolean(prev && curr && prev.routeKey === curr.routeKey);
  }

  public get isLastStopOnRoute(): boolean {
    if (!this.isActive) return false;
    const curr = TOUR_STOPS[this.currentStopIndex];
    const next = TOUR_STOPS[this.currentStopIndex + 1];
    return Boolean(curr && (!next || next.routeKey !== curr.routeKey));
  }

  public get isFinalStop(): boolean {
    return this.isActive && this.currentStopIndex === TOUR_STOPS.length - 1;
  }

  public get canGoNext(): boolean {
    if (!this.isActive) return false;
    if (this.isFinalStop) return true;
    return !this.isLastStopOnRoute;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): GuidedTourSnapshot {
    return {
      showWelcomePrompt: this.showWelcomePrompt,
      isActive: this.isActive,
      currentStopIndex: this.currentStopIndex,
      currentStop: this.currentStop,
      totalStops: TOUR_STOPS.length,
      canGoBack: this.canGoBack,
      canGoNext: this.canGoNext,
      isLastStopOnRoute: this.isLastStopOnRoute,
      isFinalStop: this.isFinalStop,
      hasCompleted: this.persisted.completed,
      hasDismissed: this.persisted.dismissed,
    };
  }

  public onRouteChange(pathname: string, suppressWelcome = false): void {
    const routeKey = matchTourRouteKey(pathname);
    this.activeRouteKey = routeKey;

    if (!routeKey) {
      if (this.showWelcomePrompt || this.isActive) {
        this.showWelcomePrompt = false;
        this.isActive = false;
        this.notify();
      }
      return;
    }

    if (
      routeKey === 'species-grid' &&
      !suppressWelcome &&
      !this.persisted.hasSeenWelcome &&
      !this.isActive
    ) {
      this.showWelcomePrompt = true;
      this.notify();
      return;
    }

    if (this.showWelcomePrompt && (routeKey !== 'species-grid' || suppressWelcome)) {
      this.showWelcomePrompt = false;
      this.notify();
    }

    if (this.isActive) {
      const current = TOUR_STOPS[this.currentStopIndex];
      if (!current || current.routeKey !== routeKey) {
        const firstIdx = TOUR_STOPS.findIndex((stop) => stop.routeKey === routeKey);
        if (firstIdx >= 0) {
          this.currentStopIndex = firstIdx;
          this.notify();
        }
      }
    }
  }

  public startTour(pathname?: string): void {
    const routeKey = pathname ? matchTourRouteKey(pathname) : this.activeRouteKey;
    const targetIdx = routeKey ? TOUR_STOPS.findIndex((s) => s.routeKey === routeKey) : 0;

    this.persisted = {
      ...this.persisted,
      hasSeenWelcome: true,
    };
    this.storage.save(this.persisted);

    this.showWelcomePrompt = false;
    this.isActive = true;
    this.currentStopIndex = targetIdx >= 0 ? targetIdx : 0;
    this.notify();
  }

  public openForCurrentStep(pathname: string): void {
    const routeKey = matchTourRouteKey(pathname);
    if (!routeKey) return;
    const idx = TOUR_STOPS.findIndex((stop) => stop.routeKey === routeKey);
    if (idx < 0) return;

    this.persisted = {
      ...this.persisted,
      hasSeenWelcome: true,
    };
    this.storage.save(this.persisted);

    this.showWelcomePrompt = false;
    this.isActive = true;
    this.currentStopIndex = idx;
    this.notify();
  }

  public dismissWelcome(): void {
    this.persisted = {
      ...this.persisted,
      hasSeenWelcome: true,
      dismissed: true,
    };
    this.storage.save(this.persisted);
    this.showWelcomePrompt = false;
    this.notify();
  }

  public nextStop(): void {
    if (!this.isActive) return;

    if (this.isFinalStop) {
      this.persisted = {
        hasSeenWelcome: true,
        completed: true,
        dismissed: false,
      };
      this.storage.save(this.persisted);
      this.isActive = false;
      this.notify();
      return;
    }

    const curr = TOUR_STOPS[this.currentStopIndex];
    const next = TOUR_STOPS[this.currentStopIndex + 1];
    if (curr && next && next.routeKey === curr.routeKey) {
      this.currentStopIndex += 1;
      this.notify();
    }
  }

  public prevStop(): void {
    if (!this.canGoBack) return;
    this.currentStopIndex -= 1;
    this.notify();
  }

  public skipTour(): void {
    this.persisted = {
      ...this.persisted,
      hasSeenWelcome: true,
      dismissed: true,
    };
    this.storage.save(this.persisted);
    this.showWelcomePrompt = false;
    this.isActive = false;
    this.notify();
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

const sharedTourViewModel = new GuidedTourViewModel();

export function useGuidedTourViewModel(
  pathname: string,
  suppressWelcome = false,
): {
  vm: GuidedTourViewModel;
  state: GuidedTourSnapshot;
} {
  const [state, setState] = useState<GuidedTourSnapshot>(() => sharedTourViewModel.getSnapshot());

  useEffect(() => {
    return sharedTourViewModel.subscribe(() => {
      setState(sharedTourViewModel.getSnapshot());
    });
  }, []);

  useEffect(() => {
    sharedTourViewModel.onRouteChange(pathname, suppressWelcome);
  }, [pathname, suppressWelcome]);

  return { vm: sharedTourViewModel, state };
}
