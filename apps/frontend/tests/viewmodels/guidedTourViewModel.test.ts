import { describe, expect, it, vi } from 'vitest';
import {
  TOUR_STORAGE_KEY,
  TourStorageModel,
  type StorageLike,
} from '../../src/models/tourStorageModel.js';
import { TOUR_STOPS, matchTourRouteKey } from '../../src/models/tourStops.js';
import { GuidedTourViewModel } from '../../src/viewmodels/guidedTourViewModel.js';

const ALL_BUILDER_ROUTE_KEYS = [
  'species-grid',
  'species-detail',
  'class-grid',
  'class-detail',
  'background',
  'abilities',
  'equipment',
  'summary',
] as const;

const FORBIDDEN_DICE_PROMPT_PATTERN =
  /roll\s*4d6|click\s+to\s+roll|roll\s*d\d+|roll\s+dice\s+here|digital\s*dice|auto[-\s]?roll/i;

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      store.delete(key);
    }),
  };
}

describe('Beginner Guided Tour — TOUR_STOPS & matchTourRouteKey', () => {
  it('defines at least 18 beginner-friendly stops covering all 8 builder route keys with zero digital dice roller prompts', () => {
    expect(TOUR_STOPS.length).toBeGreaterThanOrEqual(18);

    const coveredRouteKeys = new Set(TOUR_STOPS.map((stop) => stop.routeKey));
    for (const routeKey of ALL_BUILDER_ROUTE_KEYS) {
      expect(coveredRouteKeys.has(routeKey)).toBe(true);
    }

    const ids = new Set<string>();
    for (const stop of TOUR_STOPS) {
      expect(stop.id.trim().length).toBeGreaterThan(0);
      expect(ids.has(stop.id)).toBe(false);
      ids.add(stop.id);

      expect(stop.title.trim().length).toBeGreaterThan(0);
      expect(stop.body.trim().length).toBeGreaterThan(0);

      expect(FORBIDDEN_DICE_PROMPT_PATTERN.test(stop.title)).toBe(false);
      expect(FORBIDDEN_DICE_PROMPT_PATTERN.test(stop.body)).toBe(false);
    }
  });

  it('matchTourRouteKey maps all 8 builder routes and returns null for non-builder routes', () => {
    expect(matchTourRouteKey('/builder/species')).toBe('species-grid');
    expect(matchTourRouteKey('/builder/species/human')).toBe('species-detail');
    expect(matchTourRouteKey('/builder/class')).toBe('class-grid');
    expect(matchTourRouteKey('/builder/class/paladin')).toBe('class-detail');
    expect(matchTourRouteKey('/builder/background')).toBe('background');
    expect(matchTourRouteKey('/builder/abilities')).toBe('abilities');
    expect(matchTourRouteKey('/builder/equipment')).toBe('equipment');
    expect(matchTourRouteKey('/builder/summary')).toBe('summary');
    expect(matchTourRouteKey('/')).toBeNull();
    expect(matchTourRouteKey('/characters')).toBeNull();
  });
});

describe('Beginner Guided Tour — TourStorageModel', () => {
  it('defaults to unseen/incomplete/undismissed, persists updates under TOUR_STORAGE_KEY, and resets cleanly', () => {
    const storage = createMemoryStorage();
    const model = new TourStorageModel(storage);

    expect(TOUR_STORAGE_KEY).toBe('magpies_hoard_tour_state_v1');
    expect(model.load()).toEqual({
      hasSeenWelcome: false,
      completed: false,
      dismissed: false,
    });

    model.save({
      hasSeenWelcome: true,
      completed: false,
      dismissed: true,
    });

    expect(storage.setItem).toHaveBeenCalledWith(TOUR_STORAGE_KEY, expect.any(String));
    expect(model.load()).toEqual({
      hasSeenWelcome: true,
      completed: false,
      dismissed: true,
    });

    model.reset();
    expect(storage.removeItem).toHaveBeenCalledWith(TOUR_STORAGE_KEY);
    expect(model.load()).toEqual({
      hasSeenWelcome: false,
      completed: false,
      dismissed: false,
    });
  });
});

describe('Beginner Guided Tour — GuidedTourViewModel', () => {
  it('shows the welcome prompt on first visit to /builder/species without activating the tour', () => {
    const storageModel = new TourStorageModel(createMemoryStorage());
    const vm = new GuidedTourViewModel(storageModel);

    vm.onRouteChange('/builder/species');

    expect(vm.showWelcomePrompt).toBe(true);
    expect(vm.isActive).toBe(false);
  });

  it('dismissWelcome() hides welcome prompt, persists dismissal, and prevents re-showing on subsequent visits', () => {
    const storageModel = new TourStorageModel(createMemoryStorage());
    const vm = new GuidedTourViewModel(storageModel);

    vm.onRouteChange('/builder/species');
    expect(vm.showWelcomePrompt).toBe(true);

    vm.dismissWelcome();

    expect(vm.showWelcomePrompt).toBe(false);
    expect(vm.isActive).toBe(false);
    expect(storageModel.load()).toEqual({
      hasSeenWelcome: true,
      completed: false,
      dismissed: true,
    });

    vm.onRouteChange('/builder/species');
    expect(vm.showWelcomePrompt).toBe(false);
    expect(vm.isActive).toBe(false);
  });

  it('startTour("/builder/species") hides welcome prompt, activates tour, and starts at the first species-grid stop', () => {
    const storageModel = new TourStorageModel(createMemoryStorage());
    const vm = new GuidedTourViewModel(storageModel);

    vm.onRouteChange('/builder/species');
    vm.startTour('/builder/species');

    const firstSpeciesGridStop = TOUR_STOPS.find((stop) => stop.routeKey === 'species-grid');
    expect(firstSpeciesGridStop).toBeDefined();
    expect(vm.showWelcomePrompt).toBe(false);
    expect(vm.isActive).toBe(true);
    expect(vm.currentStop?.id).toBe(firstSpeciesGridStop?.id);
    expect(vm.currentStop?.routeKey).toBe('species-grid');
  });

  it('nextStop() and prevStop() step through stops on the current route without going out of bounds', () => {
    const storageModel = new TourStorageModel(createMemoryStorage());
    const vm = new GuidedTourViewModel(storageModel);

    const abilitiesStops = TOUR_STOPS.filter((stop) => stop.routeKey === 'abilities');
    expect(abilitiesStops.length).toBeGreaterThanOrEqual(2);

    vm.startTour('/builder/abilities');
    expect(vm.currentStop?.id).toBe(abilitiesStops[0].id);

    // Calling prevStop at the first stop of the route must not go out of bounds
    vm.prevStop();
    expect(vm.currentStop?.id).toBe(abilitiesStops[0].id);

    // Step forward through all stops on /builder/abilities
    for (let i = 1; i < abilitiesStops.length; i += 1) {
      vm.nextStop();
      expect(vm.currentStop?.id).toBe(abilitiesStops[i].id);
    }

    // Step back to the previous stop
    vm.prevStop();
    expect(vm.currentStop?.id).toBe(abilitiesStops[abilitiesStops.length - 2].id);
  });

  it('auto-advances to the matching route stops on route change and completes on the final summary stop', () => {
    const storageModel = new TourStorageModel(createMemoryStorage());
    const vm = new GuidedTourViewModel(storageModel);

    const firstAbilitiesStop = TOUR_STOPS.find((stop) => stop.routeKey === 'abilities');
    const summaryStops = TOUR_STOPS.filter((stop) => stop.routeKey === 'summary');
    expect(firstAbilitiesStop).toBeDefined();
    expect(summaryStops.length).toBeGreaterThanOrEqual(1);

    vm.startTour('/builder/species');
    expect(vm.isActive).toBe(true);

    vm.onRouteChange('/builder/abilities');
    expect(vm.isActive).toBe(true);
    expect(vm.currentStop?.id).toBe(firstAbilitiesStop?.id);

    vm.onRouteChange('/builder/summary');
    expect(vm.isActive).toBe(true);
    expect(vm.currentStop?.id).toBe(summaryStops[0].id);

    // Advance through all summary stops and complete on the final stop
    for (let i = 0; i < summaryStops.length; i += 1) {
      vm.nextStop();
    }

    expect(vm.isActive).toBe(false);
    expect(storageModel.load().completed).toBe(true);
  });

  it('openForCurrentStep("/builder/abilities") re-opens the tour on the first abilities stop even after skipTour() or completion', () => {
    const storageModel = new TourStorageModel(createMemoryStorage());
    const vm = new GuidedTourViewModel(storageModel);

    const firstAbilitiesStop = TOUR_STOPS.find((stop) => stop.routeKey === 'abilities');
    const summaryStops = TOUR_STOPS.filter((stop) => stop.routeKey === 'summary');
    expect(firstAbilitiesStop).toBeDefined();
    expect(summaryStops.length).toBeGreaterThanOrEqual(1);

    // Case 1: after skipTour()
    vm.startTour('/builder/species');
    vm.skipTour();
    expect(vm.isActive).toBe(false);

    vm.openForCurrentStep('/builder/abilities');
    expect(vm.isActive).toBe(true);
    expect(vm.showWelcomePrompt).toBe(false);
    expect(vm.currentStop?.id).toBe(firstAbilitiesStop?.id);

    // Case 2: after completing the entire tour
    vm.onRouteChange('/builder/summary');
    for (let i = 0; i < summaryStops.length; i += 1) {
      vm.nextStop();
    }
    expect(vm.isActive).toBe(false);
    expect(storageModel.load().completed).toBe(true);

    vm.openForCurrentStep('/builder/abilities');
    expect(vm.isActive).toBe(true);
    expect(vm.showWelcomePrompt).toBe(false);
    expect(vm.currentStop?.id).toBe(firstAbilitiesStop?.id);
  });

  it('handles corrupted or throwing storage gracefully without crashing', () => {
    const brokenStorage: StorageLike = {
      getItem: vi.fn(() => '{not-valid-json'),
      setItem: vi.fn(() => {
        throw new Error('QuotaExceededError');
      }),
      removeItem: vi.fn(() => {
        throw new Error('SecurityError');
      }),
    };

    const storageModel = new TourStorageModel(brokenStorage);
    expect(storageModel.load()).toEqual({
      hasSeenWelcome: false,
      completed: false,
      dismissed: false,
    });
    expect(() =>
      storageModel.save({ hasSeenWelcome: true, completed: false, dismissed: false }),
    ).not.toThrow();
    expect(() => storageModel.reset()).not.toThrow();
  });

  it('closes active tour when leaving /builder/* and stops nextStop() at route boundary', () => {
    const vm = new GuidedTourViewModel(new TourStorageModel(createMemoryStorage()));
    vm.openForCurrentStep('/builder/abilities');
    const abilitiesStops = TOUR_STOPS.filter((s) => s.routeKey === 'abilities');

    for (let i = 0; i < abilitiesStops.length + 2; i += 1) {
      vm.nextStop();
    }
    expect(vm.currentStop?.id).toBe(abilitiesStops[abilitiesStops.length - 1].id);
    expect(vm.getSnapshot().isLastStopOnRoute).toBe(true);
    expect(vm.getSnapshot().canGoNext).toBe(false);

    vm.onRouteChange('/');
    expect(vm.isActive).toBe(false);
    expect(vm.showWelcomePrompt).toBe(false);
  });
});
