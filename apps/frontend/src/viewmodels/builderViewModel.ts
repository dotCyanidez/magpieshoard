import type { ClassDto, SpeciesDto, SpellDto } from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { RulesModel, type IRulesModel } from '../models/rulesModel.js';

type Listener = () => void;

export interface BuilderSnapshot {
  speciesList: SpeciesDto[];
  selectedSpeciesId: string | null;
  selectedSpecies: SpeciesDto | null;
  speciesChoices: Record<string, string>;
  canContinueFromSpecies: boolean;
  classList: ClassDto[];
  spellList: SpellDto[];
  selectedClassId: string | null;
  selectedClass: ClassDto | null;
  previewLevel: number;
  classChoices: Record<string, string>;
  selectedSpellIds: string[];
  canContinueFromClass: boolean;
  isLoading: boolean;
  error: string | null;
}

export class BuilderViewModel {
  private readonly rulesModel: IRulesModel;
  private readonly listeners = new Set<Listener>();

  public speciesList: SpeciesDto[] = [];
  public selectedSpeciesId: string | null = null;
  public speciesChoices: Record<string, string> = {};

  public classList: ClassDto[] = [];
  public spellList: SpellDto[] = [];
  public selectedClassId: string | null = null;
  public previewLevel = 1;
  public classChoices: Record<string, string> = {};
  public selectedSpellIds: string[] = [];

  public isLoading = false;
  public error: string | null = null;

  public constructor(rulesModel: IRulesModel) {
    this.rulesModel = rulesModel;
  }

  public get selectedSpecies(): SpeciesDto | null {
    return this.speciesList.find((s) => s.id === this.selectedSpeciesId) ?? null;
  }

  public get canContinueFromSpecies(): boolean {
    const species = this.selectedSpecies;
    return Boolean(species && species.choices.every((g) => Boolean(this.speciesChoices[g.id])));
  }

  public get selectedClass(): ClassDto | null {
    return this.classList.find((c) => c.id === this.selectedClassId) ?? null;
  }

  public get canContinueFromClass(): boolean {
    const cls = this.selectedClass;
    return Boolean(cls && cls.choices.every((g) => Boolean(this.classChoices[g.id])));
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
      classList: this.classList,
      spellList: this.spellList,
      selectedClassId: this.selectedClassId,
      selectedClass: this.selectedClass,
      previewLevel: this.previewLevel,
      classChoices: { ...this.classChoices },
      selectedSpellIds: [...this.selectedSpellIds],
      canContinueFromClass: this.canContinueFromClass,
      isLoading: this.isLoading,
      error: this.error,
    };
  }

  public async loadSpecies(): Promise<void> {
    await this.runLoad(async () => {
      this.speciesList = await this.rulesModel.getSpecies();
    }, 'Failed to load species');
  }

  public async loadClasses(): Promise<void> {
    await this.runLoad(async () => {
      this.classList = await this.rulesModel.getClasses();
    }, 'Failed to load classes');
  }

  public async loadSpells(classId?: string): Promise<void> {
    await this.runLoad(async () => {
      this.spellList = await this.rulesModel.getSpells(classId);
    }, 'Failed to load spells');
  }

  public selectSpecies(speciesId: string): void {
    if (this.selectedSpeciesId !== speciesId) {
      this.selectedSpeciesId = speciesId;
      this.speciesChoices = {};
      this.notify();
    }
  }

  public setSpeciesChoice(groupId: string, optionId: string): void {
    this.speciesChoices = { ...this.speciesChoices, [groupId]: optionId };
    this.notify();
  }

  public selectClass(classId: string): void {
    if (this.selectedClassId !== classId) {
      this.selectedClassId = classId;
      this.classChoices = {};
      this.selectedSpellIds = [];
      this.notify();
    }
  }

  public setPreviewLevel(level: number): void {
    this.previewLevel = Math.min(20, Math.max(1, Math.trunc(level)));
    this.notify();
  }

  public setClassChoice(groupId: string, optionId: string): void {
    this.classChoices = { ...this.classChoices, [groupId]: optionId };
    this.notify();
  }

  public toggleSpell(spellId: string): void {
    this.selectedSpellIds = this.selectedSpellIds.includes(spellId)
      ? this.selectedSpellIds.filter((id) => id !== spellId)
      : [...this.selectedSpellIds, spellId];
    this.notify();
  }

  private async runLoad(task: () => Promise<void>, fallbackMsg: string): Promise<void> {
    this.isLoading = true;
    this.error = null;
    this.notify();
    try {
      await task();
    } catch (err) {
      this.error = err instanceof Error ? err.message : fallbackMsg;
    } finally {
      this.isLoading = false;
      this.notify();
    }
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
