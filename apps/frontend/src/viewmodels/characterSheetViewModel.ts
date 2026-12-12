import {
  CombatCalculator,
  deriveKnownLanguages,
  type AbilityKey,
  type BackgroundDto,
  type CharacterDetailDto,
  type ClassDto,
  type CurrencyDto,
  type DerivedWeaponActionDto,
  type EquipmentEntry,
  type ItemDto,
  type PatchLiveStateRequest,
  type RulesFeatureDto,
  type SpeciesDto,
  type SpellDto,
} from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { CharacterModel, type ICharacterModel } from '../models/characterModel.js';
import { RulesModel, type IRulesModel } from '../models/rulesModel.js';

export type RailTabIndex = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type SpellLevelFilter = 'all' | number;

type Listener = () => void;

export interface CharacterSheetSnapshot {
  character: CharacterDetailDto | null;
  species: SpeciesDto | null;
  classRules: ClassDto | null;
  background: BackgroundDto | null;
  spellsCatalog: SpellDto[];
  itemsCatalog: ItemDto[];
  weaponActions: DerivedWeaponActionDto[];
  actionFeatures: RulesFeatureDto[];
  bonusActionFeatures: RulesFeatureDto[];
  subclassFeatures: RulesFeatureDto[];
  knownLanguages: string[];
  activeRailTab: RailTabIndex;
  spellLevelFilter: SpellLevelFilter;
  isRestModalOpen: boolean;
  isLoading: boolean;
  isSaving: boolean;
  hasFailedPatch: boolean;
  error: string | null;
}

export class CharacterSheetViewModel {
  private readonly characterModel: ICharacterModel;
  private readonly rulesModel?: IRulesModel;
  private readonly combatCalc: CombatCalculator;
  private readonly listeners = new Set<Listener>();
  private loadRequestSeq = 0;
  private lastFailedPatch: PatchLiveStateRequest | null = null;

  public character: CharacterDetailDto | null = null;
  public species: SpeciesDto | null = null;
  public classRules: ClassDto | null = null;
  public background: BackgroundDto | null = null;
  public spellsCatalog: SpellDto[] = [];
  public itemsCatalog: ItemDto[] = [];
  public activeRailTab: RailTabIndex = 1;
  public spellLevelFilter: SpellLevelFilter = 'all';
  public isRestModalOpen = false;
  public isLoading = false;
  public isSaving = false;
  public error: string | null = null;

  public constructor(
    characterModel: ICharacterModel,
    rulesModel?: IRulesModel,
    combatCalc = new CombatCalculator(),
  ) {
    this.characterModel = characterModel;
    this.rulesModel = rulesModel;
    this.combatCalc = combatCalc;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): CharacterSheetSnapshot {
    const unlockedSubclassFeatures = this.getUnlockedSubclassFeatures();
    const unlockedClassFeatures = this.getUnlockedClassFeatures();
    const classified = this.combatCalc.classifyActionFeatures([
      ...unlockedClassFeatures,
      ...unlockedSubclassFeatures,
    ]);
    const weaponActions = this.character
      ? this.combatCalc.deriveWeaponActions(this.character.equipment, this.character.derived)
      : [];
    const knownLanguages = deriveKnownLanguages(this.species, this.character?.choices);

    return {
      character: this.character,
      species: this.species,
      classRules: this.classRules,
      background: this.background,
      spellsCatalog: this.spellsCatalog,
      itemsCatalog: this.itemsCatalog,
      weaponActions,
      actionFeatures: classified.actions,
      bonusActionFeatures: classified.bonusActions,
      subclassFeatures: unlockedSubclassFeatures,
      knownLanguages,
      activeRailTab: this.activeRailTab,
      spellLevelFilter: this.spellLevelFilter,
      isRestModalOpen: this.isRestModalOpen,
      isLoading: this.isLoading,
      isSaving: this.isSaving,
      hasFailedPatch: this.lastFailedPatch !== null,
      error: this.error,
    };
  }

  public async loadCharacter(id: string): Promise<void> {
    const requestSeq = ++this.loadRequestSeq;
    const switchingCharacter = this.character !== null && this.character.id !== id;
    if (switchingCharacter) {
      this.character = null;
      this.species = null;
      this.classRules = null;
      this.background = null;
      this.isRestModalOpen = false;
      this.activeRailTab = 1;
      this.spellLevelFilter = 'all';
    }
    this.lastFailedPatch = null;
    this.isLoading = true;
    this.error = null;
    this.notify();

    try {
      const detail = await this.characterModel.getById(id);
      if (requestSeq !== this.loadRequestSeq) return;
      this.character = detail;
      this.error = null;

      if (this.rulesModel) {
        await this.loadRulesContext(detail, requestSeq);
      }
    } catch (err) {
      if (requestSeq !== this.loadRequestSeq) return;
      if (this.character?.id !== id) {
        this.character = null;
      }
      this.error = err instanceof Error ? err.message : 'Failed to load character sheet';
    } finally {
      if (requestSeq === this.loadRequestSeq) {
        this.isLoading = false;
        this.notify();
      }
    }
  }

  public reset(): void {
    this.loadRequestSeq += 1;
    if (
      this.character === null &&
      this.species === null &&
      this.classRules === null &&
      this.background === null &&
      !this.isRestModalOpen &&
      !this.isLoading &&
      !this.isSaving &&
      this.error === null &&
      this.lastFailedPatch === null &&
      this.activeRailTab === 1 &&
      this.spellLevelFilter === 'all'
    ) {
      return;
    }
    this.character = null;
    this.species = null;
    this.classRules = null;
    this.background = null;
    this.activeRailTab = 1;
    this.spellLevelFilter = 'all';
    this.isRestModalOpen = false;
    this.isLoading = false;
    this.isSaving = false;
    this.lastFailedPatch = null;
    this.error = null;
    this.notify();
  }

  public setActiveRailTab(tab: RailTabIndex): void {
    this.activeRailTab = tab;
    this.notify();
  }

  public setSpellLevelFilter(filter: SpellLevelFilter): void {
    this.spellLevelFilter = filter;
    this.notify();
  }

  public openRestModal(): void {
    this.isRestModalOpen = true;
    this.error = null;
    this.notify();
  }

  public closeRestModal(): void {
    this.isRestModalOpen = false;
    this.notify();
  }

  public async adjustHp(delta: number): Promise<void> {
    if (!this.character) return;
    const nextHp = this.character.liveState.currentHp + delta;
    await this.setCurrentHp(nextHp);
  }

  public async setCurrentHp(hp: number): Promise<void> {
    if (!this.character) return;
    const clamped = Math.max(0, Math.min(this.character.derived.maxHp, Math.floor(hp)));
    await this.applyPatch({ liveState: { currentHp: clamped } });
  }

  public async setTempHp(tempHp: number): Promise<void> {
    if (!this.character) return;
    const clamped = Math.max(0, Math.floor(tempHp));
    await this.applyPatch({ liveState: { tempHp: clamped } });
  }

  public async toggleDeathSaveSuccess(index: 1 | 2 | 3): Promise<void> {
    if (!this.character || this.character.liveState.currentHp > 0) return;
    const current = this.character.liveState.deathSaves.successes;
    const next = current === index ? index - 1 : index;
    await this.applyPatch({
      liveState: {
        deathSaves: {
          successes: next,
          failures: this.character.liveState.deathSaves.failures,
        },
      },
    });
  }

  public async toggleDeathSaveFailure(index: 1 | 2 | 3): Promise<void> {
    if (!this.character || this.character.liveState.currentHp > 0) return;
    const current = this.character.liveState.deathSaves.failures;
    const next = current === index ? index - 1 : index;
    await this.applyPatch({
      liveState: {
        deathSaves: {
          successes: this.character.liveState.deathSaves.successes,
          failures: next,
        },
      },
    });
  }

  public async toggleSavingThrowProficiency(ability: AbilityKey): Promise<void> {
    if (!this.character) return;
    const currentlyProficient = this.character.derived.savingThrows[ability].proficient;
    const nextOverrides = {
      ...this.character.liveState.savingThrowProficiencyOverrides,
      [ability]: !currentlyProficient,
    };
    await this.applyPatch({
      liveState: {
        savingThrowProficiencyOverrides: nextOverrides,
      },
    });
  }

  public async setLevel(level: number): Promise<void> {
    if (!this.character) return;
    const clamped = Math.max(1, Math.min(20, Math.floor(level)));
    await this.applyPatch({ level: clamped });
  }

  public async toggleItemEquipped(itemId: string): Promise<void> {
    if (!this.character) return;
    const updatedEquipment = this.character.equipment.map((item) =>
      item.itemId === itemId ? { ...item, equipped: !item.equipped } : item,
    );
    await this.applyPatch({ equipment: updatedEquipment });
  }

  public async adjustItemQuantity(itemId: string, delta: number): Promise<void> {
    if (!this.character) return;
    const updatedEquipment: EquipmentEntry[] = [];
    for (const item of this.character.equipment) {
      if (item.itemId !== itemId) {
        updatedEquipment.push(item);
        continue;
      }
      const nextQty = item.quantity + delta;
      if (nextQty > 0) {
        updatedEquipment.push({ ...item, quantity: nextQty });
      }
    }
    await this.applyPatch({ equipment: updatedEquipment });
  }

  public async addItemToBackpack(catalogItem: ItemDto): Promise<void> {
    if (!this.character) return;
    const existing = this.character.equipment.find((e) => e.itemId === catalogItem.id);
    const updatedEquipment: EquipmentEntry[] = existing
      ? this.character.equipment.map((e) =>
          e.itemId === catalogItem.id ? { ...e, quantity: e.quantity + 1 } : e,
        )
      : [
          ...this.character.equipment,
          {
            itemId: catalogItem.id,
            name: catalogItem.name,
            quantity: 1,
            equipped: false,
            category: catalogItem.category,
            weightLb: catalogItem.weightLb,
            damage: catalogItem.properties.damage ?? null,
            acBase: catalogItem.properties.acBase ?? null,
            armorType: catalogItem.properties.armorType ?? null,
            maxDexBonus: catalogItem.properties.maxDexBonus ?? null,
            mastery: catalogItem.properties.mastery ?? null,
            tooltip: catalogItem.properties.tooltip,
          },
        ];
    await this.applyPatch({ equipment: updatedEquipment });
  }

  public async updateCurrency(currency: CurrencyDto): Promise<void> {
    if (!this.character) return;
    const sanitized: CurrencyDto = {
      gp: Math.max(0, Math.floor(currency.gp)),
      sp: Math.max(0, Math.floor(currency.sp)),
      cp: Math.max(0, Math.floor(currency.cp)),
    };
    await this.applyPatch({ liveState: { currency: sanitized } });
  }

  public async toggleSpellSlot(spellLevel: number, slotIndex: number): Promise<void> {
    if (!this.character) return;
    const key = String(spellLevel);
    const currentExpended = this.character.liveState.expendedSpellSlots[key] ?? 0;
    const nextExpended = currentExpended === slotIndex ? slotIndex - 1 : slotIndex;
    await this.applyPatch({
      liveState: {
        expendedSpellSlots: {
          ...this.character.liveState.expendedSpellSlots,
          [key]: Math.max(0, nextExpended),
        },
      },
    });
  }

  public async togglePreparedSpell(spellId: string): Promise<void> {
    if (!this.character) return;
    const current = this.character.spells.preparedSpellIds;
    const nextPrepared = current.includes(spellId)
      ? current.filter((id) => id !== spellId)
      : [...current, spellId];
    await this.applyPatch({
      spells: {
        knownSpellIds: this.character.spells.knownSpellIds,
        preparedSpellIds: nextPrepared,
      },
    });
  }

  public async toggleKnownSpell(spellId: string): Promise<void> {
    if (!this.character) return;
    const isKnown = this.character.spells.knownSpellIds.includes(spellId);
    const nextKnown = isKnown
      ? this.character.spells.knownSpellIds.filter((id) => id !== spellId)
      : [...this.character.spells.knownSpellIds, spellId];
    const nextPrepared = isKnown
      ? this.character.spells.preparedSpellIds.filter((id) => id !== spellId)
      : this.character.spells.preparedSpellIds;
    await this.applyPatch({
      spells: {
        knownSpellIds: nextKnown,
        preparedSpellIds: nextPrepared,
      },
    });
  }

  public async toggleCreatureFavorite(monsterId: string): Promise<void> {
    if (!this.character) return;
    const existingMap = this.character.liveState.creatureFavorites ?? {};
    const existingCreature = this.character.creatures?.find((c) => c.monsterId === monsterId);
    const currentFav = existingMap[monsterId] ?? existingCreature?.isFavorite ?? false;
    await this.applyPatch({
      liveState: {
        creatureFavorites: {
          ...existingMap,
          [monsterId]: !currentFav,
        },
      },
    });
  }

  public async takeShortRest(hitDiceSpent = 0, hitDiceHealed = 0): Promise<void> {
    if (!this.character) return;
    const spent = Math.max(0, Math.floor(hitDiceSpent));
    const healed = spent > 0 ? Math.max(0, Math.floor(hitDiceHealed)) : 0;
    this.isSaving = true;
    this.error = null;
    this.notify();
    try {
      this.character = await this.characterModel.applyRest(this.character.id, {
        restType: 'short',
        hitDiceSpent: spent,
        hitDiceHealed: healed,
      });
      this.isRestModalOpen = false;
      this.error = null;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Short rest failed';
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public async takeLongRest(): Promise<void> {
    if (!this.character) return;
    this.isSaving = true;
    this.error = null;
    this.notify();
    try {
      this.character = await this.characterModel.applyRest(this.character.id, {
        restType: 'long',
      });
      this.isRestModalOpen = false;
      this.error = null;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Long rest failed';
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public async retryLastPatch(): Promise<void> {
    if (!this.lastFailedPatch) return;
    const patch = this.lastFailedPatch;
    await this.applyPatch(patch);
  }

  private async applyPatch(patch: PatchLiveStateRequest): Promise<void> {
    if (!this.character) return;
    this.isSaving = true;
    this.error = null;
    this.notify();
    try {
      this.character = await this.characterModel.patchLiveState(this.character.id, patch);
      this.lastFailedPatch = null;
      this.error = null;
    } catch (err) {
      this.lastFailedPatch = patch;
      this.error = err instanceof Error ? err.message : 'Failed to save live state';
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  private getUnlockedClassFeatures(): RulesFeatureDto[] {
    if (!this.character || !this.classRules) return [];
    const level = this.character.level;
    return this.classRules.features.filter((f) => (f.levelRequired ?? 1) <= level);
  }

  private getUnlockedSubclassFeatures(): RulesFeatureDto[] {
    if (!this.character || !this.classRules) return [];
    const subclassId = this.character.choices.subclassId;
    if (!subclassId) return [];
    const level = this.character.level;
    const subclass = this.classRules.subclasses.find(
      (sc) => sc.id === subclassId && level >= sc.unlockLevel,
    );
    if (!subclass) return [];
    return subclass.features.filter((f) => (f.levelRequired ?? subclass.unlockLevel) <= level);
  }

  private async loadRulesContext(detail: CharacterDetailDto, requestSeq: number): Promise<void> {
    if (!this.rulesModel) return;
    try {
      const [speciesList, classesList, backgroundsList, spellsList, itemsList] = await Promise.all([
        this.rulesModel.getSpecies(),
        this.rulesModel.getClasses(),
        this.rulesModel.getBackgrounds(),
        this.rulesModel.getSpells(),
        this.rulesModel.getItems ? this.rulesModel.getItems().catch(() => []) : Promise.resolve([]),
      ]);
      if (requestSeq !== this.loadRequestSeq) return;
      this.species = speciesList.find((s) => s.id === detail.speciesId) ?? null;
      this.classRules = classesList.find((c) => c.id === detail.classId) ?? null;
      this.background = backgroundsList.find((b) => b.id === detail.backgroundId) ?? null;
      this.spellsCatalog = spellsList;
      this.itemsCatalog = itemsList;
    } catch {
      // Rules enrichment is optional; character sheet remains functional without it
    }
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

const sharedCharacterSheetViewModel = new CharacterSheetViewModel(
  new CharacterModel(),
  new RulesModel(),
);

export function useCharacterSheetViewModel(): {
  vm: CharacterSheetViewModel;
  state: CharacterSheetSnapshot;
} {
  const [state, setState] = useState<CharacterSheetSnapshot>(() =>
    sharedCharacterSheetViewModel.getSnapshot(),
  );

  useEffect(() => {
    return sharedCharacterSheetViewModel.subscribe(() => {
      setState(sharedCharacterSheetViewModel.getSnapshot());
    });
  }, []);

  return { vm: sharedCharacterSheetViewModel, state };
}
