import {
  ABILITY_KEYS,
  calculatePointBuyRemaining,
  calculatePointBuySpent,
  canDecrementBaseScore,
  canIncrementBaseScore,
  createDefaultAbilityScores,
  deriveAllAbilityScores,
  parseBackgroundAbilityBonuses,
  POINT_BUY_MIN_SCORE,
  validatePointBuy,
  type AbilityKey,
  type AbilityScoreInput,
  type AlignmentCode,
  type BackgroundDto,
  type ClassDto,
  type DerivedAbilityScore,
  type SpeciesDto,
  type SpellDto,
  type StoryDto,
} from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { RulesModel, type IRulesModel } from '../models/rulesModel.js';

type Listener = () => void;

export type AbilityGenerationMode = 'standard' | 'point-buy' | 'manual';

const MANUAL_MIN_SCORE = 3;
const MANUAL_MAX_SCORE = 18;

const STANDARD_ARRAY_SCORES: Readonly<Record<AbilityKey, number>> = {
  STR: 15,
  DEX: 14,
  CON: 13,
  INT: 12,
  WIS: 10,
  CHA: 8,
};

export type AppearanceFields = Pick<
  StoryDto,
  'hair' | 'skin' | 'eyes' | 'height' | 'age' | 'gender'
>;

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
  backgroundList: BackgroundDto[];
  selectedBackgroundId: string | null;
  selectedBackground: BackgroundDto | null;
  backgroundChoices: Record<string, string>;
  characterName: string;
  story: StoryDto;
  canContinueFromBackground: boolean;
  abilityMode: AbilityGenerationMode;
  abilityScores: Record<AbilityKey, AbilityScoreInput>;
  derivedAbilities: Record<AbilityKey, DerivedAbilityScore>;
  pointsSpent: number;
  pointsRemaining: number;
  canContinueFromAbilities: boolean;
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

  public backgroundList: BackgroundDto[] = [];
  public selectedBackgroundId: string | null = null;
  public backgroundChoices: Record<string, string> = {};
  public characterName = '';
  public story: StoryDto = { ...DEFAULT_STORY };

  public abilityMode: AbilityGenerationMode = 'point-buy';
  public abilityScores: Record<AbilityKey, AbilityScoreInput> = createDefaultAbilityScores();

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

  public get derivedAbilities(): Record<AbilityKey, DerivedAbilityScore> {
    return deriveAllAbilityScores(ABILITY_KEYS.map((key) => this.abilityScores[key]));
  }

  public get pointsSpent(): number {
    if (this.abilityMode === 'manual') return 0;
    return calculatePointBuySpent(ABILITY_KEYS.map((key) => this.abilityScores[key]));
  }

  public get pointsRemaining(): number {
    if (this.abilityMode === 'manual') return 0;
    return calculatePointBuyRemaining(ABILITY_KEYS.map((key) => this.abilityScores[key]));
  }

  public get canContinueFromAbilities(): boolean {
    if (this.abilityMode === 'manual') {
      return ABILITY_KEYS.every((key) => {
        const score = this.abilityScores[key].baseScore;
        return Number.isInteger(score) && score >= MANUAL_MIN_SCORE && score <= MANUAL_MAX_SCORE;
      });
    }
    return validatePointBuy(ABILITY_KEYS.map((key) => this.abilityScores[key])).valid;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): BuilderSnapshot {
    const abilityScoresCopy = {} as Record<AbilityKey, AbilityScoreInput>;
    for (const key of ABILITY_KEYS) {
      abilityScoresCopy[key] = { ...this.abilityScores[key] };
    }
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
      backgroundList: this.backgroundList,
      selectedBackgroundId: this.selectedBackgroundId,
      selectedBackground: this.selectedBackground,
      backgroundChoices: { ...this.backgroundChoices },
      characterName: this.characterName,
      story: { ...this.story },
      canContinueFromBackground: this.canContinueFromBackground,
      abilityMode: this.abilityMode,
      abilityScores: abilityScoresCopy,
      derivedAbilities: this.derivedAbilities,
      pointsSpent: this.pointsSpent,
      pointsRemaining: this.pointsRemaining,
      canContinueFromAbilities: this.canContinueFromAbilities,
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
      this.syncBackgroundAbilityBonuses();
      this.notify();
    }
  }

  public setBackgroundChoice(groupId: string, optionId: string): void {
    this.backgroundChoices = { ...this.backgroundChoices, [groupId]: optionId };
    this.syncBackgroundAbilityBonuses();
    this.notify();
  }

  public setAbilityMode(mode: AbilityGenerationMode): void {
    this.abilityMode = mode;
    if (mode === 'standard') {
      this.applyStandardArray();
      return;
    }
    if (mode === 'point-buy') {
      this.resetAbilities();
      return;
    }
    this.notify();
  }

  public incrementAbility(ability: AbilityKey): void {
    const current = this.abilityScores[ability];
    const allowed =
      this.abilityMode === 'manual'
        ? current.baseScore < MANUAL_MAX_SCORE
        : canIncrementBaseScore(current.baseScore, this.pointsRemaining);
    if (!allowed) {
      return;
    }
    this.abilityScores = {
      ...this.abilityScores,
      [ability]: { ...current, baseScore: current.baseScore + 1 },
    };
    this.notify();
  }

  public decrementAbility(ability: AbilityKey): void {
    const current = this.abilityScores[ability];
    const allowed =
      this.abilityMode === 'manual'
        ? current.baseScore > MANUAL_MIN_SCORE
        : canDecrementBaseScore(current.baseScore);
    if (!allowed) {
      return;
    }
    this.abilityScores = {
      ...this.abilityScores,
      [ability]: { ...current, baseScore: current.baseScore - 1 },
    };
    this.notify();
  }

  public setAbilityOtherModifier(ability: AbilityKey, value: number): void {
    const clamped = Number.isFinite(value) ? Math.min(10, Math.max(-10, Math.trunc(value))) : 0;
    this.abilityScores = {
      ...this.abilityScores,
      [ability]: { ...this.abilityScores[ability], otherModifier: clamped },
    };
    this.notify();
  }

  public setAbilityOverrideScore(ability: AbilityKey, value: number | null): void {
    const overrideScore =
      value === null || !Number.isFinite(value)
        ? null
        : Math.min(30, Math.max(1, Math.trunc(value)));
    this.abilityScores = {
      ...this.abilityScores,
      [ability]: { ...this.abilityScores[ability], overrideScore },
    };
    this.notify();
  }

  public applyStandardArray(): void {
    const next = {} as Record<AbilityKey, AbilityScoreInput>;
    for (const key of ABILITY_KEYS) {
      next[key] = {
        ...this.abilityScores[key],
        baseScore: STANDARD_ARRAY_SCORES[key],
      };
    }
    this.abilityScores = next;
    this.notify();
  }

  public resetAbilities(): void {
    const next = {} as Record<AbilityKey, AbilityScoreInput>;
    for (const key of ABILITY_KEYS) {
      next[key] = {
        ...this.abilityScores[key],
        baseScore: POINT_BUY_MIN_SCORE,
        otherModifier: 0,
        overrideScore: null,
      };
    }
    this.abilityScores = next;
    this.notify();
  }

  private syncBackgroundAbilityBonuses(): void {
    const bg = this.selectedBackground;
    const bonusGroup = bg?.choices.find((g) => g.id.includes('ability-bonus'));
    const chosenOptionId = bonusGroup ? this.backgroundChoices[bonusGroup.id] : undefined;
    const parsed = parseBackgroundAbilityBonuses(chosenOptionId);

    const next = {} as Record<AbilityKey, AbilityScoreInput>;
    for (const key of ABILITY_KEYS) {
      next[key] = {
        ...this.abilityScores[key],
        bonus: parsed[key] ?? 0,
      };
    }
    this.abilityScores = next;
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
