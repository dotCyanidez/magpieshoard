import {
  RulesCodexResolver,
  SRD_SKILLS,
  deriveKnownLanguages,
  type AbilityKey,
  type CharacterDetailDto,
  type CharacterRulesContextInput,
  type CodexCategory,
  type ResolvedArchiveCodex,
  type ResolvedCharacterRulesCodex,
  type RulesCatalogBundle,
  type RulesLens,
  type SkillKey,
} from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { CharacterModel, type ICharacterModel } from '../models/characterModel.js';
import { RulesModel, type IRulesModel } from '../models/rulesModel.js';
import type { BuilderSnapshot } from './builderViewModel.js';

type Listener = () => void;

export type ArchiveDisplayMode = 'hub' | 'codex';

export interface RulesSnapshot {
  isLoading: boolean;
  isLoaded: boolean;
  error: string | null;
  activeLens: RulesLens;
  archiveMode: ArchiveDisplayMode;
  selectedCharacterId: string | null;
  activeCharacter: CharacterDetailDto | null;
  isLoadingCharacter: boolean;
  categoryFilter: CodexCategory | 'All';
  searchQuery: string;
  selectedEntryId: string | null;
  catalog: RulesCatalogBundle;
}

const VALID_SKILL_IDS = new Set<string>(SRD_SKILLS.map((s) => s.id));

function normalizeSkillId(raw: string): SkillKey | null {
  const normalized = raw
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
  return VALID_SKILL_IDS.has(normalized) ? (normalized as SkillKey) : null;
}

export class RulesViewModel {
  private readonly rulesModel: IRulesModel;
  private readonly characterModel: Pick<ICharacterModel, 'getById'>;
  private readonly resolver: RulesCodexResolver;
  private readonly listeners = new Set<Listener>();

  public isLoading = false;
  public isLoaded = false;
  public error: string | null = null;
  public activeLens: RulesLens = 'live';
  public archiveMode: ArchiveDisplayMode = 'hub';
  public selectedCharacterId: string | null = null;
  public activeCharacter: CharacterDetailDto | null = null;
  public isLoadingCharacter = false;
  public categoryFilter: CodexCategory | 'All' = 'All';
  public searchQuery = '';
  public selectedEntryId: string | null = null;

  public catalog: RulesCatalogBundle = {
    species: [],
    classes: [],
    backgrounds: [],
    spells: [],
    items: [],
    glossary: [],
  };

  public constructor(
    rulesModel: IRulesModel,
    characterModel: Pick<ICharacterModel, 'getById'>,
    resolver: RulesCodexResolver = new RulesCodexResolver(),
  ) {
    this.rulesModel = rulesModel;
    this.characterModel = characterModel;
    this.resolver = resolver;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): RulesSnapshot {
    return {
      isLoading: this.isLoading,
      isLoaded: this.isLoaded,
      error: this.error,
      activeLens: this.activeLens,
      archiveMode: this.archiveMode,
      selectedCharacterId: this.selectedCharacterId,
      activeCharacter: this.activeCharacter,
      isLoadingCharacter: this.isLoadingCharacter,
      categoryFilter: this.categoryFilter,
      searchQuery: this.searchQuery,
      selectedEntryId: this.selectedEntryId,
      catalog: this.catalog,
    };
  }

  public async loadCatalog(force = false): Promise<void> {
    if (this.isLoading || (this.isLoaded && !force)) return;
    this.isLoading = true;
    this.error = null;
    this.notify();

    try {
      const [species, classes, backgrounds, spells, items, glossary] = await Promise.all([
        this.rulesModel.getSpecies(),
        this.rulesModel.getClasses(),
        this.rulesModel.getBackgrounds(),
        this.rulesModel.getSpells(),
        this.rulesModel.getItems ? this.rulesModel.getItems() : Promise.resolve([]),
        this.rulesModel.getGlossary ? this.rulesModel.getGlossary() : Promise.resolve([]),
      ]);

      this.catalog = { species, classes, backgrounds, spells, items, glossary };
      this.isLoaded = true;
      this.error = null;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to load rules catalog';
    } finally {
      this.isLoading = false;
      this.notify();
    }
  }

  public async selectCharacter(characterId: string): Promise<void> {
    if (this.selectedCharacterId === characterId && this.activeCharacter?.id === characterId) {
      return;
    }
    this.selectedCharacterId = characterId;
    this.isLoadingCharacter = true;
    this.error = null;
    this.notify();

    try {
      const detail = await this.characterModel.getById(characterId);
      if (this.selectedCharacterId !== characterId) return;
      this.activeCharacter = detail;
      this.selectedEntryId = null;
      this.categoryFilter = 'All';
      this.error = null;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to load character rules context';
    } finally {
      this.isLoadingCharacter = false;
      this.notify();
    }
  }

  public clearCharacter(): void {
    if (this.selectedCharacterId === null && this.activeCharacter === null) return;
    this.selectedCharacterId = null;
    this.activeCharacter = null;
    this.isLoadingCharacter = false;
    this.notify();
  }

  public setLens(lens: RulesLens): void {
    if (this.activeLens === lens && (lens !== 'archive' || this.archiveMode === 'hub')) return;
    this.activeLens = lens;
    this.categoryFilter = 'All';
    this.searchQuery = '';
    this.selectedEntryId = null;
    if (lens === 'archive') {
      this.archiveMode = 'hub';
    }
    this.notify();
  }

  public setCategoryFilter(category: CodexCategory | 'All'): void {
    this.categoryFilter = category;
    this.notify();
  }

  public setSearchQuery(query: string): void {
    this.searchQuery = query;
    this.notify();
  }

  public selectEntry(entryId: string | null): void {
    this.selectedEntryId = entryId;
    this.notify();
  }

  public openArchiveCategory(category: CodexCategory | 'All', firstEntryId: string | null): void {
    this.activeLens = 'archive';
    this.archiveMode = 'codex';
    this.categoryFilter = category;
    this.searchQuery = '';
    this.selectedEntryId = firstEntryId;
    this.notify();
  }

  public openArchiveSearch(query: string): void {
    this.activeLens = 'archive';
    this.archiveMode = 'codex';
    this.categoryFilter = 'All';
    this.searchQuery = query;
    this.selectedEntryId = null;
    this.notify();
  }

  public returnToArchiveHub(): void {
    this.activeLens = 'archive';
    this.archiveMode = 'hub';
    this.searchQuery = '';
    this.categoryFilter = 'All';
    this.selectedEntryId = null;
    this.notify();
  }

  public resolveLiveCharacterCodex(
    character: CharacterDetailDto | null,
  ): ResolvedCharacterRulesCodex | null {
    if (!character || !this.isLoaded) return null;

    const species = this.catalog.species.find((s) => s.id === character.speciesId) ?? null;
    const classRules = this.catalog.classes.find((c) => c.id === character.classId) ?? null;
    const background =
      this.catalog.backgrounds.find((b) => b.id === character.backgroundId) ?? null;

    const proficientSkills = SRD_SKILLS.filter(
      (s) => character.derived.skills[s.id]?.proficient,
    ).map((s) => s.id);

    const proficientSaves = (
      Object.entries(character.derived.savingThrows) as Array<[AbilityKey, { proficient: boolean }]>
    )
      .filter(([, value]) => value.proficient)
      .map(([key]) => key);

    const knownLanguages = deriveKnownLanguages(species, character.choices);
    const spellIds = Array.from(
      new Set([...character.spells.preparedSpellIds, ...character.spells.knownSpellIds]),
    );

    const input: CharacterRulesContextInput = {
      name: character.name,
      level: character.level,
      species,
      classRules,
      background,
      subclassId: character.choices.subclassId,
      strengthScore: character.derived.abilities.STR.totalScore,
      proficientSkills,
      proficientSaves,
      knownLanguages,
      equipment: character.equipment,
      spellIds,
    };

    return this.resolver.resolveForCharacter(input, this.catalog);
  }

  public resolveBuilderDraftCodex(builder: BuilderSnapshot): ResolvedCharacterRulesCodex | null {
    if (!this.isLoaded) return null;

    const species =
      builder.selectedSpecies ??
      (builder.selectedSpeciesId
        ? (this.catalog.species.find((s) => s.id === builder.selectedSpeciesId) ?? null)
        : null);
    const classRules =
      builder.selectedClass ??
      (builder.selectedClassId
        ? (this.catalog.classes.find((c) => c.id === builder.selectedClassId) ?? null)
        : null);
    const background =
      builder.selectedBackground ??
      (builder.selectedBackgroundId
        ? (this.catalog.backgrounds.find((b) => b.id === builder.selectedBackgroundId) ?? null)
        : null);

    if (!species && !classRules && !background) return null;

    const skillSet = new Set<SkillKey>();
    for (const bgSkill of background?.skillProficiencies ?? []) {
      const parsed = normalizeSkillId(bgSkill);
      if (parsed) skillSet.add(parsed);
    }
    const allChoices = [
      ...Object.values(builder.speciesChoices),
      ...Object.values(builder.classChoices),
      ...Object.values(builder.backgroundChoices),
    ];
    for (const rawChoice of allChoices) {
      const parsed = normalizeSkillId(rawChoice);
      if (parsed) skillSet.add(parsed);
    }

    const proficientSaves: AbilityKey[] = [...(classRules?.savingThrowProficiencies ?? [])];
    const knownLanguages = deriveKnownLanguages(species);
    const strengthScore = builder.derivedAbilities.STR?.totalScore ?? 10;

    const equipment = builder.inventory.map((entry) => ({
      itemId: entry.item.id,
      name: entry.item.name,
      quantity: entry.quantity,
      equipped: entry.equipped,
      category: entry.item.category,
      weightLb: entry.item.weightLb,
      damage: entry.item.properties?.damage ?? null,
      acBase: entry.item.properties?.acBase ?? null,
      armorType: entry.item.properties?.armorType ?? null,
      maxDexBonus: entry.item.properties?.maxDexBonus ?? null,
      mastery: entry.item.mastery ?? entry.item.properties?.mastery ?? null,
      tooltip: entry.item.properties?.tooltip ?? entry.item.summary,
    }));

    const input: CharacterRulesContextInput = {
      name: builder.characterName.trim() || 'Unnamed Adventurer',
      level: builder.previewLevel || 1,
      species,
      classRules,
      background,
      strengthScore,
      proficientSkills: Array.from(skillSet),
      proficientSaves,
      knownLanguages,
      equipment,
      spellIds: builder.selectedSpellIds,
    };

    return this.resolver.resolveForCharacter(input, this.catalog);
  }

  public resolveArchiveCodex(): ResolvedArchiveCodex {
    return this.resolver.resolveArchive(this.catalog);
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

const sharedRulesViewModel = new RulesViewModel(new RulesModel(), new CharacterModel());

export function useRulesViewModel(): { vm: RulesViewModel; state: RulesSnapshot } {
  const [state, setState] = useState<RulesSnapshot>(() => sharedRulesViewModel.getSnapshot());

  useEffect(() => {
    return sharedRulesViewModel.subscribe(() => {
      setState(sharedRulesViewModel.getSnapshot());
    });
  }, []);

  return { vm: sharedRulesViewModel, state };
}
