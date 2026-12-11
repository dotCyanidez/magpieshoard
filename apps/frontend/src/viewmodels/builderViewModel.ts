import type { SpeciesDto } from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { RulesModel, type IRulesModel } from '../models/rulesModel.js';

type Listener = () => void;

export interface BuilderSnapshot {
  speciesList: SpeciesDto[];
  selectedSpeciesId: string | null;
  selectedSpecies: SpeciesDto | null;
  speciesChoices: Record<string, string>;
  canContinueFromSpecies: boolean;
  isLoading: boolean;
  error: string | null;
}

export class BuilderViewModel {
  private readonly rulesModel: IRulesModel;
  private readonly listeners = new Set<Listener>();

  public speciesList: SpeciesDto[] = [];
  public selectedSpeciesId: string | null = null;
  public speciesChoices: Record<string, string> = {};
  public isLoading = false;
  public error: string | null = null;

  public constructor(rulesModel: IRulesModel) {
    this.rulesModel = rulesModel;
  }

  public get selectedSpecies(): SpeciesDto | null {
    if (!this.selectedSpeciesId) return null;
    return this.speciesList.find((s) => s.id === this.selectedSpeciesId) ?? null;
  }

  public get canContinueFromSpecies(): boolean {
    const species = this.selectedSpecies;
    if (!species) return false;
    return species.choices.every((group) => Boolean(this.speciesChoices[group.id]));
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): BuilderSnapshot {
    return {
      speciesList: this.speciesList,
      selectedSpeciesId: this.selectedSpeciesId,
      selectedSpecies: this.selectedSpecies,
      speciesChoices: { ...this.speciesChoices },
      canContinueFromSpecies: this.canContinueFromSpecies,
      isLoading: this.isLoading,
      error: this.error,
    };
  }

  public async loadSpecies(): Promise<void> {
    this.isLoading = true;
    this.error = null;
    this.notify();
    try {
      this.speciesList = await this.rulesModel.getSpecies();
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to load species';
    } finally {
      this.isLoading = false;
      this.notify();
    }
  }

  public selectSpecies(speciesId: string): void {
    if (this.selectedSpeciesId !== speciesId) {
      this.selectedSpeciesId = speciesId;
      this.speciesChoices = {};
      this.notify();
    }
  }

  public setSpeciesChoice(groupId: string, optionId: string): void {
    this.speciesChoices = {
      ...this.speciesChoices,
      [groupId]: optionId,
    };
    this.notify();
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

const sharedBuilderViewModel = new BuilderViewModel(new RulesModel());

export function useBuilderViewModel(): { vm: BuilderViewModel; state: BuilderSnapshot } {
  const [state, setState] = useState<BuilderSnapshot>(() => sharedBuilderViewModel.getSnapshot());

  useEffect(() => {
    const unsubscribe = sharedBuilderViewModel.subscribe(() => {
      setState(sharedBuilderViewModel.getSnapshot());
    });
    if (sharedBuilderViewModel.speciesList.length === 0 && !sharedBuilderViewModel.isLoading) {
      void sharedBuilderViewModel.loadSpecies();
    }
    return unsubscribe;
  }, []);

  return { vm: sharedBuilderViewModel, state };
}
