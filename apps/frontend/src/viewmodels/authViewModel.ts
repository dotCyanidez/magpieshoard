import type { UserDto } from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { AuthModel, type IAuthModel } from '../models/authModel.js';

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
  private readonly listeners = new Set<Listener>();

  public user: UserDto | null = null;
  public isLoading = false;
  public isModalOpen = false;
  public mode: AuthModalMode = 'login';
  public error: string | null = null;

  public constructor(authModel: IAuthModel) {
    this.authModel = authModel;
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
    this.isLoading = true;
    this.notify();
    try {
      this.user = await this.authModel.getMe();
    } catch {
      this.user = null;
    } finally {
      this.isLoading = false;
      this.notify();
    }
  }

  public async register(email: string, password: string, displayName?: string): Promise<void> {
    this.isLoading = true;
    this.error = null;
    this.notify();
    try {
      const response = await this.authModel.register(email, password, displayName);
      this.user = response.user;
      this.error = null;
      this.isModalOpen = false;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Registration failed';
    } finally {
      this.isLoading = false;
      this.notify();
    }
  }

  public async login(email: string, password: string): Promise<void> {
    this.isLoading = true;
    this.error = null;
    this.notify();
    try {
      const response = await this.authModel.login(email, password);
      this.user = response.user;
      this.error = null;
      this.isModalOpen = false;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Sign in failed';
    } finally {
      this.isLoading = false;
      this.notify();
    }
  }

  public async logout(): Promise<void> {
    this.isLoading = true;
    this.notify();
    try {
      await this.authModel.logout();
      this.user = null;
      this.error = null;
    } finally {
      this.isLoading = false;
      this.notify();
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

const sharedAuthViewModel = new AuthViewModel(new AuthModel());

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
