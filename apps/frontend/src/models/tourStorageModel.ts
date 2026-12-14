export const TOUR_STORAGE_KEY = 'magpies_hoard_tour_state_v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface TourPersistedState {
  hasSeenWelcome: boolean;
  completed: boolean;
  dismissed: boolean;
}

export const DEFAULT_TOUR_STATE: Readonly<TourPersistedState> = Object.freeze({
  hasSeenWelcome: false,
  completed: false,
  dismissed: false,
});

export interface ITourStorageModel {
  load(): TourPersistedState;
  save(state: TourPersistedState): void;
  reset(): void;
}

function getDefaultStorage(): StorageLike | null {
  try {
    return typeof globalThis !== 'undefined' && 'localStorage' in globalThis
      ? globalThis.localStorage
      : null;
  } catch {
    return null;
  }
}

export class TourStorageModel implements ITourStorageModel {
  private readonly storage: StorageLike | null;

  public constructor(storage: StorageLike | null = getDefaultStorage()) {
    this.storage = storage;
  }

  public load(): TourPersistedState {
    if (!this.storage) {
      return { ...DEFAULT_TOUR_STATE };
    }
    try {
      const raw = this.storage.getItem(TOUR_STORAGE_KEY);
      if (!raw) {
        return { ...DEFAULT_TOUR_STATE };
      }
      const parsed = JSON.parse(raw) as Partial<TourPersistedState>;
      return {
        hasSeenWelcome: Boolean(parsed?.hasSeenWelcome),
        completed: Boolean(parsed?.completed),
        dismissed: Boolean(parsed?.dismissed),
      };
    } catch {
      return { ...DEFAULT_TOUR_STATE };
    }
  }

  public save(state: TourPersistedState): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(
        TOUR_STORAGE_KEY,
        JSON.stringify({
          hasSeenWelcome: Boolean(state.hasSeenWelcome),
          completed: Boolean(state.completed),
          dismissed: Boolean(state.dismissed),
        }),
      );
    } catch {
      // Ignore storage quota or private-browsing security errors
    }
  }

  public reset(): void {
    try {
      this.storage?.removeItem(TOUR_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}
