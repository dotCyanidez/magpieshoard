import {
  CombatCalculator,
  MAX_CURRENCY_AMOUNT,
  deriveKnownLanguages,
  mapHomebrewClassToClassDto,
  mapHomebrewSpeciesToSpeciesDto,
  type AbilityKey,
  type BackgroundDto,
  type CharacterDetailDto,
  type ClassDto,
  type CurrencyDto,
  type DerivedWeaponActionDto,
  type EquipmentEntry,
  type ItemDto,
  type PatchLiveStateRequest,
  type ProficiencyLevel,
  type RulesFeatureDto,
  type SkillKey,
  type SpeciesDto,
  type SpellDto,
} from '@magpies-hoard/domain';
import { resolveDerivedSavingThrowLevel, resolveDerivedSkillLevel } from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { ApiClient } from '../models/apiClient.js';
import { CharacterModel, type ICharacterModel } from '../models/characterModel.js';
import { HomebrewModel, type IHomebrewModel } from '../models/homebrewModel.js';
import { RulesModel, type IRulesModel } from '../models/rulesModel.js';
import { sharedCookieConsentViewModel } from './cookieConsentViewModel.js';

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
  private readonly homebrewModel?: IHomebrewModel;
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
  public isReadOnly = false;
  public isLoading = false;
  public isSaving = false;
  public error: string | null = null;

  public constructor(
    characterModel: ICharacterModel,
    rulesModel?: IRulesModel,
    combatCalc = new CombatCalculator(),
    homebrewModel?: IHomebrewModel,
  ) {
    this.characterModel = characterModel;
    this.rulesModel = rulesModel;
    this.combatCalc = combatCalc;
    this.homebrewModel = homebrewModel;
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

  public setReadOnly(readOnly: boolean): void {
    this.isReadOnly = readOnly;
    if (readOnly && this.isRestModalOpen) {
      this.isRestModalOpen = false;
      this.notify();
    }
  }

  public openRestModal(): void {
    if (this.isReadOnly) return;
    this.isRestModalOpen = true;
    this.error = null;
    this.notify();
  }

  public closeRestModal(): void {
    this.isRestModalOpen = false;
    this.error = null;
    this.notify();
  }

  public async adjustHp(delta: number): Promise<void> {
    if (!this.character || !Number.isFinite(delta) || delta === 0) return;
    if (delta < 0) {
      await this.applyDamage(Math.abs(delta));
    } else {
      await this.applyHealing(delta);
    }
  }

  public async applyDamage(amount: number): Promise<void> {
    if (!this.character || !Number.isFinite(amount)) return;
    const dmg = Math.floor(amount);
    if (dmg <= 0) return;
    const next = this.combatCalc.applyDamage(this.character.liveState, dmg);
    if (
      next.currentHp === this.character.liveState.currentHp &&
      next.tempHp === this.character.liveState.tempHp
    ) {
      return;
    }
    await this.applyPatch({
      liveState: {
        currentHp: next.currentHp,
        tempHp: next.tempHp,
      },
    });
  }

  public async applyHealing(amount: number): Promise<void> {
    if (!this.character || !Number.isFinite(amount)) return;
    const heal = Math.floor(amount);
    if (heal <= 0) return;
    const next = this.combatCalc.applyHealing(
      this.character.liveState,
      heal,
      this.character.derived.maxHp,
    );
    if (next.currentHp === this.character.liveState.currentHp) {
      return;
    }
    await this.applyPatch({
      liveState: {
        currentHp: next.currentHp,
      },
    });
  }

  public async setCurrentHp(hp: number): Promise<void> {
    if (!this.character || !Number.isFinite(hp)) return;
    const clamped = Math.max(0, Math.min(this.character.derived.maxHp, Math.floor(hp)));
    if (clamped === this.character.liveState.currentHp) return;
    await this.applyPatch({ liveState: { currentHp: clamped } });
  }

  public async setTempHp(tempHp: number): Promise<void> {
    if (!this.character || !Number.isFinite(tempHp)) return;
    const clamped = Math.max(0, Math.floor(tempHp));
    if (clamped === this.character.liveState.tempHp) return;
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

  public async setSavingThrowProficiency(
    ability: AbilityKey,
    level: ProficiencyLevel,
  ): Promise<void> {
    if (!this.character) return;
    const currentLevel = resolveDerivedSavingThrowLevel(
      this.character.derived.savingThrows[ability],
    );
    if (
      currentLevel === level &&
      this.character.liveState.savingThrowProficiencyOverrides[ability] === level
    ) {
      return;
    }
    const nextOverrides = {
      ...this.character.liveState.savingThrowProficiencyOverrides,
      [ability]: level,
    };
    await this.applyPatch({
      liveState: {
        savingThrowProficiencyOverrides: nextOverrides,
      },
    });
  }

  public async setSkillProficiency(skill: SkillKey, level: ProficiencyLevel): Promise<void> {
    if (!this.character) return;
    const currentLevel = resolveDerivedSkillLevel(this.character.derived.skills[skill]);
    if (
      currentLevel === level &&
      this.character.liveState.skillProficiencyOverrides?.[skill] === level
    ) {
      return;
    }
    const nextSkillOverrides = {
      ...(this.character.liveState.skillProficiencyOverrides ?? {}),
      [skill]: level,
    };
    await this.applyPatch({
      liveState: {
        skillProficiencyOverrides: nextSkillOverrides,
      },
    });
  }

  public async setLevel(level: number): Promise<void> {
    if (!this.character || !Number.isFinite(level)) return;
    const clamped = Math.max(1, Math.min(20, Math.floor(level)));
    if (clamped === this.character.level) return;
    await this.applyPatch({ level: clamped });
    this.reconcileSpellLevelFilter();
  }

  public async toggleItemEquipped(itemId: string): Promise<void> {
    if (!this.character) return;
    const target = this.character.equipment.find((item) => item.itemId === itemId);
    if (!target) return;
    const nextEquipped = !target.equipped;
    const isArmor = target.category === 'armor';
    const isShield = target.category === 'shield' || target.armorType === 'shield';

    const updatedEquipment = this.character.equipment.map((item) => {
      if (item.itemId === itemId) {
        return { ...item, equipped: nextEquipped };
      }
      if (nextEquipped && isArmor && item.category === 'armor' && item.equipped) {
        return { ...item, equipped: false };
      }
      if (
        nextEquipped &&
        isShield &&
        (item.category === 'shield' || item.armorType === 'shield') &&
        item.equipped
      ) {
        return { ...item, equipped: false };
      }
      return item;
    });
    await this.applyPatch({ equipment: updatedEquipment });
  }

  public async adjustItemQuantity(itemId: string, delta: number): Promise<void> {
    if (!this.character || !Number.isFinite(delta) || delta === 0) return;
    const step = Math.trunc(delta);
    if (step === 0) return;
    const updatedEquipment: EquipmentEntry[] = [];
    for (const item of this.character.equipment) {
      if (item.itemId !== itemId) {
        updatedEquipment.push(item);
        continue;
      }
      const nextQty = item.quantity + step;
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
            damage: catalogItem.properties?.damage ?? null,
            acBase: catalogItem.properties?.acBase ?? catalogItem.armorClassBase ?? null,
            armorType: catalogItem.properties?.armorType ?? catalogItem.armorType ?? null,
            maxDexBonus: catalogItem.properties?.maxDexBonus ?? null,
            mastery: catalogItem.properties?.mastery ?? catalogItem.mastery ?? null,
            tooltip: catalogItem.properties?.tooltip ?? catalogItem.summary,
          },
        ];
    await this.applyPatch({ equipment: updatedEquipment });
  }

  public async updateCurrency(currency: CurrencyDto): Promise<boolean> {
    if (
      !this.character ||
      !Number.isFinite(currency.pp) ||
      !Number.isFinite(currency.gp) ||
      !Number.isFinite(currency.sp) ||
      !Number.isFinite(currency.cp)
    ) {
      return false;
    }
    const clampCoin = (value: number): number =>
      Math.min(MAX_CURRENCY_AMOUNT, Math.max(0, Math.floor(value)));
    const sanitized: CurrencyDto = {
      pp: clampCoin(currency.pp),
      gp: clampCoin(currency.gp),
      sp: clampCoin(currency.sp),
      cp: clampCoin(currency.cp),
    };
    const current = this.character.liveState.currency;
    if (
      sanitized.pp === (current.pp ?? 0) &&
      sanitized.gp === (current.gp ?? 0) &&
      sanitized.sp === (current.sp ?? 0) &&
      sanitized.cp === (current.cp ?? 0)
    ) {
      return true;
    }
    return this.applyPatch({ liveState: { currency: sanitized } });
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

  public async castSpell(spellLevel: number, slotLevel?: number): Promise<void> {
    if (!this.character || spellLevel <= 0) return;
    const slotsMax = this.character.derived.spellSlotsMax;
    const expended = this.character.liveState.expendedSpellSlots;

    const availableSlotLevels = Object.keys(slotsMax)
      .map(Number)
      .filter((lv) => Number.isInteger(lv) && lv >= spellLevel)
      .sort((a, b) => a - b)
      .filter((lv) => (expended[String(lv)] ?? 0) < (slotsMax[String(lv)] ?? 0));

    const targetSlotLevel =
      slotLevel !== undefined
        ? availableSlotLevels.includes(slotLevel)
          ? slotLevel
          : null
        : (availableSlotLevels[0] ?? null);

    if (targetSlotLevel === null) return;

    const key = String(targetSlotLevel);
    const nextExpended = (expended[key] ?? 0) + 1;
    await this.applyPatch({
      liveState: {
        expendedSpellSlots: {
          ...expended,
          [key]: nextExpended,
        },
      },
    });
  }

  public async togglePreparedSpell(spellId: string): Promise<void> {
    if (!this.character) return;
    const current = this.character.spells.preparedSpellIds;
    const isPrepared = current.includes(spellId);
    const nextPrepared = isPrepared
      ? current.filter((id) => id !== spellId)
      : [...current, spellId];
    const nextKnown =
      !isPrepared && !this.character.spells.knownSpellIds.includes(spellId)
        ? [...this.character.spells.knownSpellIds, spellId]
        : this.character.spells.knownSpellIds;
    await this.applyPatch({
      spells: {
        knownSpellIds: nextKnown,
        preparedSpellIds: nextPrepared,
      },
    });
  }

  public async toggleKnownSpell(spellId: string): Promise<void> {
    if (!this.character) return;
    const isPresent =
      this.character.spells.knownSpellIds.includes(spellId) ||
      this.character.spells.preparedSpellIds.includes(spellId);
    const nextKnown = isPresent
      ? this.character.spells.knownSpellIds.filter((id) => id !== spellId)
      : Array.from(new Set([...this.character.spells.knownSpellIds, spellId]));
    const nextPrepared = isPresent
      ? this.character.spells.preparedSpellIds.filter((id) => id !== spellId)
      : this.character.spells.preparedSpellIds;
    await this.applyPatch({
      spells: {
        knownSpellIds: nextKnown,
        preparedSpellIds: nextPrepared,
      },
    });
  }

  public async toggleFeatureUse(featureId: string, useIndex: number): Promise<void> {
    if (!this.character || !Number.isInteger(useIndex) || useIndex < 1) return;
    const currentExpended = this.character.liveState.expendedFeatures[featureId] ?? 0;
    const nextExpended = currentExpended === useIndex ? useIndex - 1 : useIndex;
    await this.applyPatch({
      liveState: {
        expendedFeatures: {
          ...this.character.liveState.expendedFeatures,
          [featureId]: Math.max(0, nextExpended),
        },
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
    if (!this.character || this.isReadOnly) return;
    const requestSeq = this.loadRequestSeq;
    const targetId = this.character.id;
    const spent = Number.isFinite(hitDiceSpent) ? Math.max(0, Math.floor(hitDiceSpent)) : 0;
    const healed =
      spent > 0 && Number.isFinite(hitDiceHealed) ? Math.max(0, Math.floor(hitDiceHealed)) : 0;
    this.isSaving = true;
    this.error = null;
    this.notify();
    try {
      const updated = await this.characterModel.applyRest(targetId, {
        restType: 'short',
        hitDiceSpent: spent,
        hitDiceHealed: healed,
      });
      if (requestSeq !== this.loadRequestSeq || this.character?.id !== targetId) return;
      this.character = updated;
      this.isRestModalOpen = false;
      this.error = null;
    } catch (err) {
      if (requestSeq !== this.loadRequestSeq || this.character?.id !== targetId) return;
      this.error = err instanceof Error ? err.message : 'Short rest failed';
    } finally {
      if (requestSeq === this.loadRequestSeq) {
        this.isSaving = false;
        this.notify();
      }
    }
  }

  public async takeLongRest(): Promise<void> {
    if (!this.character || this.isReadOnly) return;
    const requestSeq = this.loadRequestSeq;
    const targetId = this.character.id;
    this.isSaving = true;
    this.error = null;
    this.notify();
    try {
      const updated = await this.characterModel.applyRest(targetId, {
        restType: 'long',
      });
      if (requestSeq !== this.loadRequestSeq || this.character?.id !== targetId) return;
      this.character = updated;
      this.isRestModalOpen = false;
      this.error = null;
    } catch (err) {
      if (requestSeq !== this.loadRequestSeq || this.character?.id !== targetId) return;
      this.error = err instanceof Error ? err.message : 'Long rest failed';
    } finally {
      if (requestSeq === this.loadRequestSeq) {
        this.isSaving = false;
        this.notify();
      }
    }
  }

  public async retryLastPatch(): Promise<void> {
    if (!this.lastFailedPatch) return;
    const patch = this.lastFailedPatch;
    await this.applyPatch(patch);
  }

  private patchQueue: Promise<void> = Promise.resolve();
  private activePatchCount = 0;

  private async applyPatch(patch: PatchLiveStateRequest): Promise<boolean> {
    if (!this.character || this.isReadOnly) return false;
    const requestSeq = this.loadRequestSeq;
    const targetId = this.character.id;
    let succeeded = false;

    const run = async (): Promise<void> => {
      if (requestSeq !== this.loadRequestSeq || this.character?.id !== targetId) return;
      this.activePatchCount += 1;
      this.isSaving = true;
      this.error = null;
      this.notify();
      try {
        const updated = await this.characterModel.patchLiveState(targetId, patch);
        if (requestSeq !== this.loadRequestSeq || this.character?.id !== targetId) return;
        this.character = updated;
        this.lastFailedPatch = null;
        this.error = null;
        succeeded = true;
      } catch (err) {
        if (requestSeq !== this.loadRequestSeq || this.character?.id !== targetId) return;
        this.lastFailedPatch = patch;
        this.error = err instanceof Error ? err.message : 'Failed to save live state';
      } finally {
        this.activePatchCount = Math.max(0, this.activePatchCount - 1);
        if (requestSeq === this.loadRequestSeq) {
          this.isSaving = this.activePatchCount > 0;
          this.notify();
        }
      }
    };

    const next = this.patchQueue.then(run, run);
    this.patchQueue = next;
    await next;
    return succeeded;
  }

  private reconcileSpellLevelFilter(): void {
    if (
      !this.character ||
      typeof this.spellLevelFilter !== 'number' ||
      this.spellLevelFilter <= 0
    ) {
      return;
    }
    const targetLevel = this.spellLevelFilter;
    const hasSlotLevel = (this.character.derived.spellSlotsMax[String(targetLevel)] ?? 0) > 0;
    if (hasSlotLevel) return;

    const knownIds = new Set([
      ...this.character.spells.knownSpellIds,
      ...this.character.spells.preparedSpellIds,
    ]);
    const hasSpellAtLevel = this.spellsCatalog.some(
      (sp) => knownIds.has(sp.id) && sp.level === targetLevel,
    );
    if (!hasSpellAtLevel) {
      this.spellLevelFilter = 'all';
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
    const [speciesRes, classesRes, backgroundsRes, spellsRes, itemsRes] = await Promise.allSettled([
      this.rulesModel.getSpecies(),
      this.rulesModel.getClasses(),
      this.rulesModel.getBackgrounds(),
      this.rulesModel.getSpells(),
      this.rulesModel.getItems ? this.rulesModel.getItems() : Promise.resolve([]),
    ]);
    if (requestSeq !== this.loadRequestSeq) return;

    if (speciesRes.status === 'fulfilled') {
      this.species = speciesRes.value.find((s) => s.id === detail.speciesId) ?? null;
    }
    if (classesRes.status === 'fulfilled') {
      this.classRules = classesRes.value.find((c) => c.id === detail.classId) ?? null;
    }
    if (backgroundsRes.status === 'fulfilled') {
      this.background = backgroundsRes.value.find((b) => b.id === detail.backgroundId) ?? null;
    }
    if (spellsRes.status === 'fulfilled') {
      this.spellsCatalog = spellsRes.value;
    }
    if (itemsRes.status === 'fulfilled') {
      this.itemsCatalog = itemsRes.value;
    }

    if (this.homebrewModel?.getById && (!this.species || !this.classRules)) {
      const getById = this.homebrewModel.getById.bind(this.homebrewModel);
      const [hbSpeciesRes, hbClassRes] = await Promise.allSettled([
        !this.species && detail.speciesId.startsWith('hb-species-')
          ? getById(detail.speciesId)
          : Promise.resolve(null),
        !this.classRules && detail.classId.startsWith('hb-class-')
          ? getById(detail.classId)
          : Promise.resolve(null),
      ]);
      if (requestSeq !== this.loadRequestSeq) return;
      if (hbSpeciesRes.status === 'fulfilled' && hbSpeciesRes.value?.type === 'species') {
        this.species = mapHomebrewSpeciesToSpeciesDto(hbSpeciesRes.value);
      }
      if (hbClassRes.status === 'fulfilled' && hbClassRes.value?.type === 'class') {
        this.classRules = mapHomebrewClassToClassDto(hbClassRes.value);
      }
    }
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

const sharedSheetApiClient = new ApiClient(undefined, sharedCookieConsentViewModel);
const sharedCharacterSheetViewModel = new CharacterSheetViewModel(
  new CharacterModel(sharedSheetApiClient),
  new RulesModel(sharedSheetApiClient),
  new CombatCalculator(),
  new HomebrewModel(sharedSheetApiClient),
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
