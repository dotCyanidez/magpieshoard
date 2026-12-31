import {
  ABILITY_KEYS,
  calculatePointBuyRemaining,
  calculatePointBuySpent,
  canDecrementBaseScore,
  canIncrementBaseScore,
  canSetPointBuyScore,
  createDefaultAbilityScores,
  deriveAllAbilityScores,
  deriveCharacterSummary,
  getAvailableChoiceOptions,
  getAvailableStandardArrayValues,
  getRemainingStandardArrayValues,
  getSubclassUnlockLevel,
  getUnlockedClassFeatures,
  getUnlockedSubclass,
  getVisibleChoiceGroups,
  mapHomebrewClassToClassDto,
  mapHomebrewFeatToFeatDto,
  mapHomebrewSpeciesToSpeciesDto,
  parseBackgroundAbilityBonuses,
  POINT_BUY_MIN_SCORE,
  resolveEffectiveChoices,
  SpellcastingCalculator,
  STANDARD_ARRAY_VALUES,
  validatePointBuy,
  validateStandardArray,
  type AbilityGenerationMode,
  type AbilityKey,
  type AbilityScoreInput,
  type AbilityScoresMap,
  type AlignmentCode,
  type BackgroundDto,
  type CharacterDto,
  type ClassDto,
  type CreateCharacterDto,
  type CreateCharacterRequest,
  type CurrencyDto,
  type DerivedAbilityScore,
  type DerivedCharacterSummary,
  type EquipmentEntry,
  type FeatDto,
  type HpCalculationMode,
  type HpRollsMap,
  type InventoryEntry,
  type ItemDto,
  type RulesChoiceGroupDto,
  type RulesChoiceOptionDto,
  type SpeciesDto,
  type SpellDto,
  type StoryDto,
  type SubclassDto,
  type UnlockedFeatureEntry,
} from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { ApiClient } from '../models/apiClient.js';
import { CharacterModel, type IBuilderCharacterModel } from '../models/characterModel.js';
import {
  DraftStorageModel,
  type BuilderPartialState,
  type IDraftStorageModel,
} from '../models/draftStorageModel.js';
import { HomebrewModel, type IHomebrewModel } from '../models/homebrewModel.js';
import { RulesModel, type IRulesModel } from '../models/rulesModel.js';
import { sharedCookieConsentViewModel } from './cookieConsentViewModel.js';

export type { AbilityGenerationMode };

export type FinishCharacterResult =
  | { status: 'requires_auth' }
  | { status: 'saved'; character: CharacterDto }
  | { status: 'error'; message: string };

type Listener = () => void;

export type EquipmentOption = 'A' | 'B';

const MANUAL_MIN_SCORE = 3;
const MANUAL_MAX_SCORE = 18;

const CLASS_STARTER_KITS: Readonly<Record<string, Array<{ itemId: string; quantity: number }>>> = {
  paladin: [
    { itemId: 'chain-mail', quantity: 1 },
    { itemId: 'shield', quantity: 1 },
    { itemId: 'longsword', quantity: 1 },
    { itemId: 'javelin', quantity: 5 },
    { itemId: 'holy-symbol', quantity: 1 },
    { itemId: 'priests-pack', quantity: 1 },
  ],
  fighter: [
    { itemId: 'chain-mail', quantity: 1 },
    { itemId: 'shield', quantity: 1 },
    { itemId: 'longsword', quantity: 1 },
    { itemId: 'explorers-pack', quantity: 1 },
  ],
  ranger: [
    { itemId: 'studded-leather', quantity: 1 },
    { itemId: 'shortbow', quantity: 1 },
    { itemId: 'dagger', quantity: 2 },
    { itemId: 'explorers-pack', quantity: 1 },
  ],
  rogue: [
    { itemId: 'leather-armor', quantity: 1 },
    { itemId: 'rapier', quantity: 1 },
    { itemId: 'dagger', quantity: 2 },
    { itemId: 'thieves-tools', quantity: 1 },
  ],
  cleric: [
    { itemId: 'scale-mail', quantity: 1 },
    { itemId: 'shield', quantity: 1 },
    { itemId: 'holy-symbol', quantity: 1 },
    { itemId: 'priests-pack', quantity: 1 },
  ],
  barbarian: [
    { itemId: 'greataxe', quantity: 1 },
    { itemId: 'javelin', quantity: 4 },
    { itemId: 'explorers-pack', quantity: 1 },
  ],
};

const DEFAULT_STARTER_KIT: Array<{ itemId: string; quantity: number }> = [
  { itemId: 'quarterstaff', quantity: 1 },
  { itemId: 'dagger', quantity: 1 },
  { itemId: 'explorers-pack', quantity: 1 },
];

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

export interface ResumeDraftSummary {
  name: string;
  metaLine: string;
  savedAt: string;
}

export interface BuilderSnapshot {
  editingCharacterId: string | null;
  showResumeDraftModal: boolean;
  resumeDraftSummary: ResumeDraftSummary | null;
  speciesList: SpeciesDto[];
  visibleSpeciesList: SpeciesDto[];
  includeHomebrewSpecies: boolean;
  homebrewSpeciesCount: number;
  selectedSpeciesId: string | null;
  selectedSpecies: SpeciesDto | null;
  speciesChoices: Record<string, string>;
  canContinueFromSpecies: boolean;
  versatileFeatOptions: RulesChoiceOptionDto[];
  versatileSpellsByClass: Record<string, SpellDto[]>;
  homebrewLanguageOptions: RulesChoiceOptionDto[];
  homebrewSubspeciesByParent: Record<string, RulesChoiceOptionDto[]>;
  classList: ClassDto[];
  visibleClassList: ClassDto[];
  includeHomebrewClasses: boolean;
  homebrewClassCount: number;
  isLoadingHomebrew: boolean;
  homebrewError: string | null;
  spellList: SpellDto[];
  maxSpellSlotLevel: number;
  eligibleSpells: SpellDto[];
  selectedClassId: string | null;
  selectedClass: ClassDto | null;
  previewLevel: number;
  hpMode: HpCalculationMode;
  hpRolls: HpRollsMap;
  classChoices: Record<string, string>;
  selectedSubclassId: string | null;
  activeSubclass: SubclassDto | null;
  subclassUnlockLevel: number | null;
  unlockedClassFeatures: UnlockedFeatureEntry[];
  visibleClassChoiceGroups: RulesChoiceGroupDto[];
  missingClassChoiceLabels: string[];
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
  standardArrayAssignedCount: number;
  standardArrayRemainingValues: number[];
  canContinueFromAbilities: boolean;
  itemList: ItemDto[];
  classEquipmentOption: EquipmentOption;
  backgroundEquipmentOption: EquipmentOption;
  classOptionALabel: string;
  customInventoryItemIds: string[];
  inventory: InventoryEntry[];
  goldPieces: number;
  characterSummary: DerivedCharacterSummary;
  isSaving: boolean;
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
  hpMode: HpCalculationMode;
  hpRolls: HpRollsMap;
  classChoices: Record<string, string>;
  selectedSubclassId: string | null;
  selectedSpellIds: string[];
  selectedBackgroundId: string | null;
  backgroundChoices: Record<string, string>;
  characterName: string;
  story: StoryDto;
  abilityMode: AbilityGenerationMode;
  abilityScores: Record<AbilityKey, AbilityScoreInput>;
  classEquipmentOption: EquipmentOption;
  backgroundEquipmentOption: EquipmentOption;
  customInventoryItemIds: string[];
}

export class BuilderViewModel {
  private readonly rulesModel: IRulesModel;
  private readonly draftStorage: IDraftStorageModel;
  private readonly characterModel: IBuilderCharacterModel;
  private readonly homebrewModel?: IHomebrewModel;
  private readonly listeners = new Set<Listener>();
  private lastAttemptedEditId: string | null = null;
  private editDraftBackup: BuilderDraftFields | null = null;
  private editingCurrency: CurrencyDto | null = null;
  private hasChangedEquipmentInEdit = false;

  public editingCharacterId: string | null = null;
  public speciesList: SpeciesDto[] = [];
  public homebrewSpeciesList: SpeciesDto[] = [];
  public featList: FeatDto[] = [];
  public homebrewFeatList: FeatDto[] = [];
  public homebrewLanguageOptions: RulesChoiceOptionDto[] = [];
  public homebrewSubspeciesByParent: Record<string, RulesChoiceOptionDto[]> = {};
  public versatileSpellsByClass: Record<string, SpellDto[]> = {};
  public includeHomebrewSpecies = false;
  public selectedSpeciesId: string | null = null;
  public speciesChoices: Record<string, string> = {};

  public classList: ClassDto[] = [];
  public homebrewClassList: ClassDto[] = [];
  public includeHomebrewClasses = false;
  public isLoadingHomebrew = false;
  public homebrewError: string | null = null;
  public spellList: SpellDto[] = [];
  public selectedClassId: string | null = null;
  public previewLevel = 1;
  public hpMode: HpCalculationMode = 'fixed';
  public hpRolls: HpRollsMap = {};
  public classChoices: Record<string, string> = {};
  /** Preferred subclass (spec 004); the active one is resolved per level. */
  public selectedSubclassId: string | null = null;
  public selectedSpellIds: string[] = [];

  public backgroundList: BackgroundDto[] = [];
  public selectedBackgroundId: string | null = null;
  public backgroundChoices: Record<string, string> = {};
  public characterName = '';
  public story: StoryDto = { ...DEFAULT_STORY };

  public abilityMode: AbilityGenerationMode = 'point-buy';
  public abilityScores: Record<AbilityKey, AbilityScoreInput> = createDefaultAbilityScores();

  public itemList: ItemDto[] = [];
  public classEquipmentOption: EquipmentOption = 'A';
  public backgroundEquipmentOption: EquipmentOption = 'A';
  public customInventoryItemIds: string[] = [];

  public isSaving = false;
  public isLoading = false;
  public showResumeDraftModal = false;
  private hasPromptedResumeThisVisit = false;
  private activeLoadCount = 0;
  private readonly spellCalc = new SpellcastingCalculator();
  public error: string | null = null;

  public constructor(
    rulesModel: IRulesModel,
    characterModel: IBuilderCharacterModel = new CharacterModel(),
    draftStorage: IDraftStorageModel = new DraftStorageModel(),
    homebrewModel?: IHomebrewModel,
  ) {
    this.rulesModel = rulesModel;
    this.characterModel = characterModel;
    this.draftStorage = draftStorage;
    this.homebrewModel = homebrewModel;
    this.restorePartialDraft();
  }

  public get visibleSpeciesList(): SpeciesDto[] {
    return this.includeHomebrewSpecies
      ? [...this.speciesList, ...this.homebrewSpeciesList]
      : this.speciesList;
  }

  public get visibleClassList(): ClassDto[] {
    return this.includeHomebrewClasses
      ? [...this.classList, ...this.homebrewClassList]
      : this.classList;
  }

  public get selectedSpecies(): SpeciesDto | null {
    return (
      this.speciesList.find((s) => s.id === this.selectedSpeciesId) ??
      this.homebrewSpeciesList.find((s) => s.id === this.selectedSpeciesId) ??
      null
    );
  }

  public get versatileFeatOptions(): RulesChoiceOptionDto[] {
    const combined = [...this.featList, ...this.homebrewFeatList];
    const filtered = combined.filter(
      (feat) =>
        feat.id !== 'ability-score-improvement' &&
        feat.name.trim().toLowerCase() !== 'ability score improvement',
    );
    const seen = new Set<string>();
    const options: RulesChoiceOptionDto[] = [];
    for (const feat of filtered) {
      if (seen.has(feat.id)) continue;
      seen.add(feat.id);
      options.push({
        id: feat.id,
        label: feat.source === 'homebrew' ? `${feat.name} (Homebrew)` : feat.name,
        tooltip: feat.summary,
        detailSummary: feat.summary,
        detailDescription: feat.description,
      });
    }
    return options;
  }

  public get canContinueFromSpecies(): boolean {
    const species = this.selectedSpecies;
    if (!species) return false;
    const requiredGroupsOk = species.choices
      .filter((g) => g.required !== false)
      .every((g) => Boolean(this.speciesChoices[g.id]));
    if (!requiredGroupsOk) return false;

    const versatileFeat = this.speciesChoices['human-origin-feat'];
    if (versatileFeat === 'skilled') {
      if (
        !this.speciesChoices['human-skilled-1'] ||
        !this.speciesChoices['human-skilled-2'] ||
        !this.speciesChoices['human-skilled-3']
      ) {
        return false;
      }
    } else if (versatileFeat === 'grappler') {
      if (!this.speciesChoices['human-grappler-asi']) {
        return false;
      }
    } else if (
      versatileFeat === 'magic-initiate-cleric' ||
      versatileFeat === 'magic-initiate-druid' ||
      versatileFeat === 'magic-initiate-wizard'
    ) {
      if (
        !this.speciesChoices['human-mi-stat'] ||
        !this.speciesChoices['human-mi-cantrip-1'] ||
        !this.speciesChoices['human-mi-cantrip-2'] ||
        !this.speciesChoices['human-mi-spell-1']
      ) {
        return false;
      }
    }
    return true;
  }

  public get selectedClass(): ClassDto | null {
    return (
      this.classList.find((c) => c.id === this.selectedClassId) ??
      this.homebrewClassList.find((c) => c.id === this.selectedClassId) ??
      null
    );
  }

  public get canContinueFromClass(): boolean {
    return Boolean(this.selectedClass) && this.missingClassChoiceLabels.length === 0;
  }

  /** Lowest subclass unlock level of the selected class (null without subclasses). */
  public get subclassUnlockLevel(): number | null {
    const cls = this.selectedClass;
    return cls ? getSubclassUnlockLevel(cls) : null;
  }

  /** The subclass in effect at the preview level (auto-picks the first when none chosen). */
  public get activeSubclass(): SubclassDto | null {
    const cls = this.selectedClass;
    return cls ? getUnlockedSubclass(cls, this.previewLevel, this.selectedSubclassId) : null;
  }

  /** Class + subclass features unlocked at the preview level, in level order. */
  public get unlockedClassFeatures(): UnlockedFeatureEntry[] {
    const cls = this.selectedClass;
    return cls ? getUnlockedClassFeatures(cls, this.activeSubclass, this.previewLevel) : [];
  }

  /** Choice groups unlocked at the preview level, each with only its pickable options. */
  public get visibleClassChoiceGroups(): RulesChoiceGroupDto[] {
    const groups = this.rawVisibleClassChoiceGroups;
    return groups.map((group) => ({
      ...group,
      options: getAvailableChoiceOptions(group, groups, this.classChoices, this.previewLevel),
    }));
  }

  /** Labels of visible choice groups that still need a valid pick. */
  public get missingClassChoiceLabels(): string[] {
    const effective = this.effectiveClassChoices;
    return this.rawVisibleClassChoiceGroups
      .filter((group) => !effective[group.id])
      .map((group) => group.label);
  }

  private get rawVisibleClassChoiceGroups(): RulesChoiceGroupDto[] {
    const cls = this.selectedClass;
    return cls ? getVisibleChoiceGroups(cls, this.activeSubclass, this.previewLevel) : [];
  }

  /** Picks that count at the preview level (hidden or invalid picks are left out). */
  private get effectiveClassChoices(): Record<string, string> {
    return resolveEffectiveChoices(
      this.rawVisibleClassChoiceGroups,
      this.classChoices,
      this.previewLevel,
    );
  }

  public get maxSpellSlotLevel(): number {
    const cls = this.selectedClass;
    if (!cls?.spellcastingAbility) {
      return 0;
    }
    const slots = cls.spellcastingProgression
      ? this.spellCalc.getSpellSlotsForProgression(cls.spellcastingProgression, this.previewLevel)
      : this.spellCalc.getSpellSlotsForClass(cls.id, this.previewLevel);
    const levels = Object.keys(slots)
      .map(Number)
      .filter((lv) => Number.isFinite(lv));
    return levels.length > 0 ? Math.max(...levels) : 0;
  }

  public get eligibleSpells(): SpellDto[] {
    if (!this.selectedClass?.spellcastingAbility || this.spellList.length === 0) {
      return [];
    }
    const maxSlot = this.maxSpellSlotLevel;
    return this.spellList.filter((spell) => spell.level === 0 || spell.level <= maxSlot);
  }

  public get classOptionALabel(): string {
    const kit = CLASS_STARTER_KITS[this.selectedClassId ?? 'paladin'] ?? DEFAULT_STARTER_KIT;
    const itemById = new Map(this.itemList.map((item) => [item.id, item.name]));
    const formatId = (itemId: string): string =>
      itemById.get(itemId) ??
      itemId
        .split('-')
        .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ''))
        .join(' ');
    const parts = kit.map((piece) => {
      const label = formatId(piece.itemId);
      return piece.quantity > 1 ? `${label} (${piece.quantity})` : label;
    });
    return `${parts.join(', ')} + 9 GP`;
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
    if (this.abilityMode !== 'point-buy') return 0;
    try {
      return calculatePointBuySpent(ABILITY_KEYS.map((key) => this.abilityScores[key]));
    } catch {
      return 0;
    }
  }

  public get pointsRemaining(): number {
    if (this.abilityMode !== 'point-buy') return 0;
    try {
      return calculatePointBuyRemaining(ABILITY_KEYS.map((key) => this.abilityScores[key]));
    } catch {
      return 0;
    }
  }

  public get standardArrayRemainingValues(): number[] {
    return getRemainingStandardArrayValues(this.abilityScores);
  }

  public get standardArrayAssignedCount(): number {
    return validateStandardArray(this.abilityScores).assignedCount;
  }

  public get canContinueFromAbilities(): boolean {
    if (this.abilityMode === 'manual') {
      return ABILITY_KEYS.every((key) => {
        const score = this.abilityScores[key].baseScore;
        return Number.isInteger(score) && score >= MANUAL_MIN_SCORE && score <= MANUAL_MAX_SCORE;
      });
    }
    if (this.abilityMode === 'standard') {
      return validateStandardArray(this.abilityScores).valid;
    }
    return validatePointBuy(ABILITY_KEYS.map((key) => this.abilityScores[key])).valid;
  }

  public get inventory(): InventoryEntry[] {
    const byId = new Map(this.itemList.map((item) => [item.id, item]));
    const entries = new Map<string, InventoryEntry>();

    const addEntry = (itemId: string, quantity: number) => {
      const item = byId.get(itemId);
      if (!item) return;
      const existing = entries.get(itemId);
      if (existing) {
        existing.quantity += quantity;
      } else {
        entries.set(itemId, {
          item,
          quantity,
          equipped:
            item.category === 'armor' || item.category === 'shield' || item.category === 'weapon',
        });
      }
    };

    if (this.classEquipmentOption === 'A') {
      const kit = CLASS_STARTER_KITS[this.selectedClassId ?? 'paladin'] ?? DEFAULT_STARTER_KIT;
      for (const piece of kit) {
        addEntry(piece.itemId, piece.quantity);
      }
    }

    if (this.backgroundEquipmentOption === 'A') {
      if (this.selectedBackgroundId === 'criminal') {
        addEntry('thieves-tools', 1);
      } else {
        addEntry('healers-kit', 1);
      }
    }

    for (const customId of this.customInventoryItemIds) {
      addEntry(customId, 1);
    }

    return Array.from(entries.values());
  }

  public get goldPieces(): number {
    const classGold = this.classEquipmentOption === 'A' ? 9 : 150;
    const bgGold = this.backgroundEquipmentOption === 'A' ? 14 : 50;
    return classGold + bgGold;
  }

  public get characterSummary(): DerivedCharacterSummary {
    const currentInventory = this.inventory;
    const equippedArmor =
      currentInventory.find((e) => e.equipped && e.item.category === 'armor')?.item ?? null;
    const hasShield = currentInventory.some((e) => e.equipped && e.item.category === 'shield');

    const skillProficiencies = [
      ...(this.selectedBackground?.skillProficiencies ?? []),
      ...Object.values(this.speciesChoices),
      ...Object.values(this.effectiveClassChoices),
    ];

    const hasToughFeat = [
      ...Object.values(this.speciesChoices),
      ...Object.values(this.effectiveClassChoices),
    ].some((v) => v.toLowerCase().includes('tough'));

    const speciesHpBonus = this.selectedSpecies?.bonusHpPerLevel ?? 0;

    return deriveCharacterSummary({
      level: this.previewLevel,
      hitDie: this.selectedClass?.hitDie ?? 10,
      speedFt: this.selectedSpecies?.speedFt ?? 30,
      abilities: this.abilityScores,
      savingThrowProficiencies: this.selectedClass?.savingThrowProficiencies ?? [],
      skillProficiencies,
      equippedArmor,
      hasShield,
      unarmoredDefenseAbility: this.selectedClass?.unarmoredDefenseAbility ?? null,
      hpBonusPerLevel: (hasToughFeat ? 2 : 0) + speciesHpBonus,
      hpMode: this.hpMode,
      hpRolls: this.hpRolls,
      inventory: currentInventory,
    });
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
      editingCharacterId: this.editingCharacterId,
      showResumeDraftModal: this.showResumeDraftModal,
      resumeDraftSummary: this.showResumeDraftModal ? this.buildResumeDraftSummary() : null,
      speciesList: this.speciesList,
      visibleSpeciesList: this.visibleSpeciesList,
      includeHomebrewSpecies: this.includeHomebrewSpecies,
      homebrewSpeciesCount: this.homebrewSpeciesList.length,
      selectedSpeciesId: this.selectedSpeciesId,
      selectedSpecies: this.selectedSpecies,
      speciesChoices: { ...this.speciesChoices },
      canContinueFromSpecies: this.canContinueFromSpecies,
      versatileFeatOptions: this.versatileFeatOptions,
      versatileSpellsByClass: { ...this.versatileSpellsByClass },
      homebrewLanguageOptions: [...this.homebrewLanguageOptions],
      homebrewSubspeciesByParent: { ...this.homebrewSubspeciesByParent },
      classList: this.classList,
      visibleClassList: this.visibleClassList,
      includeHomebrewClasses: this.includeHomebrewClasses,
      homebrewClassCount: this.homebrewClassList.length,
      isLoadingHomebrew: this.isLoadingHomebrew,
      homebrewError: this.homebrewError,
      spellList: this.spellList,
      maxSpellSlotLevel: this.maxSpellSlotLevel,
      eligibleSpells: this.eligibleSpells,
      selectedClassId: this.selectedClassId,
      selectedClass: this.selectedClass,
      previewLevel: this.previewLevel,
      hpMode: this.hpMode,
      hpRolls: { ...this.hpRolls },
      classChoices: { ...this.classChoices },
      selectedSubclassId: this.selectedSubclassId,
      activeSubclass: this.activeSubclass,
      subclassUnlockLevel: this.subclassUnlockLevel,
      unlockedClassFeatures: this.unlockedClassFeatures,
      visibleClassChoiceGroups: this.visibleClassChoiceGroups,
      missingClassChoiceLabels: this.missingClassChoiceLabels,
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
      standardArrayAssignedCount: this.standardArrayAssignedCount,
      standardArrayRemainingValues: this.standardArrayRemainingValues,
      canContinueFromAbilities: this.canContinueFromAbilities,
      itemList: this.itemList,
      classEquipmentOption: this.classEquipmentOption,
      backgroundEquipmentOption: this.backgroundEquipmentOption,
      classOptionALabel: this.classOptionALabel,
      customInventoryItemIds: [...this.customInventoryItemIds],
      inventory: this.inventory,
      goldPieces: this.goldPieces,
      characterSummary: this.characterSummary,
      isSaving: this.isSaving,
      isLoading: this.isLoading,
      error: this.error,
    };
  }

  public async loadSpecies(): Promise<void> {
    await this.runLoad(async () => {
      const [species, feats] = await Promise.all([
        this.rulesModel.getSpecies(),
        this.rulesModel.getFeats ? this.rulesModel.getFeats().catch(() => []) : Promise.resolve([]),
      ]);
      this.speciesList = species;
      if (feats.length > 0) {
        this.featList = feats;
      }
    }, 'Failed to load species');
    if (this.includeHomebrewSpecies) {
      await this.loadHomebrewSpecies();
    }
    void this.loadHomebrewFeatsAndExtrasSilently();
  }

  public async loadVersatileSpells(classId: 'cleric' | 'druid' | 'wizard'): Promise<void> {
    if (this.versatileSpellsByClass[classId]?.length) return;
    try {
      const spells = await this.rulesModel.getSpells(classId);
      this.versatileSpellsByClass = {
        ...this.versatileSpellsByClass,
        [classId]: spells.filter((s) => s.level === 0 || s.level === 1),
      };
      this.notify();
    } catch {
      // Non-blocking: UI falls back gracefully if offline
    }
  }

  private async loadHomebrewFeatsAndExtrasSilently(): Promise<void> {
    if (!this.homebrewModel) return;
    try {
      const [featEntries, speciesEntries] = await Promise.all([
        this.homebrewModel.list('feat'),
        this.homebrewModel.list('species'),
      ]);
      this.homebrewFeatList = featEntries
        .filter((entry) => entry.type === 'feat')
        .map(mapHomebrewFeatToFeatDto);

      const subMap: Record<string, RulesChoiceOptionDto[]> = {};
      const extraLangs: RulesChoiceOptionDto[] = [];
      const seenLangs = new Set<string>();

      for (const entry of speciesEntries) {
        if (entry.type !== 'species') continue;
        const payload = (entry.payload ?? {}) as Record<string, unknown>;
        const parentIdRaw =
          typeof payload.parentSpeciesId === 'string'
            ? payload.parentSpeciesId
            : typeof payload.subspeciesOf === 'string'
              ? payload.subspeciesOf
              : '';
        const parentId = parentIdRaw.trim().toLowerCase();
        if (parentId) {
          const desc = entry.description.trim() || entry.shortDescription?.trim() || entry.name;
          const summary = entry.shortDescription?.trim() || desc.slice(0, 140);
          if (!subMap[parentId]) subMap[parentId] = [];
          subMap[parentId].push({
            id: entry.id,
            label: `${entry.name} (Homebrew)`,
            tooltip: summary,
            detailSummary: summary,
            detailDescription: desc,
          });
        }
        const rawLangs = Array.isArray(payload.languages) ? payload.languages : [];
        for (const lang of rawLangs) {
          if (typeof lang !== 'string') continue;
          const clean = lang.trim();
          const slug = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-');
          if (!clean || !slug || seenLangs.has(slug) || slug === 'common') continue;
          seenLangs.add(slug);
          extraLangs.push({
            id: slug,
            label: `${clean} (Homebrew)`,
            tooltip: `Custom homebrew language (${clean}).`,
          });
        }
      }

      this.homebrewSubspeciesByParent = subMap;
      this.homebrewLanguageOptions = extraLangs;
      this.notify();
    } catch {
      // Unauthenticated users simply see SRD feats/languages
    }
  }

  public async loadClasses(): Promise<void> {
    await this.runLoad(async () => {
      this.classList = await this.rulesModel.getClasses();
    }, 'Failed to load classes');
    if (this.includeHomebrewClasses) {
      await this.loadHomebrewClasses();
    }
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
      !this.characterModel.getById ||
      this.editingCharacterId === characterId ||
      this.lastAttemptedEditId === characterId
    ) {
      return;
    }
    this.lastAttemptedEditId = characterId;
    await this.runLoad(async () => {
      const detail = await this.characterModel.getById!(characterId);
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
      this.selectedSubclassId = detail.choices.subclassId ?? null;
      this.editingCurrency = detail.liveState?.currency
        ? {
            pp: detail.liveState.currency.pp ?? 0,
            gp: detail.liveState.currency.gp ?? 0,
            sp: detail.liveState.currency.sp ?? 0,
            cp: detail.liveState.currency.cp ?? 0,
          }
        : null;
      this.hasChangedEquipmentInEdit = false;
      this.selectedSpeciesId = detail.speciesId;
      this.speciesChoices = flattenChoices(detail.choices.speciesChoices);
      this.selectedClassId = detail.classId;
      this.previewLevel = detail.level;
      this.hpMode = detail.hpMode === 'rolled' ? 'rolled' : 'fixed';
      this.hpRolls = detail.hpRolls ? { ...detail.hpRolls } : {};
      this.classChoices = flattenChoices(detail.choices.classChoices);
      this.selectedSpellIds = Array.from(
        new Set([...detail.spells.knownSpellIds, ...detail.spells.preparedSpellIds]),
      );
      this.selectedBackgroundId = detail.backgroundId;
      this.backgroundChoices = flattenChoices(detail.choices.backgroundChoices);
      this.characterName = detail.name;
      this.story = { ...DEFAULT_STORY, ...detail.story };

      const restoredAbilities = createDefaultAbilityScores();
      for (const key of ABILITY_KEYS) {
        const saved = detail.abilityScores[key];
        if (saved) {
          restoredAbilities[key] = {
            ability: key,
            baseScore: saved.base,
            bonus: saved.bonus,
            otherModifier: saved.otherModifier,
            overrideScore: saved.overrideScore,
          };
        }
      }
      this.abilityScores = restoredAbilities;
      this.abilityMode = this.inferAbilityMode(restoredAbilities);
      this.hydrateEquipmentFromSaved(detail.classId, detail.backgroundId, detail.equipment);

      const preloadTasks: Array<Promise<void>> = [];
      if (this.speciesList.length === 0 && typeof this.rulesModel.getSpecies === 'function') {
        preloadTasks.push(
          this.rulesModel.getSpecies().then((list) => {
            this.speciesList = list;
          }),
        );
      }
      if (this.classList.length === 0 && typeof this.rulesModel.getClasses === 'function') {
        preloadTasks.push(
          this.rulesModel.getClasses().then((list) => {
            this.classList = list;
          }),
        );
      }
      if (
        this.backgroundList.length === 0 &&
        typeof this.rulesModel.getBackgrounds === 'function'
      ) {
        preloadTasks.push(
          this.rulesModel.getBackgrounds().then((list) => {
            this.backgroundList = list;
          }),
        );
      }
      if (this.itemList.length === 0 && typeof this.rulesModel.getItems === 'function') {
        preloadTasks.push(
          this.rulesModel.getItems().then((list) => {
            this.itemList = list;
          }),
        );
      }
      if (detail.speciesId.startsWith('hb-species-')) {
        this.includeHomebrewSpecies = true;
        preloadTasks.push(this.loadHomebrewSpecies());
      }
      if (detail.classId.startsWith('hb-class-')) {
        this.includeHomebrewClasses = true;
        preloadTasks.push(this.loadHomebrewClasses());
      }
      await Promise.all(preloadTasks);

      const loadedClass = this.selectedClass;
      if (
        typeof this.rulesModel.getSpells === 'function' &&
        (loadedClass?.spellcastingAbility || this.selectedSpellIds.length > 0)
      ) {
        this.spellList = await this.rulesModel.getSpells(detail.classId);
      }
    }, 'Failed to load character for editing');
  }

  public async setIncludeHomebrewSpecies(enabled: boolean): Promise<void> {
    this.includeHomebrewSpecies = enabled;
    this.homebrewError = null;
    this.notify();
    if (enabled) {
      await this.loadHomebrewSpecies();
    }
  }

  public async setIncludeHomebrewClasses(enabled: boolean): Promise<void> {
    this.includeHomebrewClasses = enabled;
    this.homebrewError = null;
    this.notify();
    if (enabled) {
      await this.loadHomebrewClasses();
    }
  }

  public async loadHomebrewSpecies(): Promise<void> {
    if (!this.homebrewModel) return;
    this.isLoadingHomebrew = true;
    this.homebrewError = null;
    this.notify();
    try {
      const entries = await this.homebrewModel.list('species');
      this.homebrewSpeciesList = entries
        .filter((entry) => entry.type === 'species')
        .map(mapHomebrewSpeciesToSpeciesDto);
    } catch (err) {
      this.homebrewError = err instanceof Error ? err.message : 'Failed to load homebrew species';
    } finally {
      this.isLoadingHomebrew = false;
      this.notify();
    }
  }

  public async loadHomebrewClasses(): Promise<void> {
    if (!this.homebrewModel) return;
    this.isLoadingHomebrew = true;
    this.homebrewError = null;
    this.notify();
    try {
      const entries = await this.homebrewModel.list('class');
      this.homebrewClassList = entries
        .filter((entry) => entry.type === 'class')
        .map(mapHomebrewClassToClassDto);
    } catch (err) {
      this.homebrewError = err instanceof Error ? err.message : 'Failed to load homebrew classes';
    } finally {
      this.isLoadingHomebrew = false;
      this.notify();
    }
  }

  public clearHomebrewOptions(): void {
    this.includeHomebrewSpecies = false;
    this.includeHomebrewClasses = false;
    this.homebrewSpeciesList = [];
    this.homebrewClassList = [];
    this.homebrewFeatList = [];
    this.homebrewLanguageOptions = [];
    this.homebrewSubspeciesByParent = {};
    this.homebrewError = null;
    this.notify();
  }

  private inferAbilityMode(scores: Record<AbilityKey, AbilityScoreInput>): AbilityGenerationMode {
    const matchesStandardArray = ABILITY_KEYS.every(
      (key) => scores[key].baseScore === STANDARD_ARRAY_SCORES[key],
    );
    if (matchesStandardArray) {
      return 'standard';
    }
    if (validatePointBuy(ABILITY_KEYS.map((key) => scores[key])).valid) {
      return 'point-buy';
    }
    return 'manual';
  }

  private hydrateEquipmentFromSaved(
    classId: string,
    backgroundId: string,
    savedEquipment: readonly EquipmentEntry[],
  ): void {
    const remaining = new Map<string, number>();
    for (const entry of savedEquipment) {
      if (entry.quantity > 0) {
        remaining.set(entry.itemId, (remaining.get(entry.itemId) ?? 0) + entry.quantity);
      }
    }

    const classKit = CLASS_STARTER_KITS[classId] ?? DEFAULT_STARTER_KIT;
    const hasClassKit = classKit.every(
      (piece) => (remaining.get(piece.itemId) ?? 0) >= piece.quantity,
    );
    if (hasClassKit) {
      this.classEquipmentOption = 'A';
      for (const piece of classKit) {
        remaining.set(piece.itemId, (remaining.get(piece.itemId) ?? 0) - piece.quantity);
      }
    } else {
      this.classEquipmentOption = 'B';
    }

    const bgStarterItemId = backgroundId === 'criminal' ? 'thieves-tools' : 'healers-kit';
    if ((remaining.get(bgStarterItemId) ?? 0) >= 1) {
      this.backgroundEquipmentOption = 'A';
      remaining.set(bgStarterItemId, (remaining.get(bgStarterItemId) ?? 0) - 1);
    } else {
      this.backgroundEquipmentOption = 'B';
    }

    const customIds: string[] = [];
    for (const [itemId, qty] of remaining.entries()) {
      for (let i = 0; i < qty; i += 1) {
        customIds.push(itemId);
      }
    }
    this.customInventoryItemIds = customIds;
  }

  public clearEditingCharacter(): void {
    const hadEditSession = this.editingCharacterId !== null || this.lastAttemptedEditId !== null;
    this.lastAttemptedEditId = null;

    if (!hadEditSession) {
      return;
    }

    if (this.editingCharacterId !== null) {
      this.editingCharacterId = null;
      this.selectedSubclassId = null;
      this.editingCurrency = null;
      this.hasChangedEquipmentInEdit = false;
      if (this.editDraftBackup) {
        this.restoreDraftFields(this.editDraftBackup);
        this.editDraftBackup = null;
      }
    }
    this.error = null;
    this.notify();
  }

  private captureDraftFields(): BuilderDraftFields {
    const abilityScoresCopy = {} as Record<AbilityKey, AbilityScoreInput>;
    for (const key of ABILITY_KEYS) {
      abilityScoresCopy[key] = { ...this.abilityScores[key] };
    }
    return {
      selectedSpeciesId: this.selectedSpeciesId,
      speciesChoices: { ...this.speciesChoices },
      selectedClassId: this.selectedClassId,
      previewLevel: this.previewLevel,
      hpMode: this.hpMode,
      hpRolls: { ...this.hpRolls },
      classChoices: { ...this.classChoices },
      selectedSubclassId: this.selectedSubclassId,
      selectedSpellIds: [...this.selectedSpellIds],
      selectedBackgroundId: this.selectedBackgroundId,
      backgroundChoices: { ...this.backgroundChoices },
      characterName: this.characterName,
      story: { ...this.story },
      abilityMode: this.abilityMode,
      abilityScores: abilityScoresCopy,
      classEquipmentOption: this.classEquipmentOption,
      backgroundEquipmentOption: this.backgroundEquipmentOption,
      customInventoryItemIds: [...this.customInventoryItemIds],
    };
  }

  private restoreDraftFields(draft: BuilderDraftFields): void {
    this.selectedSpeciesId = draft.selectedSpeciesId;
    this.speciesChoices = { ...draft.speciesChoices };
    this.selectedClassId = draft.selectedClassId;
    this.previewLevel = draft.previewLevel;
    this.hpMode = draft.hpMode;
    this.hpRolls = { ...draft.hpRolls };
    this.classChoices = { ...draft.classChoices };
    this.selectedSubclassId = draft.selectedSubclassId ?? null;
    this.selectedSpellIds = [...draft.selectedSpellIds];
    this.selectedBackgroundId = draft.selectedBackgroundId;
    this.backgroundChoices = { ...draft.backgroundChoices };
    this.characterName = draft.characterName;
    this.story = { ...draft.story };
    this.abilityMode = draft.abilityMode;
    const restoredScores = {} as Record<AbilityKey, AbilityScoreInput>;
    for (const key of ABILITY_KEYS) {
      restoredScores[key] = { ...draft.abilityScores[key] };
    }
    this.abilityScores = restoredScores;
    this.classEquipmentOption = draft.classEquipmentOption;
    this.backgroundEquipmentOption = draft.backgroundEquipmentOption;
    this.customInventoryItemIds = [...draft.customInventoryItemIds];
  }

  public async loadItems(): Promise<void> {
    if (!this.rulesModel.getItems) return;
    await this.runLoad(async () => {
      this.itemList = (await this.rulesModel.getItems?.()) ?? [];
    }, 'Failed to load equipment items');
  }

  public setClassEquipmentOption(option: EquipmentOption): void {
    this.classEquipmentOption = option;
    if (this.editingCharacterId !== null) {
      this.hasChangedEquipmentInEdit = true;
    }
    this.commitUserChange();
  }

  public setBackgroundEquipmentOption(option: EquipmentOption): void {
    this.backgroundEquipmentOption = option;
    if (this.editingCharacterId !== null) {
      this.hasChangedEquipmentInEdit = true;
    }
    this.commitUserChange();
  }

  public addCustomItem(itemId: string): void {
    if (!itemId) return;
    this.customInventoryItemIds = [...this.customInventoryItemIds, itemId];
    this.commitUserChange();
  }

  public removeCustomItem(itemId: string): void {
    const idx = this.customInventoryItemIds.indexOf(itemId);
    if (idx >= 0) {
      this.customInventoryItemIds = [
        ...this.customInventoryItemIds.slice(0, idx),
        ...this.customInventoryItemIds.slice(idx + 1),
      ];
      this.commitUserChange();
    }
  }

  public selectSpecies(speciesId: string): void {
    if (this.selectedSpeciesId !== speciesId) {
      this.selectedSpeciesId = speciesId;
      this.speciesChoices = {};
      this.commitUserChange();
    }
  }

  public setSpeciesChoice(groupId: string, optionId: string): void {
    const next: Record<string, string> = { ...this.speciesChoices, [groupId]: optionId };

    // When changing Human Versatile feat, clear previous feat-specific sub-choices
    if (groupId === 'human-origin-feat') {
      delete next['human-skilled-1'];
      delete next['human-skilled-2'];
      delete next['human-skilled-3'];
      delete next['human-grappler-asi'];
      delete next['human-mi-stat'];
      delete next['human-mi-cantrip-1'];
      delete next['human-mi-cantrip-2'];
      delete next['human-mi-spell-1'];
      if (optionId === 'magic-initiate-cleric') void this.loadVersatileSpells('cleric');
      else if (optionId === 'magic-initiate-druid') void this.loadVersatileSpells('druid');
      else if (optionId === 'magic-initiate-wizard') void this.loadVersatileSpells('wizard');
    }

    // Prevent duplicate proficiency between Human Skillful and Skilled feat slots
    if (groupId === 'human-skill' && optionId) {
      for (const slot of ['human-skilled-1', 'human-skilled-2', 'human-skilled-3']) {
        if (next[slot] === optionId) {
          delete next[slot];
        }
      }
    }

    // Prevent choosing the same extra language twice
    if (groupId === 'species-language-1' && next['species-language-2'] === optionId) {
      delete next['species-language-2'];
    } else if (groupId === 'species-language-2' && next['species-language-1'] === optionId) {
      delete next['species-language-1'];
    }

    // Prevent choosing the same Magic Initiate cantrip twice
    if (groupId === 'human-mi-cantrip-1' && next['human-mi-cantrip-2'] === optionId) {
      delete next['human-mi-cantrip-2'];
    } else if (groupId === 'human-mi-cantrip-2' && next['human-mi-cantrip-1'] === optionId) {
      delete next['human-mi-cantrip-1'];
    }

    this.speciesChoices = next;
    this.commitUserChange();
  }

  public selectClass(classId: string): void {
    if (this.selectedClassId !== classId) {
      this.selectedClassId = classId;
      this.selectedSubclassId = null;
      this.classChoices = {};
      this.selectedSpellIds = [];
      const nextHitDie = this.selectedClass?.hitDie;
      if (nextHitDie) {
        const clampedRolls: HpRollsMap = {};
        for (const [key, value] of Object.entries(this.hpRolls)) {
          clampedRolls[key] = Math.max(1, Math.min(nextHitDie, Math.trunc(value)));
        }
        this.hpRolls = clampedRolls;
      }
      this.commitUserChange();
    }
  }

  public setHpMode(mode: HpCalculationMode): void {
    if (this.hpMode === mode) return;
    this.hpMode = mode;
    this.commitUserChange();
  }

  public setHpRollForLevel(level: number, value: number): void {
    const lv = Math.trunc(level);
    if (lv < 2 || lv > 20 || !Number.isFinite(value)) return;
    const hitDie = this.selectedClass?.hitDie ?? 10;
    const clamped = Math.max(1, Math.min(hitDie, Math.trunc(value)));
    this.hpRolls = { ...this.hpRolls, [String(lv)]: clamped };
    this.commitUserChange();
  }

  public setPreviewLevel(level: number): void {
    const clamped = Math.min(20, Math.max(1, Math.trunc(level)));
    this.previewLevel = clamped;
    // Prune any selected spells that exceed the maximum unlocked spell slot level
    if (this.selectedClass?.spellcastingProgression && this.spellList.length > 0) {
      const slots = this.spellCalc.getSpellSlotsForProgression(
        this.selectedClass.spellcastingProgression,
        clamped,
      );
      const maxSlotLevel = Math.max(0, ...Object.keys(slots).map(Number));
      const spellById = new Map(this.spellList.map((s) => [s.id, s]));
      this.selectedSpellIds = this.selectedSpellIds.filter((id) => {
        const spell = spellById.get(id);
        return !spell || spell.level === 0 || spell.level <= maxSlotLevel;
      });
    }
    this.commitUserChange();
  }

  public setClassChoice(groupId: string, optionId: string): void {
    this.classChoices = { ...this.classChoices, [groupId]: optionId };
    this.commitUserChange();
  }

  public setSubclass(subclassId: string): void {
    const cls = this.selectedClass;
    if (!cls?.subclasses.some((sc) => sc.id === subclassId)) return;
    this.selectedSubclassId = subclassId;
    this.commitUserChange();
  }

  public toggleSpell(spellId: string): void {
    this.selectedSpellIds = this.selectedSpellIds.includes(spellId)
      ? this.selectedSpellIds.filter((id) => id !== spellId)
      : [...this.selectedSpellIds, spellId];
    this.commitUserChange();
  }

  public selectBackground(backgroundId: string): void {
    if (this.selectedBackgroundId !== backgroundId) {
      this.selectedBackgroundId = backgroundId;
      this.backgroundChoices = {};
      this.syncBackgroundAbilityBonuses();
      this.commitUserChange();
    }
  }

  public setBackgroundChoice(groupId: string, optionId: string): void {
    this.backgroundChoices = { ...this.backgroundChoices, [groupId]: optionId };
    this.syncBackgroundAbilityBonuses();
    // Keep Step III background equipment choice synced with Step V
    if (groupId.toLowerCase().includes('equipment')) {
      this.backgroundEquipmentOption = optionId.toLowerCase().includes('gold') ? 'B' : 'A';
    }
    this.commitUserChange();
  }

  public setAbilityMode(mode: AbilityGenerationMode): void {
    if (this.abilityMode === mode) {
      return;
    }
    this.error = null;
    this.abilityMode = mode;
    if (mode === 'standard') {
      this.resetStandardArrayAbilities();
      return;
    }
    if (mode === 'point-buy') {
      this.resetAbilities();
      return;
    }
    // Manual mode: ensure any unassigned (0) or out-of-range scores default cleanly to 8
    const next = {} as Record<AbilityKey, AbilityScoreInput>;
    for (const key of ABILITY_KEYS) {
      const current = this.abilityScores[key];
      const baseScore =
        Number.isInteger(current.baseScore) &&
        current.baseScore >= MANUAL_MIN_SCORE &&
        current.baseScore <= MANUAL_MAX_SCORE
          ? current.baseScore
          : POINT_BUY_MIN_SCORE;
      next[key] = { ...current, baseScore };
    }
    this.abilityScores = next;
    this.commitUserChange();
  }

  public setAbilityBaseScore(ability: AbilityKey, value: number): void {
    const current = this.abilityScores[ability];
    if (this.abilityMode === 'standard') {
      if (value === 0) {
        if (current.baseScore === 0) return;
        this.abilityScores = {
          ...this.abilityScores,
          [ability]: { ...current, baseScore: 0 },
        };
        this.commitUserChange();
        return;
      }
      if (!STANDARD_ARRAY_VALUES.includes(value)) {
        return;
      }
      const available = getAvailableStandardArrayValues(this.abilityScores, ability);
      if (!available.includes(value)) {
        return;
      }
      if (current.baseScore === value) {
        return;
      }
      this.abilityScores = {
        ...this.abilityScores,
        [ability]: { ...current, baseScore: value },
      };
      this.error = null;
      this.commitUserChange();
      return;
    }

    if (this.abilityMode === 'point-buy') {
      if (!canSetPointBuyScore(current.baseScore, value, this.pointsRemaining)) {
        return;
      }
      if (current.baseScore === value) {
        return;
      }
      this.abilityScores = {
        ...this.abilityScores,
        [ability]: { ...current, baseScore: value },
      };
      this.error = null;
      this.commitUserChange();
      return;
    }

    if (!Number.isFinite(value)) {
      return;
    }
    const clamped = Math.min(MANUAL_MAX_SCORE, Math.max(MANUAL_MIN_SCORE, Math.trunc(value)));
    if (current.baseScore === clamped) {
      return;
    }
    this.abilityScores = {
      ...this.abilityScores,
      [ability]: { ...current, baseScore: clamped },
    };
    this.error = null;
    this.commitUserChange();
  }

  public incrementAbility(ability: AbilityKey): void {
    if (this.abilityMode === 'standard') {
      return;
    }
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
    this.commitUserChange();
  }

  public decrementAbility(ability: AbilityKey): void {
    if (this.abilityMode === 'standard') {
      return;
    }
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
    this.commitUserChange();
  }

  public setAbilityOtherModifier(ability: AbilityKey, value: number): void {
    const clamped = Number.isFinite(value) ? Math.min(10, Math.max(-10, Math.trunc(value))) : 0;
    this.abilityScores = {
      ...this.abilityScores,
      [ability]: { ...this.abilityScores[ability], otherModifier: clamped },
    };
    this.commitUserChange();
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
    this.commitUserChange();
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
    this.commitUserChange();
  }

  public resetStandardArrayAbilities(): void {
    const next = {} as Record<AbilityKey, AbilityScoreInput>;
    for (const key of ABILITY_KEYS) {
      next[key] = {
        ...this.abilityScores[key],
        baseScore: 0,
      };
    }
    this.abilityScores = next;
    this.commitUserChange();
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
    this.commitUserChange();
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
    this.commitUserChange();
  }

  public setUseAlignment(useAlignment: boolean): void {
    this.story = {
      ...this.story,
      useAlignment,
      alignment: useAlignment ? this.story.alignment : null,
    };
    this.commitUserChange();
  }

  public setAlignment(alignment: AlignmentCode | null): void {
    this.story = { ...this.story, alignment };
    this.commitUserChange();
  }

  public updateAppearance(fields: Partial<AppearanceFields>): void {
    this.story = { ...this.story, ...fields };
    this.commitUserChange();
  }

  public setBackstory(backstory: string): void {
    this.story = { ...this.story, backstory: backstory.slice(0, 5000) };
    this.commitUserChange();
  }

  public buildCreatePayload(): CreateCharacterDto {
    const wrapChoices = (map: Record<string, string>): Record<string, string[]> => {
      const result: Record<string, string[]> = {};
      for (const [groupId, optionId] of Object.entries(map)) {
        if (optionId) {
          result[groupId] = [optionId];
        }
      }
      return result;
    };

    const equipment: EquipmentEntry[] = this.inventory.map((entry) => ({
      itemId: entry.item.id,
      name: entry.item.name,
      quantity: entry.quantity,
      equipped: entry.equipped,
      category: entry.item.category,
      weightLb: entry.item.weightLb,
      damage: entry.item.properties?.damage ?? entry.item.damageDice ?? null,
      acBase: entry.item.properties?.acBase ?? entry.item.armorClassBase ?? null,
      armorType: entry.item.properties?.armorType ?? entry.item.armorType ?? null,
      maxDexBonus: entry.item.properties?.maxDexBonus ?? null,
      mastery: entry.item.properties?.mastery ?? entry.item.mastery ?? null,
      tooltip: entry.item.properties?.tooltip ?? entry.item.summary,
    }));

    const selectedSpells = Array.from(new Set(this.selectedSpellIds));

    return {
      name: this.characterName.trim() || 'Unnamed Adventurer',
      level: this.previewLevel,
      speciesIndex: this.selectedSpeciesId ?? 'human',
      subspeciesIndex: null,
      classIndex: this.selectedClassId ?? 'paladin',
      subclassIndex: this.activeSubclass?.id ?? null,
      backgroundIndex: this.selectedBackgroundId ?? 'soldier',
      abilityMode: this.abilityMode,
      hpMode: this.hpMode,
      hpRolls: { ...this.hpRolls },
      bio: {
        useAlignment: this.story.useAlignment,
        alignmentIndex: this.story.useAlignment ? this.story.alignment : null,
        hair: this.story.hair.trim() || null,
        skin: this.story.skin.trim() || null,
        eyes: this.story.eyes.trim() || null,
        height: this.story.height.trim() || null,
        age: this.story.age.trim() || null,
        gender: this.story.gender.trim() || null,
        backstory: this.story.backstory.trim() || null,
      },
      abilityScores: ABILITY_KEYS.map((key) => ({ ...this.abilityScores[key] })),
      choices: {
        speciesChoices: wrapChoices(this.speciesChoices),
        classChoices: wrapChoices(this.effectiveClassChoices),
        backgroundChoices: wrapChoices(this.backgroundChoices),
        subclassId: this.activeSubclass?.id ?? null,
      },
      spells: {
        knownSpellIds: selectedSpells,
        preparedSpellIds: selectedSpells,
      },
      equipment,
      currency: { pp: 0, gp: this.goldPieces, sp: 0, cp: 0 },
    };
  }

  public buildUpdateRequest(): CreateCharacterRequest {
    const dto = this.buildCreatePayload();
    const abilityMap = {} as AbilityScoresMap;
    for (const key of ABILITY_KEYS) {
      const score = this.abilityScores[key];
      abilityMap[key] = {
        base: score.baseScore,
        bonus: score.bonus,
        otherModifier: score.otherModifier,
        overrideScore: score.overrideScore,
      };
    }

    return {
      name: dto.name,
      speciesId: dto.speciesIndex,
      classId: dto.classIndex,
      level: dto.level,
      backgroundId: dto.backgroundIndex,
      abilityMode: this.abilityMode,
      hpMode: this.hpMode,
      hpRolls: { ...this.hpRolls },
      choices: dto.choices ?? {
        speciesChoices: {},
        classChoices: {},
        backgroundChoices: {},
        subclassId: this.activeSubclass?.id ?? null,
      },
      abilityScores: abilityMap,
      story: {
        useAlignment: this.story.useAlignment,
        alignment: this.story.useAlignment ? this.story.alignment : null,
        hair: this.story.hair.trim(),
        skin: this.story.skin.trim(),
        eyes: this.story.eyes.trim(),
        height: this.story.height.trim(),
        age: this.story.age.trim(),
        gender: this.story.gender.trim(),
        backstory: this.story.backstory.trim(),
      },
      equipment: dto.equipment ?? [],
      spells: dto.spells ?? { knownSpellIds: [], preparedSpellIds: [] },
      currency:
        !this.hasChangedEquipmentInEdit && this.editingCurrency
          ? { ...this.editingCurrency }
          : dto.currency,
    };
  }

  public resetDraft(): void {
    this.draftStorage.clear();
    this.editingCharacterId = null;
    this.selectedSubclassId = null;
    this.editingCurrency = null;
    this.hasChangedEquipmentInEdit = false;
    this.editDraftBackup = null;
    this.selectedSpeciesId = null;
    this.speciesChoices = {};
    this.selectedClassId = null;
    this.previewLevel = 1;
    this.hpMode = 'fixed';
    this.hpRolls = {};
    this.classChoices = {};
    this.selectedSpellIds = [];
    this.selectedBackgroundId = null;
    this.backgroundChoices = {};
    this.characterName = '';
    this.story = { ...DEFAULT_STORY };
    this.abilityMode = 'point-buy';
    this.abilityScores = createDefaultAbilityScores();
    this.classEquipmentOption = 'A';
    this.backgroundEquipmentOption = 'A';
    this.customInventoryItemIds = [];
    this.showResumeDraftModal = false;
    this.error = null;
    this.notify();
  }

  public onBuilderRouteChange(pathname: string, isEditMode: boolean): void {
    const inBuilder = pathname.startsWith('/builder');
    if (!inBuilder) {
      this.hasPromptedResumeThisVisit = false;
      if (this.showResumeDraftModal) {
        this.showResumeDraftModal = false;
        this.notify();
      }
      return;
    }

    if (isEditMode) {
      if (this.showResumeDraftModal) {
        this.showResumeDraftModal = false;
        this.notify();
      }
      return;
    }

    if (pathname === '/builder/species' && !this.hasPromptedResumeThisVisit) {
      this.hasPromptedResumeThisVisit = true;
      if (this.hasMeaningfulSavedDraft()) {
        this.showResumeDraftModal = true;
        this.notify();
      }
    }
  }

  public continueSavedDraft(): void {
    this.hasPromptedResumeThisVisit = true;
    if (!this.showResumeDraftModal) return;
    this.showResumeDraftModal = false;
    this.notify();
  }

  public startOverFresh(): void {
    this.hasPromptedResumeThisVisit = true;
    this.resetDraft();
  }

  private hasMeaningfulSavedDraft(): boolean {
    const saved = this.draftStorage.load();
    if (!saved) return false;
    return Boolean(
      this.selectedSpeciesId ||
      this.selectedClassId ||
      this.selectedBackgroundId ||
      this.characterName.trim().length > 0,
    );
  }

  private buildResumeDraftSummary(): ResumeDraftSummary {
    const saved = this.draftStorage.load();
    const titleCase = (id: string) =>
      id
        .split('-')
        .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ''))
        .join(' ');
    const speciesLabel =
      this.selectedSpecies?.name ??
      (this.selectedSpeciesId ? titleCase(this.selectedSpeciesId) : null);
    const classLabel =
      this.selectedClass?.name ?? (this.selectedClassId ? titleCase(this.selectedClassId) : null);
    const bgLabel =
      this.selectedBackground?.name ??
      (this.selectedBackgroundId ? titleCase(this.selectedBackgroundId) : null);

    const parts = [`Level ${this.previewLevel}`];
    if (speciesLabel) parts.push(speciesLabel);
    if (classLabel) parts.push(classLabel);
    else if (speciesLabel) parts.push('No class yet');
    if (bgLabel) parts.push(bgLabel);

    return {
      name: this.characterName.trim() || 'Unnamed Adventurer',
      metaLine: parts.join(' · '),
      savedAt: saved?.savedAt ?? new Date().toISOString(),
    };
  }

  public clearPendingAutoSave(): void {
    const draft = this.draftStorage.load();
    if (!draft?.pendingAutoSave) return;
    this.draftStorage.save({
      ...draft,
      pendingAutoSave: false,
    });
  }

  public async finishAndOpenSheet(isAuthenticated: boolean): Promise<FinishCharacterResult> {
    if (this.isSaving) {
      return { status: 'error', message: 'Save already in progress' };
    }

    if (!this.canContinueFromAbilities) {
      const message =
        this.abilityMode === 'standard'
          ? 'Assign all 6 Standard Array ability scores (8, 10, 12, 13, 14, 15) before saving.'
          : this.abilityMode === 'manual'
            ? 'Keep all manual ability base scores between 3 and 18 before saving.'
            : 'Adjust Point Buy ability scores within the 27-point budget before saving.';
      this.error = message;
      this.notify();
      return { status: 'error', message };
    }

    const payload = this.buildCreatePayload();

    if (!isAuthenticated) {
      if (this.editingCharacterId === null) {
        this.draftStorage.save({
          payload,
          pendingAutoSave: true,
          savedAt: new Date().toISOString(),
          builderState: this.buildPartialState(),
        });
      }
      return { status: 'requires_auth' };
    }

    this.isSaving = true;
    this.error = null;
    this.notify();

    try {
      if (this.editingCharacterId !== null && typeof this.characterModel.update === 'function') {
        const updated = await this.characterModel.update(
          this.editingCharacterId,
          this.buildUpdateRequest(),
        );
        this.clearEditingCharacter();
        return {
          status: 'saved',
          character: {
            id: updated.id,
            userId: updated.userId,
            name: updated.name,
            level: updated.level,
            speciesIndex: updated.speciesId,
            subspeciesIndex: null,
            classIndex: updated.classId,
            subclassIndex: updated.choices.subclassId ?? null,
            backgroundIndex: updated.backgroundId,
            bio: payload.bio,
            abilityScores: payload.abilityScores,
            liveState: {
              currentHp: updated.liveState.currentHp,
              tempHp: updated.liveState.tempHp,
              expendedHitDice: updated.liveState.expendedHitDice,
              deathSaveSuccesses: updated.liveState.deathSaves.successes,
              deathSaveFailures: updated.liveState.deathSaves.failures,
              pp: updated.liveState.currency.pp,
              gp: updated.liveState.currency.gp,
              sp: updated.liveState.currency.sp,
              cp: updated.liveState.currency.cp,
            },
            createdAt: updated.createdAt,
            updatedAt: updated.updatedAt,
          },
        };
      }

      const character = await this.characterModel.create(payload);
      this.resetDraft();
      return { status: 'saved', character };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save character';
      this.error = message;
      return { status: 'error', message };
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public async completePendingAutoSave(): Promise<CharacterDto | null> {
    const draft = this.draftStorage.load();
    if (!draft?.pendingAutoSave || this.isSaving) {
      return null;
    }

    this.isSaving = true;
    this.error = null;
    this.notify();

    try {
      const character = await this.characterModel.create(draft.payload);
      this.resetDraft();
      return character;
    } catch (err) {
      // Clear pendingAutoSave so a failed auto-save doesn't hijack future logins
      this.draftStorage.save({ ...draft, pendingAutoSave: false });
      this.error = err instanceof Error ? err.message : 'Failed to auto-save character draft';
      return null;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  private buildPartialState(): BuilderPartialState {
    const abilityScoresCopy = {} as Record<AbilityKey, AbilityScoreInput>;
    for (const key of ABILITY_KEYS) {
      abilityScoresCopy[key] = { ...this.abilityScores[key] };
    }
    return {
      selectedSpeciesId: this.selectedSpeciesId,
      speciesChoices: { ...this.speciesChoices },
      selectedClassId: this.selectedClassId,
      previewLevel: this.previewLevel,
      hpMode: this.hpMode,
      hpRolls: { ...this.hpRolls },
      classChoices: { ...this.classChoices },
      selectedSubclassId: this.selectedSubclassId,
      selectedSpellIds: [...this.selectedSpellIds],
      selectedBackgroundId: this.selectedBackgroundId,
      backgroundChoices: { ...this.backgroundChoices },
      characterName: this.characterName,
      story: { ...this.story },
      abilityMode: this.abilityMode,
      abilityScores: abilityScoresCopy,
      classEquipmentOption: this.classEquipmentOption,
      backgroundEquipmentOption: this.backgroundEquipmentOption,
      customInventoryItemIds: [...this.customInventoryItemIds],
    };
  }

  private persistPartialDraft(): void {
    const existing = this.draftStorage.load();
    this.draftStorage.save({
      payload: this.buildCreatePayload(),
      pendingAutoSave: existing?.pendingAutoSave ?? false,
      savedAt: new Date().toISOString(),
      builderState: this.buildPartialState(),
    });
  }

  private restorePartialDraft(): void {
    const saved = this.draftStorage.load()?.builderState;
    if (!saved) return;

    this.selectedSpeciesId = saved.selectedSpeciesId ?? null;
    this.speciesChoices = saved.speciesChoices ? { ...saved.speciesChoices } : {};
    this.selectedClassId = saved.selectedClassId ?? null;
    this.previewLevel =
      typeof saved.previewLevel === 'number'
        ? Math.min(20, Math.max(1, Math.trunc(saved.previewLevel)))
        : 1;
    this.hpMode = saved.hpMode === 'rolled' ? 'rolled' : 'fixed';
    this.hpRolls = saved.hpRolls && typeof saved.hpRolls === 'object' ? { ...saved.hpRolls } : {};
    this.classChoices = saved.classChoices ? { ...saved.classChoices } : {};
    this.selectedSubclassId =
      typeof saved.selectedSubclassId === 'string' ? saved.selectedSubclassId : null;
    this.selectedSpellIds = Array.isArray(saved.selectedSpellIds)
      ? [...saved.selectedSpellIds]
      : [];
    this.selectedBackgroundId = saved.selectedBackgroundId ?? null;
    this.backgroundChoices = saved.backgroundChoices ? { ...saved.backgroundChoices } : {};
    this.characterName = typeof saved.characterName === 'string' ? saved.characterName : '';
    this.story = saved.story ? { ...DEFAULT_STORY, ...saved.story } : { ...DEFAULT_STORY };
    this.abilityMode = saved.abilityMode ?? 'point-buy';
    if (saved.abilityScores) {
      const restored = createDefaultAbilityScores();
      for (const key of ABILITY_KEYS) {
        if (saved.abilityScores[key]) {
          restored[key] = { ...restored[key], ...saved.abilityScores[key] };
        }
      }
      this.abilityScores = restored;
    }
    this.classEquipmentOption = saved.classEquipmentOption ?? 'A';
    this.backgroundEquipmentOption = saved.backgroundEquipmentOption ?? 'A';
    this.customInventoryItemIds = Array.isArray(saved.customInventoryItemIds)
      ? [...saved.customInventoryItemIds]
      : [];
  }

  private commitUserChange(): void {
    if (this.editingCharacterId === null) {
      this.persistPartialDraft();
    }
    this.notify();
  }

  private async runLoad(task: () => Promise<void>, fallbackMsg: string): Promise<void> {
    this.activeLoadCount += 1;
    this.isLoading = true;
    this.error = null;
    this.notify();
    try {
      await task();
    } catch (err) {
      this.error = err instanceof Error ? err.message : fallbackMsg;
    } finally {
      this.activeLoadCount = Math.max(0, this.activeLoadCount - 1);
      this.isLoading = this.activeLoadCount > 0;
      this.notify();
    }
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

const sharedBuilderApiClient = new ApiClient(undefined, sharedCookieConsentViewModel);
const sharedBuilderViewModel = new BuilderViewModel(
  new RulesModel(sharedBuilderApiClient),
  new CharacterModel(sharedBuilderApiClient),
  new DraftStorageModel(),
  new HomebrewModel(sharedBuilderApiClient),
);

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
