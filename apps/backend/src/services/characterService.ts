import {
  ABILITY_KEYS,
  AbilityCalculator,
  CharacterDerivationEngine,
  POINT_BUY_MAX_BUDGET,
  RestCalculator,
  mapHomebrewClassToClassDto,
  mapHomebrewSpeciesToSpeciesDto,
  validateStandardArray,
  type CharacterChoicesDto,
  type CharacterCreatureDto,
  type CharacterDetailDto,
  type CharacterSummaryDto,
  type ClassDto,
  type CreateCharacterRequest,
  type EquipmentEntry,
  type HpCalculationMode,
  type HpRollsMap,
  type ItemDto,
  type LiveStateDto,
  type PatchLiveStateRequest,
  type RestRequest,
  type RulesFeatureDto,
} from '@magpies-hoard/domain';
import { HttpError } from '../middleware/errorHandler.js';
import type { ICampaignRepository } from '../repositories/campaignRepository.js';
import type {
  ICharacterRepository,
  StoredCharacterRecord,
} from '../repositories/characterRepository.js';
import type { IHomebrewRepository } from '../repositories/homebrewRepository.js';
import type { IRulesRepository } from '../repositories/rulesRepository.js';
import type { IUserRepository } from '../repositories/userRepository.js';

export interface ICharacterService {
  listForUser(userId: string): Promise<CharacterSummaryDto[]>;
  getForUser(userId: string, characterId: string): Promise<CharacterDetailDto>;
  createForUser(userId: string, input: CreateCharacterRequest): Promise<CharacterDetailDto>;
  updateForUser(
    userId: string,
    characterId: string,
    input: CreateCharacterRequest,
  ): Promise<CharacterDetailDto>;
  deleteForUser(userId: string, characterId: string): Promise<void>;
  patchLiveState(
    userId: string,
    characterId: string,
    patch: PatchLiveStateRequest,
  ): Promise<CharacterDetailDto>;
  applyRest(userId: string, characterId: string, request: RestRequest): Promise<CharacterDetailDto>;
}

export class CharacterService implements ICharacterService {
  private readonly characterRepo: ICharacterRepository;
  private readonly rulesRepo: IRulesRepository;
  private readonly homebrewRepo?: IHomebrewRepository;
  private readonly campaignRepo?: ICampaignRepository;
  private readonly userRepo?: IUserRepository;
  private readonly abilityCalc: AbilityCalculator;
  private readonly derivationEngine: CharacterDerivationEngine;
  private readonly restCalc: RestCalculator;

  public constructor(
    characterRepo: ICharacterRepository,
    rulesRepo: IRulesRepository,
    homebrewRepo?: IHomebrewRepository,
    abilityCalc = new AbilityCalculator(),
    derivationEngine = new CharacterDerivationEngine(),
    restCalc = new RestCalculator(),
    campaignRepo?: ICampaignRepository,
    userRepo?: IUserRepository,
  ) {
    this.characterRepo = characterRepo;
    this.rulesRepo = rulesRepo;
    this.homebrewRepo = homebrewRepo;
    this.campaignRepo = campaignRepo;
    this.userRepo = userRepo;
    this.abilityCalc = abilityCalc;
    this.derivationEngine = derivationEngine;
    this.restCalc = restCalc;
  }

  public async listForUser(userId: string): Promise<CharacterSummaryDto[]> {
    const [records, speciesList, classList, backgroundList, homebrewEntries] = await Promise.all([
      this.characterRepo.findSummariesByUser(userId),
      this.rulesRepo.findSpecies(),
      this.rulesRepo.findClasses(),
      this.rulesRepo.findBackgrounds(),
      this.homebrewRepo ? this.homebrewRepo.listByOwner(userId) : Promise.resolve([]),
    ]);

    const speciesById = new Map(speciesList.map((s) => [s.id, s.name]));
    const classById = new Map(classList.map((c) => [c.id, c.name]));
    for (const entry of homebrewEntries) {
      if (entry.type === 'species') {
        speciesById.set(entry.id, entry.name);
      } else if (entry.type === 'class') {
        classById.set(entry.id, entry.name);
      }
    }
    const backgroundById = new Map(backgroundList.map((b) => [b.id, b]));

    return records.map((record) => ({
      id: record.id,
      name: record.name,
      speciesId: record.speciesId,
      speciesName: speciesById.get(record.speciesId) ?? record.speciesId,
      classId: record.classId,
      className: classById.get(record.classId) ?? record.classId,
      level: record.level,
      backgroundId: record.backgroundId,
      backgroundName: backgroundById.get(record.backgroundId)?.name ?? record.backgroundId,
      campaignId: record.campaignId ?? null,
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
    }));
  }

  public async getForUser(userId: string, characterId: string): Promise<CharacterDetailDto> {
    const owned = await this.characterRepo.findByIdAndUser(characterId, userId);
    if (owned) {
      return this.toDetailDto(owned);
    }

    if (this.campaignRepo) {
      const record = await this.characterRepo.findById(characterId);
      if (record?.campaignId) {
        const campaign = await this.campaignRepo.findById(record.campaignId);
        const member = campaign
          ? await this.campaignRepo.findMember(record.campaignId, userId)
          : null;
        if (campaign && member && (member.role === 'dm' || campaign.allowPlayersViewSheets)) {
          return this.toDetailDto(record);
        }
      }
    }

    throw new HttpError(404, 'Character not found');
  }

  public async createForUser(
    userId: string,
    input: CreateCharacterRequest,
  ): Promise<CharacterDetailDto> {
    if (input.campaignId && this.campaignRepo) {
      const member = await this.campaignRepo.findMember(input.campaignId, userId);
      if (!member) {
        throw new HttpError(404, 'Campaign not found');
      }
    }
    this.validatePointBuy(input);
    const rules = await this.resolveRulesContext(
      userId,
      input.speciesId,
      input.classId,
      input.backgroundId,
    );
    const normalizedChoices = this.normalizeChoices(input.choices);
    this.validateSubclass(rules.classRules, normalizedChoices.subclassId);
    const enrichedEquipment = await this.enrichEquipment(input.equipment);
    const creatures = (await this.validateAndNormalizeCreatures(input.creatures)) ?? [];

    const hpMode: HpCalculationMode = input.hpMode === 'rolled' ? 'rolled' : 'fixed';
    const hpRolls = this.normalizeHpRolls(input.hpRolls, rules.classRules.hitDie);

    const derived = this.derivationEngine.derive({
      level: input.level,
      abilityScores: input.abilityScores,
      species: rules.species,
      classRules: rules.classRules,
      background: rules.background,
      choices: normalizedChoices,
      equipment: enrichedEquipment,
      hpMode,
      hpRolls,
    });

    const initialLiveState: LiveStateDto = {
      currentHp: derived.maxHp,
      tempHp: 0,
      expendedHitDice: 0,
      deathSaves: { successes: 0, failures: 0 },
      expendedSpellSlots: {},
      expendedFeatures: {},
      savingThrowProficiencyOverrides: {},
      skillProficiencyOverrides: {},
      currency: input.currency ? { ...input.currency } : { pp: 0, gp: 0, sp: 0, cp: 0 },
      creatureFavorites: Object.fromEntries(creatures.map((c) => [c.monsterId, c.isFavorite])),
    };

    const normalizedSpells = this.normalizeSpells(input.spells);
    const created = await this.characterRepo.create(userId, {
      ...input,
      hpMode,
      hpRolls,
      choices: normalizedChoices,
      equipment: enrichedEquipment,
      spells: normalizedSpells,
      creatures,
      liveState: initialLiveState,
    });

    return this.toDetailDto(created);
  }

  public async updateForUser(
    userId: string,
    characterId: string,
    input: CreateCharacterRequest,
  ): Promise<CharacterDetailDto> {
    let existing = await this.characterRepo.findByIdAndUser(characterId, userId);
    let targetOwnerId = userId;
    if (!existing && this.campaignRepo) {
      const candidate = await this.characterRepo.findById(characterId);
      if (candidate?.campaignId) {
        const member = await this.campaignRepo.findMember(candidate.campaignId, userId);
        if (member?.role === 'dm') {
          existing = candidate;
          targetOwnerId = candidate.userId;
        }
      }
    }
    if (!existing) {
      throw new HttpError(404, 'Character not found');
    }

    this.validatePointBuy(input);
    const rules = await this.resolveRulesContext(
      targetOwnerId,
      input.speciesId,
      input.classId,
      input.backgroundId,
    );
    const normalizedChoices = this.normalizeChoices(input.choices);
    this.validateSubclass(rules.classRules, normalizedChoices.subclassId);
    const enrichedEquipment = await this.enrichEquipment(input.equipment);
    const normalizedCreatures = await this.validateAndNormalizeCreatures(input.creatures);

    const hpMode: HpCalculationMode = input.hpMode === 'rolled' ? 'rolled' : 'fixed';
    const hpRolls = this.normalizeHpRolls(input.hpRolls, rules.classRules.hitDie);

    const nextDerived = this.derivationEngine.derive({
      level: input.level,
      abilityScores: input.abilityScores,
      species: rules.species,
      classRules: rules.classRules,
      background: rules.background,
      choices: normalizedChoices,
      equipment: enrichedEquipment,
      hpMode,
      hpRolls,
      savingThrowOverrides: existing.liveState.savingThrowProficiencyOverrides,
      skillProficiencyOverrides: existing.liveState.skillProficiencyOverrides,
    });

    const unlockedFeatures = this.collectUnlockedFeatures(
      rules.species,
      rules.classRules,
      rules.background,
      input.level,
      normalizedChoices.subclassId,
    );

    const preservedLiveState: LiveStateDto = {
      ...existing.liveState,
      currentHp: Math.max(0, Math.min(nextDerived.maxHp, existing.liveState.currentHp)),
      expendedHitDice: Math.max(0, Math.min(input.level, existing.liveState.expendedHitDice)),
      expendedSpellSlots: this.clampExpendedSpellSlots(
        existing.liveState.expendedSpellSlots,
        nextDerived.spellSlotsMax,
      ),
      expendedFeatures: this.clampExpendedFeatures(
        existing.liveState.expendedFeatures,
        unlockedFeatures,
      ),
      ...(input.currency ? { currency: { ...input.currency } } : {}),
      ...(normalizedCreatures !== undefined
        ? {
            creatureFavorites: Object.fromEntries(
              normalizedCreatures.map((c) => [c.monsterId, c.isFavorite]),
            ),
          }
        : {}),
    };

    const updated = await this.characterRepo.updateByIdAndUser(characterId, targetOwnerId, {
      ...input,
      hpMode,
      hpRolls,
      choices: normalizedChoices,
      equipment: enrichedEquipment,
      spells: this.normalizeSpells(input.spells),
      ...(normalizedCreatures !== undefined ? { creatures: normalizedCreatures } : {}),
      liveState: preservedLiveState,
    });
    if (!updated) {
      throw new HttpError(404, 'Character not found');
    }

    return this.toDetailDto(updated);
  }

  public async deleteForUser(userId: string, characterId: string): Promise<void> {
    const deleted = await this.characterRepo.deleteByIdAndUser(characterId, userId);
    if (!deleted) {
      throw new HttpError(404, 'Character not found');
    }
  }

  public async patchLiveState(
    userId: string,
    characterId: string,
    patch: PatchLiveStateRequest,
  ): Promise<CharacterDetailDto> {
    const existing = await this.characterRepo.findByIdAndUser(characterId, userId);
    if (!existing) {
      throw new HttpError(404, 'Character not found');
    }

    const nextLevel = patch.level ?? existing.level;
    const nextEquipment = patch.equipment
      ? await this.enrichEquipment(patch.equipment)
      : existing.equipment;
    const nextSpells = patch.spells
      ? this.normalizeSpells({
          knownSpellIds: patch.spells.knownSpellIds ?? existing.spells.knownSpellIds,
          preparedSpellIds: patch.spells.preparedSpellIds ?? existing.spells.preparedSpellIds,
        })
      : existing.spells;

    const mergedOverrides = {
      ...existing.liveState.savingThrowProficiencyOverrides,
      ...(patch.liveState?.savingThrowProficiencyOverrides ?? {}),
    };
    const mergedSkillOverrides = {
      ...(existing.liveState.skillProficiencyOverrides ?? {}),
      ...(patch.liveState?.skillProficiencyOverrides ?? {}),
    };

    const rules = await this.resolveRulesContext(
      userId,
      existing.speciesId,
      existing.classId,
      existing.backgroundId,
    );
    const derived = this.derivationEngine.derive({
      level: nextLevel,
      abilityScores: existing.abilityScores,
      species: rules.species,
      classRules: rules.classRules,
      background: rules.background,
      choices: existing.choices,
      equipment: nextEquipment,
      hpMode: existing.hpMode,
      hpRolls: existing.hpRolls,
      savingThrowOverrides: mergedOverrides,
      skillProficiencyOverrides: mergedSkillOverrides,
    });

    let rawCurrentHp =
      patch.liveState?.currentHp !== undefined
        ? patch.liveState.currentHp
        : existing.liveState.currentHp;
    if (
      patch.level !== undefined &&
      patch.level > existing.level &&
      patch.liveState?.currentHp === undefined &&
      existing.liveState.currentHp > 0
    ) {
      const prevDerived = this.derivationEngine.derive({
        level: existing.level,
        abilityScores: existing.abilityScores,
        species: rules.species,
        classRules: rules.classRules,
        background: rules.background,
        choices: existing.choices,
        equipment: existing.equipment,
        hpMode: existing.hpMode,
        hpRolls: existing.hpRolls,
        savingThrowOverrides: existing.liveState.savingThrowProficiencyOverrides,
        skillProficiencyOverrides: existing.liveState.skillProficiencyOverrides,
      });
      const maxHpGain = Math.max(0, derived.maxHp - prevDerived.maxHp);
      rawCurrentHp = existing.liveState.currentHp + maxHpGain;
    }
    const clampedHp = Math.max(0, Math.min(derived.maxHp, rawCurrentHp));

    const mergedDeathSaves = {
      successes: patch.liveState?.deathSaves?.successes ?? existing.liveState.deathSaves.successes,
      failures: patch.liveState?.deathSaves?.failures ?? existing.liveState.deathSaves.failures,
    };

    // D&D 5e (2024): Death Saves are only tracked at 0 HP; any conscious character (HP > 0) has cleared Death Saves
    const finalDeathSaves =
      clampedHp > 0
        ? { successes: 0, failures: 0 }
        : {
            successes: Math.max(0, Math.min(3, mergedDeathSaves.successes)),
            failures: Math.max(0, Math.min(3, mergedDeathSaves.failures)),
          };

    const mergedCreatureFavorites = {
      ...(existing.liveState.creatureFavorites ?? {}),
      ...(patch.liveState?.creatureFavorites ?? {}),
    };

    const nextCreatures = existing.creatures.map((creature) => ({
      ...creature,
      isFavorite: mergedCreatureFavorites[creature.monsterId] ?? creature.isFavorite,
    }));

    const mergedSpellSlots =
      patch.liveState?.expendedSpellSlots !== undefined
        ? { ...existing.liveState.expendedSpellSlots, ...patch.liveState.expendedSpellSlots }
        : existing.liveState.expendedSpellSlots;

    const unlockedFeatures = this.collectUnlockedFeatures(
      rules.species,
      rules.classRules,
      rules.background,
      nextLevel,
      existing.choices.subclassId,
    );
    const mergedFeatures =
      patch.liveState?.expendedFeatures !== undefined
        ? { ...existing.liveState.expendedFeatures, ...patch.liveState.expendedFeatures }
        : existing.liveState.expendedFeatures;

    const nextLiveState: LiveStateDto = {
      currentHp: clampedHp,
      tempHp: Math.max(0, patch.liveState?.tempHp ?? existing.liveState.tempHp),
      expendedHitDice: Math.max(
        0,
        Math.min(nextLevel, patch.liveState?.expendedHitDice ?? existing.liveState.expendedHitDice),
      ),
      deathSaves: finalDeathSaves,
      expendedSpellSlots: this.clampExpendedSpellSlots(mergedSpellSlots, derived.spellSlotsMax),
      expendedFeatures: this.clampExpendedFeatures(mergedFeatures, unlockedFeatures),
      savingThrowProficiencyOverrides: mergedOverrides,
      skillProficiencyOverrides: mergedSkillOverrides,
      currency: patch.liveState?.currency ?? existing.liveState.currency,
      creatureFavorites: mergedCreatureFavorites,
    };

    const updated = await this.characterRepo.updateLiveStateByIdAndUser(characterId, userId, {
      level: nextLevel,
      liveState: nextLiveState,
      ...(patch.equipment !== undefined ? { equipment: nextEquipment } : {}),
      ...(patch.spells !== undefined ? { spells: nextSpells } : {}),
      ...(patch.liveState?.creatureFavorites !== undefined ? { creatures: nextCreatures } : {}),
    });
    if (!updated) {
      throw new HttpError(404, 'Character not found');
    }

    return this.toDetailDto(updated);
  }

  public async applyRest(
    userId: string,
    characterId: string,
    request: RestRequest,
  ): Promise<CharacterDetailDto> {
    const existing = await this.characterRepo.findByIdAndUser(characterId, userId);
    if (!existing) {
      throw new HttpError(404, 'Character not found');
    }

    const rules = await this.resolveRulesContext(
      userId,
      existing.speciesId,
      existing.classId,
      existing.backgroundId,
    );
    const derived = this.derivationEngine.derive({
      level: existing.level,
      abilityScores: existing.abilityScores,
      species: rules.species,
      classRules: rules.classRules,
      background: rules.background,
      choices: existing.choices,
      equipment: existing.equipment,
      hpMode: existing.hpMode,
      hpRolls: existing.hpRolls,
      savingThrowOverrides: existing.liveState.savingThrowProficiencyOverrides,
      skillProficiencyOverrides: existing.liveState.skillProficiencyOverrides,
    });

    const unlockedFeatures = this.collectUnlockedFeatures(
      rules.species,
      rules.classRules,
      rules.background,
      existing.level,
      existing.choices.subclassId,
    );

    const recoveredLiveState =
      request.restType === 'short'
        ? this.restCalc.applyShortRest({
            liveState: existing.liveState,
            maxHp: derived.maxHp,
            level: existing.level,
            spellSlotRecovery: rules.classRules.spellSlotRecovery,
            features: unlockedFeatures,
            hitDiceSpent: request.hitDiceSpent,
            hitDiceHealed: request.hitDiceHealed,
          })
        : this.restCalc.applyLongRest({
            liveState: existing.liveState,
            maxHp: derived.maxHp,
            features: unlockedFeatures,
          });

    const updated = await this.characterRepo.updateLiveStateByIdAndUser(characterId, userId, {
      liveState: recoveredLiveState,
    });
    if (!updated) {
      throw new HttpError(404, 'Character not found');
    }

    return this.toDetailDto(updated);
  }

  private collectUnlockedFeatures(
    species: { features: readonly RulesFeatureDto[] },
    classRules: {
      features: readonly RulesFeatureDto[];
      subclasses: readonly {
        id: string;
        unlockLevel: number;
        features: readonly RulesFeatureDto[];
      }[];
    },
    background: { features: readonly RulesFeatureDto[] },
    level: number,
    subclassId?: string | null,
  ): RulesFeatureDto[] {
    const activeSubclass = subclassId
      ? classRules.subclasses.find((sc) => sc.id === subclassId && level >= sc.unlockLevel)
      : undefined;
    const subclassFeatures = activeSubclass
      ? activeSubclass.features.filter(
          (f) => (f.levelRequired ?? activeSubclass.unlockLevel) <= level,
        )
      : [];

    return [
      ...species.features,
      ...classRules.features.filter((f) => (f.levelRequired ?? 1) <= level),
      ...subclassFeatures,
      ...background.features,
    ];
  }

  private clampExpendedFeatures(
    expended: Record<string, number>,
    unlockedFeatures: readonly RulesFeatureDto[],
  ): Record<string, number> {
    const maxUsesById = new Map<string, number>();
    for (const feature of unlockedFeatures) {
      if (feature.maxUses != null && feature.maxUses > 0) {
        maxUsesById.set(feature.id, feature.maxUses);
      }
    }

    const clamped: Record<string, number> = {};
    for (const [featureId, used] of Object.entries(expended)) {
      const maxUses = maxUsesById.get(featureId);
      if (maxUses === undefined) {
        continue;
      }
      clamped[featureId] = Math.max(0, Math.min(maxUses, Math.floor(used)));
    }
    return clamped;
  }

  private normalizeSpells(spells: { knownSpellIds: string[]; preparedSpellIds: string[] }): {
    knownSpellIds: string[];
    preparedSpellIds: string[];
  } {
    const preparedSpellIds = Array.from(
      new Set(spells.preparedSpellIds.map((id) => id.trim()).filter((id) => id.length > 0)),
    );
    const knownSpellIds = Array.from(
      new Set([
        ...spells.knownSpellIds.map((id) => id.trim()).filter((id) => id.length > 0),
        ...preparedSpellIds,
      ]),
    );
    return { knownSpellIds, preparedSpellIds };
  }

  private clampExpendedSpellSlots(
    expended: Record<string, number>,
    spellSlotsMax: Record<string, number>,
  ): Record<string, number> {
    const clamped: Record<string, number> = {};
    for (const [levelKey, count] of Object.entries(expended)) {
      const maxForLevel = spellSlotsMax[levelKey] ?? 0;
      if (maxForLevel <= 0) {
        continue;
      }
      clamped[levelKey] = Math.max(0, Math.min(maxForLevel, Math.floor(count)));
    }
    return clamped;
  }

  private validatePointBuy(input: CreateCharacterRequest): void {
    if (input.abilityMode === 'manual') {
      return;
    }
    if (input.abilityMode === 'standard') {
      const sa = validateStandardArray(
        ABILITY_KEYS.map((ability) => ({
          ability,
          baseScore: input.abilityScores[ability].base,
          bonus: input.abilityScores[ability].bonus,
          otherModifier: input.abilityScores[ability].otherModifier,
          overrideScore: input.abilityScores[ability].overrideScore,
        })),
      );
      if (!sa.valid) {
        throw new HttpError(400, sa.errors.join('; ') || 'Invalid Standard Array allocation');
      }
      return;
    }
    let cost: number;
    try {
      cost = this.abilityCalc.calculatePointBuyCost(input.abilityScores);
    } catch (err) {
      throw new HttpError(400, err instanceof Error ? err.message : 'Invalid ability scores');
    }
    if (cost > POINT_BUY_MAX_BUDGET) {
      throw new HttpError(
        400,
        `Point Buy budget exceeded: ${cost} points spent (maximum ${POINT_BUY_MAX_BUDGET})`,
      );
    }
  }

  private async resolveRulesContext(
    userId: string,
    speciesId: string,
    classId: string,
    backgroundId: string,
  ) {
    const [speciesList, classList, backgroundList] = await Promise.all([
      this.rulesRepo.findSpecies(),
      this.rulesRepo.findClasses(),
      this.rulesRepo.findBackgrounds(),
    ]);

    let species = speciesList.find((s) => s.id === speciesId);
    if (!species && this.homebrewRepo) {
      const hbSpecies = await this.homebrewRepo.findByIdForOwner(speciesId, userId);
      if (hbSpecies && hbSpecies.type === 'species') {
        species = mapHomebrewSpeciesToSpeciesDto(hbSpecies);
      }
    }
    if (!species) {
      throw new HttpError(400, `Unknown species: ${speciesId}`);
    }

    let classRules = classList.find((c) => c.id === classId);
    if (!classRules && this.homebrewRepo) {
      const hbClass = await this.homebrewRepo.findByIdForOwner(classId, userId);
      if (hbClass && hbClass.type === 'class') {
        classRules = mapHomebrewClassToClassDto(hbClass);
      }
    }
    if (!classRules) {
      throw new HttpError(400, `Unknown class: ${classId}`);
    }

    const background = backgroundList.find((b) => b.id === backgroundId);
    if (!background) {
      throw new HttpError(400, `Unknown background: ${backgroundId}`);
    }

    return { species, classRules, background };
  }

  private normalizeChoices(choices: CharacterChoicesDto): CharacterChoicesDto {
    const normalizeMap = (map: Record<string, string[]>): Record<string, string[]> => {
      const result: Record<string, string[]> = {};
      for (const [rawGroupId, rawOptions] of Object.entries(map)) {
        const groupId = rawGroupId.trim();
        if (!groupId) continue;
        const uniqueOptions = Array.from(
          new Set(rawOptions.map((opt) => opt.trim()).filter((opt) => opt.length > 0)),
        );
        if (uniqueOptions.length > 0) {
          result[groupId] = uniqueOptions;
        }
      }
      return result;
    };

    const rawSubclass = choices.subclassId?.trim() ?? '';
    return {
      speciesChoices: normalizeMap(choices.speciesChoices),
      classChoices: normalizeMap(choices.classChoices),
      backgroundChoices: normalizeMap(choices.backgroundChoices),
      subclassId: rawSubclass.length > 0 ? rawSubclass : null,
    };
  }

  private validateSubclass(classRules: ClassDto, subclassId?: string | null): void {
    if (!subclassId) return;
    const valid = classRules.subclasses.some((sc) => sc.id === subclassId);
    if (!valid) {
      throw new HttpError(400, `Unknown subclass '${subclassId}' for class '${classRules.id}'`);
    }
  }

  private async validateAndNormalizeCreatures(
    creatures?: readonly CharacterCreatureDto[],
  ): Promise<CharacterCreatureDto[] | undefined> {
    if (creatures === undefined) return undefined;
    if (creatures.length === 0) return [];

    const catalog = await this.rulesRepo.findMonsters();
    const validIds = new Set(catalog.map((m) => m.monsterId));
    const deduped = new Map<string, CharacterCreatureDto>();

    for (const creature of creatures) {
      const monsterId = creature.monsterId.trim();
      if (!validIds.has(monsterId)) {
        throw new HttpError(400, `Unknown creature monsterId: ${creature.monsterId}`);
      }
      const existing = deduped.get(monsterId);
      if (existing) {
        deduped.set(monsterId, {
          ...creature,
          monsterId,
          isFavorite: existing.isFavorite || creature.isFavorite,
        });
      } else {
        deduped.set(monsterId, { ...creature, monsterId });
      }
    }

    return Array.from(deduped.values());
  }

  private async enrichEquipment(entries: readonly EquipmentEntry[]): Promise<EquipmentEntry[]> {
    const catalog = await this.rulesRepo.findItems();
    const byId = new Map<string, ItemDto>(catalog.map((item) => [item.id, item]));
    const mergedByItemId = new Map<string, EquipmentEntry>();

    for (const rawEntry of entries) {
      const itemId = rawEntry.itemId.trim();
      if (!itemId) continue;

      const ref = byId.get(itemId);
      const enriched: EquipmentEntry = ref
        ? {
            ...rawEntry,
            itemId,
            damage: rawEntry.damage ?? ref.properties?.damage ?? null,
            acBase: rawEntry.acBase ?? ref.properties?.acBase ?? ref.armorClassBase ?? null,
            armorType: rawEntry.armorType ?? ref.properties?.armorType ?? ref.armorType ?? null,
            maxDexBonus: rawEntry.maxDexBonus ?? ref.properties?.maxDexBonus ?? null,
            mastery: rawEntry.mastery ?? ref.properties?.mastery ?? ref.mastery ?? null,
            tooltip: rawEntry.tooltip ?? ref.properties?.tooltip ?? ref.summary,
          }
        : { ...rawEntry, itemId };

      const existing = mergedByItemId.get(itemId);
      if (existing) {
        mergedByItemId.set(itemId, {
          ...existing,
          quantity: existing.quantity + enriched.quantity,
          equipped: existing.equipped || enriched.equipped,
        });
      } else {
        mergedByItemId.set(itemId, enriched);
      }
    }

    return Array.from(mergedByItemId.values());
  }

  private normalizeHpRolls(raw: HpRollsMap | undefined, hitDie: number): HpRollsMap {
    if (!raw) return {};
    const normalized: HpRollsMap = {};
    for (const [key, value] of Object.entries(raw)) {
      const lv = Number(key);
      if (Number.isInteger(lv) && lv >= 2 && lv <= 20 && Number.isFinite(value)) {
        normalized[String(lv)] = Math.max(1, Math.min(hitDie, Math.trunc(value)));
      }
    }
    return normalized;
  }

  private async toDetailDto(record: StoredCharacterRecord): Promise<CharacterDetailDto> {
    const rules = await this.resolveRulesContext(
      record.userId,
      record.speciesId,
      record.classId,
      record.backgroundId,
    );
    const enrichedEquipment = await this.enrichEquipment(record.equipment);

    const derived = this.derivationEngine.derive({
      level: record.level,
      abilityScores: record.abilityScores,
      species: rules.species,
      classRules: rules.classRules,
      background: rules.background,
      choices: record.choices,
      equipment: enrichedEquipment,
      hpMode: record.hpMode,
      hpRolls: record.hpRolls,
      savingThrowOverrides: record.liveState.savingThrowProficiencyOverrides,
      skillProficiencyOverrides: record.liveState.skillProficiencyOverrides,
    });

    const owner = this.userRepo ? await this.userRepo.findById(record.userId) : null;
    const ownerDisplayName = owner?.displayName?.trim() || owner?.email?.split('@')[0] || undefined;

    return {
      id: record.id,
      userId: record.userId,
      ...(ownerDisplayName ? { ownerDisplayName } : {}),
      campaignId: record.campaignId ?? null,
      name: record.name,
      speciesId: record.speciesId,
      classId: record.classId,
      level: record.level,
      backgroundId: record.backgroundId,
      hpMode: record.hpMode,
      hpRolls: record.hpRolls,
      choices: record.choices,
      abilityScores: record.abilityScores,
      story: record.story,
      equipment: enrichedEquipment,
      spells: record.spells,
      creatures: record.creatures,
      liveState: record.liveState,
      derived,
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
    };
  }
}
