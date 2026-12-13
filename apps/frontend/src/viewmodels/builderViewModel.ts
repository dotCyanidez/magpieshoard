import type {
  AlignmentCode,
  BackgroundDto,
  ClassDto,
  SpeciesDto,
  SpellDto,
  StoryDto,
} from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { CharacterModel, type ICharacterModel } from '../models/characterModel.js';
import { RulesModel, type IRulesModel } from '../models/rulesModel.js';

type Listener = () => void;

export type AppearanceFields = Pick<
  StoryDto,
  'hair' | 'skin' | 'eyes' | 'height' | 'age' | 'gender'
>;

export interface BuilderSnapshot {
  editingCharacterId: string | null;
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
  backgroundList: BackgroundDto[];
  selectedBackgroundId: string | null;
  selectedBackground: BackgroundDto | null;
  backgroundChoices: Record<string, string>;
  characterName: string;
  story: StoryDto;
  canContinueFromBackground: boolean;
  isLoading: boolean;
  error: string | null;
}

const DEFAULT_STORY: StoryDto = {
  useAlignment: false,
  alignment: null,
  hair: '',
  skin: '',
  eyes: '',
  height: '',
  age: '',
  gender: '',
  backstory: '',
};

interface BuilderDraftFields {
  selectedSpeciesId: string | null;
  speciesChoices: Record<string, string>;
  selectedClassId: string | null;
  previewLevel: number;
  classChoices: Record<string, string>;
  selectedSpellIds: string[];
  selectedBackgroundId: string | null;
  backgroundChoices: Record<string, string>;
  characterName: string;
  story: StoryDto;
}

export class BuilderViewModel {
  private readonly rulesModel: IRulesModel;
  private readonly characterModel?: ICharacterModel;
  private readonly listeners = new Set<Listener>();
  private lastAttemptedEditId: string | null = null;
  private editDraftBackup: BuilderDraftFields | null = null;

  public editingCharacterId: string | null = null;
  public speciesList: SpeciesDto[] = [];
  public selectedSpeciesId: string | null = null;
  public speciesChoices: Record<string, string> = {};

  public classList: ClassDto[] = [];
  public spellList: SpellDto[] = [];
  public selectedClassId: string | null = null;
  public previewLevel = 1;
  public classChoices: Record<string, string> = {};
  public selectedSpellIds: string[] = [];

  public backgroundList: BackgroundDto[] = [];
  public selectedBackgroundId: string | null = null;
  public backgroundChoices: Record<string, string> = {};
  public characterName = '';
  public story: StoryDto = { ...DEFAULT_STORY };

  public isLoading = false;
  public error: string | null = null;

  public constructor(rulesModel: IRulesModel, characterModel?: ICharacterModel) {
    this.rulesModel = rulesModel;
    this.characterModel = characterModel;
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

  public get selectedBackground(): BackgroundDto | null {
    return this.backgroundList.find((b) => b.id === this.selectedBackgroundId) ?? null;
  }

  public get canContinueFromBackground(): boolean {
    const bg = this.selectedBackground;
    return Boolean(
      bg &&
      this.characterName.trim().length > 0 &&
      bg.choices.every((g) => Boolean(this.backgroundChoices[g.id])),
    );
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): BuilderSnapshot {
    return {
      editingCharacterId: this.editingCharacterId,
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
      backgroundList: this.backgroundList,
      selectedBackgroundId: this.selectedBackgroundId,
      selectedBackground: this.selectedBackground,
      backgroundChoices: { ...this.backgroundChoices },
      characterName: this.characterName,
      story: { ...this.story },
      canContinueFromBackground: this.canContinueFromBackground,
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

  public async loadBackgrounds(): Promise<void> {
    await this.runLoad(async () => {
      this.backgroundList = await this.rulesModel.getBackgrounds();
    }, 'Failed to load backgrounds');
  }

  public async loadCharacterForEdit(characterId: string): Promise<void> {
    if (
      !this.characterModel ||
      this.editingCharacterId === characterId ||
      this.lastAttemptedEditId === characterId
    ) {
      return;
    }
    this.lastAttemptedEditId = characterId;
    await this.runLoad(async () => {
      const detail = await this.characterModel!.getById(characterId);
      const flattenChoices = (map: Record<string, string[]>): Record<string, string> => {
        const result: Record<string, string> = {};
        for (const [groupId, options] of Object.entries(map)) {
          if (options[0]) result[groupId] = options[0];
        }
        return result;
      };

      if (this.editingCharacterId === null && this.editDraftBackup === null) {
        this.editDraftBackup = this.captureDraftFields();
      }

      this.editingCharacterId = detail.id;
      this.selectedSpeciesId = detail.speciesId;
      this.speciesChoices = flattenChoices(detail.choices.speciesChoices);
      this.selectedClassId = detail.classId;
      this.previewLevel = detail.level;
      this.classChoices = flattenChoices(detail.choices.classChoices);
      this.selectedSpellIds = Array.from(
        new Set([...detail.spells.knownSpellIds, ...detail.spells.preparedSpellIds]),
      );
      this.selectedBackgroundId = detail.backgroundId;
      this.backgroundChoices = flattenChoices(detail.choices.backgroundChoices);
      this.characterName = detail.name;
      this.story = { ...detail.story };
    }, 'Failed to load character for editing');
  }

  public clearEditingCharacter(): void {
    const hadEditSession = this.editingCharacterId !== null || this.lastAttemptedEditId !== null;
    this.lastAttemptedEditId = null;

    if (!hadEditSession) {
      return;
    }

    if (this.editingCharacterId !== null) {
      this.editingCharacterId = null;
      if (this.editDraftBackup) {
        this.restoreDraftFields(this.editDraftBackup);
        this.editDraftBackup = null;
      }
    }
    this.error = null;
    this.notify();
  }

  private captureDraftFields(): BuilderDraftFields {
    return {
      selectedSpeciesId: this.selectedSpeciesId,
      speciesChoices: { ...this.speciesChoices },
      selectedClassId: this.selectedClassId,
      previewLevel: this.previewLevel,
      classChoices: { ...this.classChoices },
      selectedSpellIds: [...this.selectedSpellIds],
      selectedBackgroundId: this.selectedBackgroundId,
      backgroundChoices: { ...this.backgroundChoices },
      characterName: this.characterName,
      story: { ...this.story },
    };
  }

  private restoreDraftFields(draft: BuilderDraftFields): void {
    this.selectedSpeciesId = draft.selectedSpeciesId;
    this.speciesChoices = { ...draft.speciesChoices };
    this.selectedClassId = draft.selectedClassId;
    this.previewLevel = draft.previewLevel;
    this.classChoices = { ...draft.classChoices };
    this.selectedSpellIds = [...draft.selectedSpellIds];
    this.selectedBackgroundId = draft.selectedBackgroundId;
    this.backgroundChoices = { ...draft.backgroundChoices };
    this.characterName = draft.characterName;
    this.story = { ...draft.story };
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

  public selectBackground(backgroundId: string): void {
    if (this.selectedBackgroundId !== backgroundId) {
      this.selectedBackgroundId = backgroundId;
      this.backgroundChoices = {};
      this.notify();
    }
  }

  public setBackgroundChoice(groupId: string, optionId: string): void {
    this.backgroundChoices = { ...this.backgroundChoices, [groupId]: optionId };
    this.notify();
  }

  public setCharacterName(name: string): void {
    this.characterName = name.slice(0, 80);
    this.notify();
  }

  public setUseAlignment(useAlignment: boolean): void {
    this.story = {
      ...this.story,
      useAlignment,
      alignment: useAlignment ? this.story.alignment : null,
    };
    this.notify();
  }

  public setAlignment(alignment: AlignmentCode | null): void {
    this.story = { ...this.story, alignment };
    this.notify();
  }

  public updateAppearance(fields: Partial<AppearanceFields>): void {
    this.story = { ...this.story, ...fields };
    this.notify();
  }

  public setBackstory(backstory: string): void {
    this.story = { ...this.story, backstory: backstory.slice(0, 5000) };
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

const sharedBuilderViewModel = new BuilderViewModel(new RulesModel(), new CharacterModel());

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
