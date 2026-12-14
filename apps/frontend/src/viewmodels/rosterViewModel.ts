import type { CharacterSummaryDto } from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { CharacterModel, type ICharacterModel } from '../models/characterModel.js';

type Listener = () => void;

export interface RosterSnapshot {
  characters: CharacterSummaryDto[];
  isLoading: boolean;
  error: string | null;
  pendingDeleteId: string | null;
}

export class RosterViewModel {
  private readonly characterModel: ICharacterModel;
  private readonly listeners = new Set<Listener>();

  public characters: CharacterSummaryDto[] = [];
  public isLoading = false;
  public error: string | null = null;
  public pendingDeleteId: string | null = null;

  public constructor(characterModel: ICharacterModel) {
    this.characterModel = characterModel;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): RosterSnapshot {
    return {
      characters: [...this.characters],
      isLoading: this.isLoading,
      error: this.error,
      pendingDeleteId: this.pendingDeleteId,
    };
  }

  public async loadCharacters(): Promise<void> {
    this.isLoading = true;
    this.error = null;
    this.notify();
    try {
      this.characters = await this.characterModel.list();
      this.error = null;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to load characters';
    } finally {
      this.isLoading = false;
      this.notify();
    }
  }

  public requestDelete(id: string): void {
    this.pendingDeleteId = id;
    this.error = null;
    this.notify();
  }

  public cancelDelete(): void {
    this.pendingDeleteId = null;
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
    if (
      this.characters.length === 0 &&
      this.pendingDeleteId === null &&
      this.error === null &&
      !this.isLoading
    ) {
      return;
    }
    this.characters = [];
    this.pendingDeleteId = null;
    this.error = null;
    this.isLoading = false;
    this.notify();
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

const sharedRosterViewModel = new RosterViewModel(new CharacterModel());

export function useRosterViewModel(): { vm: RosterViewModel; state: RosterSnapshot } {
  const [state, setState] = useState<RosterSnapshot>(() => sharedRosterViewModel.getSnapshot());

  useEffect(() => {
    return sharedRosterViewModel.subscribe(() => {
      setState(sharedRosterViewModel.getSnapshot());
    });
  }, []);

  return { vm: sharedRosterViewModel, state };
}
