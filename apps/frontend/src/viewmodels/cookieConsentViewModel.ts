import { useEffect, useState } from 'react';
import {
  COOKIE_CONSENT_LOCAL_KEY,
  CookieConsentStorageModel,
  type CookieConsentStatus,
  type ICookieConsentReader,
  type ICookieConsentStorageModel,
} from '../models/cookieConsentModel.js';

export { COOKIE_CONSENT_LOCAL_KEY };

type Listener = () => void;

export interface CookieConsentSnapshot {
  status: CookieConsentStatus;
  hasAcceptedCookies: boolean;
  hasDecided: boolean;
  isModalOpen: boolean;
  canDismiss: boolean;
  updatedAt: string | null;
}

export class CookieConsentViewModel implements ICookieConsentReader {
  private readonly storage: ICookieConsentStorageModel;
  private readonly listeners = new Set<Listener>();

  private status: CookieConsentStatus = 'pending';
  private updatedAt: string | null = null;
  private isSettingsOpen = false;

  public constructor(storage: ICookieConsentStorageModel = new CookieConsentStorageModel()) {
    this.storage = storage;
    const restored = this.storage.load();
    if (restored) {
      this.status = restored.status;
      this.updatedAt = restored.updatedAt;
    }
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getStatus(): CookieConsentStatus {
    return this.status;
  }

  public hasAcceptedCookies(): boolean {
    return this.status === 'accepted';
  }

  public getSnapshot(): CookieConsentSnapshot {
    const hasDecided = this.status !== 'pending';
    return {
      status: this.status,
      hasAcceptedCookies: this.status === 'accepted',
      hasDecided,
      isModalOpen: !hasDecided || this.isSettingsOpen,
      canDismiss: hasDecided && this.isSettingsOpen,
      updatedAt: this.updatedAt,
    };
  }

  public accept(): void {
    const record = this.storage.saveAccepted();
    this.status = record.status;
    this.updatedAt = record.updatedAt;
    this.isSettingsOpen = false;
    this.notify();
  }

  public decline(): void {
    const record = this.storage.saveDeclined();
    this.status = record.status;
    this.updatedAt = record.updatedAt;
    this.isSettingsOpen = false;
    this.notify();
  }

  public openSettings(): void {
    if (this.isSettingsOpen) {
      return;
    }
    this.isSettingsOpen = true;
    this.notify();
  }

  public closeSettings(): void {
    if (this.status === 'pending' || !this.isSettingsOpen) {
      return;
    }
    this.isSettingsOpen = false;
    this.notify();
  }

  public syncFromStorage(): CookieConsentStatus {
    const restored = this.storage.load();
    const nextStatus: CookieConsentStatus = restored?.status ?? 'pending';
    const nextUpdatedAt = restored?.updatedAt ?? null;
    if (this.status === nextStatus && this.updatedAt === nextUpdatedAt) {
      return this.status;
    }
    this.status = nextStatus;
    this.updatedAt = nextUpdatedAt;
    if (nextStatus === 'pending') {
      this.isSettingsOpen = false;
    }
    this.notify();
    return this.status;
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

export const sharedCookieConsentViewModel = new CookieConsentViewModel();

export function useCookieConsentViewModel(): {
  vm: CookieConsentViewModel;
  state: CookieConsentSnapshot;
} {
  const [state, setState] = useState<CookieConsentSnapshot>(() =>
    sharedCookieConsentViewModel.getSnapshot(),
  );

  useEffect(() => {
    const unsubscribe = sharedCookieConsentViewModel.subscribe(() => {
      setState(sharedCookieConsentViewModel.getSnapshot());
    });
    setState(sharedCookieConsentViewModel.getSnapshot());
    return unsubscribe;
  }, []);

  return { vm: sharedCookieConsentViewModel, state };
}
