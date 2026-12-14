import type { UserDto } from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { ApiClient } from '../models/apiClient.js';
import { AuthModel, type IAuthModel } from '../models/authModel.js';
import type { ICookieConsentReader } from '../models/cookieConsentModel.js';
import { sharedCookieConsentViewModel } from './cookieConsentViewModel.js';

export type AuthModalMode = 'login' | 'register';

type Listener = () => void;

export interface AuthSnapshot {
  user: UserDto | null;
  isLoading: boolean;
  isModalOpen: boolean;
  mode: AuthModalMode;
  error: string | null;
}

export class AuthViewModel {
  private readonly authModel: IAuthModel;
  private readonly consentReader?: ICookieConsentReader;
  private readonly listeners = new Set<Listener>();
  private requestSeq = 0;

  public user: UserDto | null = null;
  public isLoading = false;
  public isModalOpen = false;
  public mode: AuthModalMode = 'login';
  public error: string | null = null;

  public constructor(authModel: IAuthModel, consentReader?: ICookieConsentReader) {
    this.authModel = authModel;
    this.consentReader = consentReader;
  }

  private hasCookieConsent(): boolean {
    return this.consentReader ? this.consentReader.hasAcceptedCookies() : true;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): AuthSnapshot {
    return {
      user: this.user,
      isLoading: this.isLoading,
      isModalOpen: this.isModalOpen,
      mode: this.mode,
      error: this.error,
    };
  }

  public openModal(mode: AuthModalMode = 'login'): void {
    this.mode = mode;
    this.error = null;
    this.isModalOpen = true;
    this.notify();
  }

  public closeModal(): void {
    this.isModalOpen = false;
    this.error = null;
    this.notify();
  }

  public setMode(mode: AuthModalMode): void {
    this.mode = mode;
    this.error = null;
    this.notify();
  }

  public async initialize(): Promise<void> {
    if (!this.hasCookieConsent()) {
      this.clearLocalSession();
      return;
    }

    const seq = ++this.requestSeq;
    this.isLoading = true;
    this.notify();
    try {
      const me = await this.authModel.getMe();
      if (seq !== this.requestSeq || !this.hasCookieConsent()) {
        return;
      }
      this.user = me;
    } catch {
      if (seq !== this.requestSeq) {
        return;
      }
      this.user = null;
    } finally {
      if (seq === this.requestSeq) {
        this.isLoading = false;
        this.notify();
      }
    }
  }

  public async register(email: string, password: string, displayName?: string): Promise<void> {
    if (!this.hasCookieConsent()) {
      this.requestSeq += 1;
      this.user = null;
      this.isLoading = false;
      this.error = 'Please accept cookies to create an account.';
      this.notify();
      return;
    }

    const seq = ++this.requestSeq;
    this.isLoading = true;
    this.error = null;
    this.notify();
    try {
      const response = await this.authModel.register(email, password, displayName);
      if (seq !== this.requestSeq || !this.hasCookieConsent()) {
        return;
      }
      this.user = response.user;
      this.error = null;
      this.isModalOpen = false;
    } catch (err) {
      if (seq !== this.requestSeq) {
        return;
      }
      this.error = err instanceof Error ? err.message : 'Registration failed';
    } finally {
      if (seq === this.requestSeq) {
        this.isLoading = false;
        this.notify();
      }
    }
  }

  public async login(email: string, password: string): Promise<void> {
    if (!this.hasCookieConsent()) {
      this.requestSeq += 1;
      this.user = null;
      this.isLoading = false;
      this.error = 'Please accept cookies to sign in.';
      this.notify();
      return;
    }

    const seq = ++this.requestSeq;
    this.isLoading = true;
    this.error = null;
    this.notify();
    try {
      const response = await this.authModel.login(email, password);
      if (seq !== this.requestSeq || !this.hasCookieConsent()) {
        return;
      }
      this.user = response.user;
      this.error = null;
      this.isModalOpen = false;
    } catch (err) {
      if (seq !== this.requestSeq) {
        return;
      }
      this.error = err instanceof Error ? err.message : 'Sign in failed';
    } finally {
      if (seq === this.requestSeq) {
        this.isLoading = false;
        this.notify();
      }
    }
  }

  public async logout(): Promise<void> {
    const seq = ++this.requestSeq;
    this.isLoading = true;
    this.notify();
    try {
      await this.authModel.logout();
      if (seq !== this.requestSeq) {
        return;
      }
      this.user = null;
      this.error = null;
    } finally {
      if (seq === this.requestSeq) {
        this.isLoading = false;
        this.notify();
      }
    }
  }

  public clearLocalSession(): void {
    this.requestSeq += 1;
    this.user = null;
    this.error = null;
    this.isLoading = false;
    this.notify();
  }

  public async revokeSessionForDeclinedCookies(): Promise<void> {
    const seq = ++this.requestSeq;
    const wasAuthenticated = this.user !== null;
    this.user = null;
    this.error = null;
    this.isLoading = wasAuthenticated;
    this.notify();
    try {
      await this.authModel.logout();
    } catch {
      // Best-effort server cookie clear; always wipe local session state
    } finally {
      if (seq === this.requestSeq) {
        this.user = null;
        this.error = null;
        this.isLoading = false;
        this.notify();
      }
    }
  }

  public getGoogleOAuthUrl(returnTo = '/characters'): string {
    return `/api/auth/oauth/google?returnTo=${encodeURIComponent(returnTo)}`;
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

const sharedAuthApiClient = new ApiClient(undefined, sharedCookieConsentViewModel);
const sharedAuthViewModel = new AuthViewModel(
  new AuthModel(sharedAuthApiClient),
  sharedCookieConsentViewModel,
);

export function useAuthViewModel(): { vm: AuthViewModel; state: AuthSnapshot } {
  const [state, setState] = useState<AuthSnapshot>(() => sharedAuthViewModel.getSnapshot());

  useEffect(() => {
    const unsubscribe = sharedAuthViewModel.subscribe(() => {
      setState(sharedAuthViewModel.getSnapshot());
    });
    void sharedAuthViewModel.initialize();
    return unsubscribe;
  }, []);

  return { vm: sharedAuthViewModel, state };
}
