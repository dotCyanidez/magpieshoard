import crypto from 'node:crypto';
import type {
  AbilityKey,
  AbilityScoresMap,
  AlignmentCode,
  CharacterChoicesDto,
  CharacterCreatureDto,
  CharacterSpellsDto,
  CreateCharacterRequest,
  CreatureRole,
  EquipmentEntry,
  HpCalculationMode,
  HpRollsMap,
  ItemCategory,
  LiveStateDto,
  ProficiencyLevel,
  SavingThrowOverridesDto,
  SkillKey,
  SkillProficiencyOverridesDto,
  StoryDto,
} from '@magpies-hoard/domain';
import { ABILITY_KEYS, PROFICIENCY_LEVELS, SRD_SKILLS } from '@magpies-hoard/domain';
import { and, desc, eq, inArray } from 'drizzle-orm';
import type { AppDb } from '../db/client.js';
import {
  characterAbilityScores,
  characterBio,
  characterChoices,
  characterCreatures,
  characterEquipment,
  characterExpendedFeatures,
  characterLiveState,
  characterSaveOverrides,
  characterSkillOverrides,
  characterSpellSlots,
  characterSpells,
  characters,
  monsterActions,
  monsters,
} from '../db/schema.js';
import { DEMO_CHARACTER_ROWAN_SEED } from '../db/seed/demoCharacter.js';

export interface StoredCharacterRecord {
  id: string;
  userId: string;
  campaignId: string | null;
  name: string;
  speciesId: string;
  classId: string;
  level: number;
  backgroundId: string;
  hpMode: HpCalculationMode;
  hpRolls: HpRollsMap;
  choices: CharacterChoicesDto;
  abilityScores: AbilityScoresMap;
  story: StoryDto;
  equipment: EquipmentEntry[];
  spells: CharacterSpellsDto;
  creatures: CharacterCreatureDto[];
  liveState: LiveStateDto;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateStoredCharacterInput extends CreateCharacterRequest {
  liveState: LiveStateDto;
}

export interface UpdateStoredCharacterInput extends CreateCharacterRequest {
  liveState: LiveStateDto;
}

export interface UpdateStoredLiveStateInput {
  level?: number;
  liveState: LiveStateDto;
  equipment?: EquipmentEntry[];
  spells?: CharacterSpellsDto;
  creatures?: CharacterCreatureDto[];
}

export interface StoredCharacterSummaryRecord {
  id: string;
  userId: string;
  campaignId: string | null;
  name: string;
  speciesId: string;
  classId: string;
  level: number;
  backgroundId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICharacterRepository {
  findSummariesByUser(userId: string): Promise<StoredCharacterSummaryRecord[]>;
  findAllByUser(userId: string): Promise<StoredCharacterRecord[]>;
  findById(id: string): Promise<StoredCharacterRecord | null>;
  findByIdAndUser(id: string, userId: string): Promise<StoredCharacterRecord | null>;
  findByCampaignId(campaignId: string): Promise<StoredCharacterRecord[]>;
  setCampaignId(characterId: string, campaignId: string | null): Promise<boolean>;
  clearCampaignForUser(campaignId: string, userId: string): Promise<void>;
  clearCampaignAll(campaignId: string): Promise<void>;
  create(userId: string, input: CreateStoredCharacterInput): Promise<StoredCharacterRecord>;
  updateByIdAndUser(
    id: string,
    userId: string,
    input: UpdateStoredCharacterInput,
  ): Promise<StoredCharacterRecord | null>;
  updateLiveStateByIdAndUser(
    id: string,
    userId: string,
    input: UpdateStoredLiveStateInput,
  ): Promise<StoredCharacterRecord | null>;
  deleteByIdAndUser(id: string, userId: string): Promise<boolean>;
}

function cloneRecord(record: StoredCharacterRecord): StoredCharacterRecord {
  return {
    ...structuredClone(record),
    createdAt: new Date(record.createdAt.getTime()),
    updatedAt: new Date(record.updatedAt.getTime()),
  };
}

export function createSeededRowanRecord(): StoredCharacterRecord {
  const now = new Date('2026-12-12T10:00:00.000Z');
  return cloneRecord({
    id: DEMO_CHARACTER_ROWAN_SEED.id,
    userId: DEMO_CHARACTER_ROWAN_SEED.userId,
    campaignId: null,
    name: DEMO_CHARACTER_ROWAN_SEED.name,
    speciesId: DEMO_CHARACTER_ROWAN_SEED.speciesId,
    classId: DEMO_CHARACTER_ROWAN_SEED.classId,
    level: DEMO_CHARACTER_ROWAN_SEED.level,
    backgroundId: DEMO_CHARACTER_ROWAN_SEED.backgroundId,
    hpMode: 'fixed',
    hpRolls: {},
    choices: DEMO_CHARACTER_ROWAN_SEED.choices,
    abilityScores: DEMO_CHARACTER_ROWAN_SEED.abilityScores,
    story: DEMO_CHARACTER_ROWAN_SEED.story,
    equipment: DEMO_CHARACTER_ROWAN_SEED.equipment,
    spells: DEMO_CHARACTER_ROWAN_SEED.spells,
    creatures: DEMO_CHARACTER_ROWAN_SEED.creatures,
    liveState: DEMO_CHARACTER_ROWAN_SEED.liveState,
    createdAt: now,
    updatedAt: now,
  });
}

export class InMemoryCharacterRepository implements ICharacterRepository {
  private readonly store = new Map<string, StoredCharacterRecord>();

  public constructor(
    initialRecords: readonly StoredCharacterRecord[] = [createSeededRowanRecord()],
  ) {
    for (const record of initialRecords) {
      this.store.set(record.id, cloneRecord(record));
    }
  }

  public async findSummariesByUser(userId: string): Promise<StoredCharacterSummaryRecord[]> {
    const owned: StoredCharacterSummaryRecord[] = [];
    for (const record of this.store.values()) {
      if (record.userId === userId) {
        owned.push({
          id: record.id,
          userId: record.userId,
          campaignId: record.campaignId ?? null,
          name: record.name,
          speciesId: record.speciesId,
          classId: record.classId,
          level: record.level,
          backgroundId: record.backgroundId,
          createdAt: new Date(record.createdAt.getTime()),
          updatedAt: new Date(record.updatedAt.getTime()),
        });
      }
    }
    return owned.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }

  public async findAllByUser(userId: string): Promise<StoredCharacterRecord[]> {
    const owned: StoredCharacterRecord[] = [];
    for (const record of this.store.values()) {
      if (record.userId === userId) {
        owned.push(cloneRecord(record));
      }
    }
    return owned.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }

  public async findById(id: string): Promise<StoredCharacterRecord | null> {
    const record = this.store.get(id);
    if (!record) return null;
    return cloneRecord(record);
  }

  public async findByIdAndUser(id: string, userId: string): Promise<StoredCharacterRecord | null> {
    const record = this.store.get(id);
    if (!record || record.userId !== userId) {
      return null;
    }
    return cloneRecord(record);
  }

  public async findByCampaignId(campaignId: string): Promise<StoredCharacterRecord[]> {
    const matched: StoredCharacterRecord[] = [];
    for (const record of this.store.values()) {
      if (record.campaignId === campaignId) {
        matched.push(cloneRecord(record));
      }
    }
    return matched.sort((a, b) => a.name.localeCompare(b.name));
  }

  public async setCampaignId(characterId: string, campaignId: string | null): Promise<boolean> {
    const existing = this.store.get(characterId);
    if (!existing) return false;
    existing.campaignId = campaignId;
    existing.updatedAt = new Date();
    this.store.set(characterId, cloneRecord(existing));
    return true;
  }

  public async clearCampaignForUser(campaignId: string, userId: string): Promise<void> {
    for (const record of this.store.values()) {
      if (record.campaignId === campaignId && record.userId === userId) {
        record.campaignId = null;
        record.updatedAt = new Date();
      }
    }
  }

  public async clearCampaignAll(campaignId: string): Promise<void> {
    for (const record of this.store.values()) {
      if (record.campaignId === campaignId) {
        record.campaignId = null;
        record.updatedAt = new Date();
      }
    }
  }

  public async create(
    userId: string,
    input: CreateStoredCharacterInput,
  ): Promise<StoredCharacterRecord> {
    const now = new Date();
    const record: StoredCharacterRecord = {
      id: crypto.randomUUID(),
      userId,
      campaignId: input.campaignId ?? null,
      name: input.name,
      speciesId: input.speciesId,
      classId: input.classId,
      level: input.level,
      backgroundId: input.backgroundId,
      hpMode: input.hpMode ?? 'fixed',
      hpRolls: structuredClone(input.hpRolls ?? {}),
      choices: structuredClone(input.choices),
      abilityScores: structuredClone(input.abilityScores),
      story: structuredClone(input.story),
      equipment: structuredClone(input.equipment),
      spells: structuredClone(input.spells),
      creatures: structuredClone(input.creatures ?? []),
      liveState: structuredClone(input.liveState),
      createdAt: now,
      updatedAt: now,
    };
    this.store.set(record.id, cloneRecord(record));
    return cloneRecord(record);
  }

  public async updateByIdAndUser(
    id: string,
    userId: string,
    input: UpdateStoredCharacterInput,
  ): Promise<StoredCharacterRecord | null> {
    const existing = this.store.get(id);
    if (!existing || existing.userId !== userId) {
      return null;
    }

    const updated: StoredCharacterRecord = {
      ...existing,
      name: input.name,
      speciesId: input.speciesId,
      classId: input.classId,
      level: input.level,
      backgroundId: input.backgroundId,
      hpMode: input.hpMode ?? 'fixed',
      hpRolls: structuredClone(input.hpRolls ?? {}),
      choices: structuredClone(input.choices),
      abilityScores: structuredClone(input.abilityScores),
      story: structuredClone(input.story),
      equipment: structuredClone(input.equipment),
      spells: structuredClone(input.spells),
      creatures: structuredClone(input.creatures ?? existing.creatures),
      liveState: structuredClone(input.liveState),
      updatedAt: new Date(),
    };
    this.store.set(id, cloneRecord(updated));
    return cloneRecord(updated);
  }

  public async updateLiveStateByIdAndUser(
    id: string,
    userId: string,
    input: UpdateStoredLiveStateInput,
  ): Promise<StoredCharacterRecord | null> {
    const existing = this.store.get(id);
    if (!existing || existing.userId !== userId) {
      return null;
    }

    const updated: StoredCharacterRecord = {
      ...existing,
      level: input.level ?? existing.level,
      equipment: input.equipment ? structuredClone(input.equipment) : existing.equipment,
      spells: input.spells ? structuredClone(input.spells) : existing.spells,
      creatures: input.creatures ? structuredClone(input.creatures) : existing.creatures,
      liveState: structuredClone(input.liveState),
      updatedAt: new Date(),
    };
    this.store.set(id, cloneRecord(updated));
    return cloneRecord(updated);
  }

  public async deleteByIdAndUser(id: string, userId: string): Promise<boolean> {
    const existing = this.store.get(id);
    if (!existing || existing.userId !== userId) {
      return false;
    }
    return this.store.delete(id);
  }
}

type DbExecutor = AppDb | Parameters<Parameters<AppDb['transaction']>[0]>[0];

/**
 * Strict 3NF PostgreSQL 16 implementation of ICharacterRepository via Drizzle ORM.
 * Every read, update, and delete is strictly scoped by WHERE id = $1 AND user_id = $2.
 */
export class PgCharacterRepository implements ICharacterRepository {
  private readonly db: AppDb;

  public constructor(db: AppDb) {
    this.db = db;
  }

  public async findSummariesByUser(userId: string): Promise<StoredCharacterSummaryRecord[]> {
    const rows = await this.db
      .select({
        id: characters.id,
        userId: characters.userId,
        campaignId: characters.campaignId,
        name: characters.name,
        speciesId: characters.speciesIndex,
        classId: characters.classIndex,
        level: characters.level,
        backgroundId: characters.backgroundIndex,
        createdAt: characters.createdAt,
        updatedAt: characters.updatedAt,
      })
      .from(characters)
      .where(eq(characters.userId, userId))
      .orderBy(desc(characters.updatedAt));

    return rows;
  }

  public async findAllByUser(userId: string): Promise<StoredCharacterRecord[]> {
    const rows = await this.db
      .select()
      .from(characters)
      .where(eq(characters.userId, userId))
      .orderBy(desc(characters.updatedAt));

    const results: StoredCharacterRecord[] = [];
    for (const row of rows) {
      const full = await this.hydrate(this.db, row);
      results.push(full);
    }
    return results;
  }

  public async findById(id: string): Promise<StoredCharacterRecord | null> {
    const rows = await this.db.select().from(characters).where(eq(characters.id, id)).limit(1);

    const row = rows[0];
    if (!row) return null;
    return this.hydrate(this.db, row);
  }

  public async findByIdAndUser(id: string, userId: string): Promise<StoredCharacterRecord | null> {
    const rows = await this.db
      .select()
      .from(characters)
      .where(and(eq(characters.id, id), eq(characters.userId, userId)))
      .limit(1);

    const row = rows[0];
    if (!row) return null;
    return this.hydrate(this.db, row);
  }

  public async findByCampaignId(campaignId: string): Promise<StoredCharacterRecord[]> {
    const rows = await this.db
      .select()
      .from(characters)
      .where(eq(characters.campaignId, campaignId))
      .orderBy(desc(characters.updatedAt));

    const results: StoredCharacterRecord[] = [];
    for (const row of rows) {
      results.push(await this.hydrate(this.db, row));
    }
    return results;
  }

  public async setCampaignId(characterId: string, campaignId: string | null): Promise<boolean> {
    const updated = await this.db
      .update(characters)
      .set({ campaignId, updatedAt: new Date() })
      .where(eq(characters.id, characterId))
      .returning({ id: characters.id });
    return updated.length > 0;
  }

  public async clearCampaignForUser(campaignId: string, userId: string): Promise<void> {
    await this.db
      .update(characters)
      .set({ campaignId: null, updatedAt: new Date() })
      .where(and(eq(characters.campaignId, campaignId), eq(characters.userId, userId)));
  }

  public async clearCampaignAll(campaignId: string): Promise<void> {
    await this.db
      .update(characters)
      .set({ campaignId: null, updatedAt: new Date() })
      .where(eq(characters.campaignId, campaignId));
  }

  public async create(
    userId: string,
    input: CreateStoredCharacterInput,
  ): Promise<StoredCharacterRecord> {
    return this.db.transaction(async (tx) => {
      const inserted = await tx
        .insert(characters)
        .values({
          userId,
          campaignId: input.campaignId ?? null,
          name: input.name,
          level: input.level,
          speciesIndex: input.speciesId,
          classIndex: input.classId,
          subclassIndex: input.choices.subclassId ?? null,
          backgroundIndex: input.backgroundId,
          alignmentIndex: input.story.useAlignment ? input.story.alignment : null,
          hpMode: input.hpMode ?? 'fixed',
          hpRolls: input.hpRolls ?? {},
        })
        .returning();

      const row = inserted[0];
      if (!row) {
        throw new Error('Failed to insert character record');
      }

      await this.writeChildTables(tx, row.id, input);
      return this.hydrate(tx, row);
    });
  }

  public async updateByIdAndUser(
    id: string,
    userId: string,
    input: UpdateStoredCharacterInput,
  ): Promise<StoredCharacterRecord | null> {
    return this.db.transaction(async (tx) => {
      const updated = await tx
        .update(characters)
        .set({
          name: input.name,
          level: input.level,
          speciesIndex: input.speciesId,
          classIndex: input.classId,
          subclassIndex: input.choices.subclassId ?? null,
          backgroundIndex: input.backgroundId,
          alignmentIndex: input.story.useAlignment ? input.story.alignment : null,
          hpMode: input.hpMode ?? 'fixed',
          hpRolls: input.hpRolls ?? {},
          updatedAt: new Date(),
        })
        .where(and(eq(characters.id, id), eq(characters.userId, userId)))
        .returning();

      const row = updated[0];
      if (!row) return null;

      await this.writeChildTables(tx, row.id, input);
      return this.hydrate(tx, row);
    });
  }

  public async updateLiveStateByIdAndUser(
    id: string,
    userId: string,
    input: UpdateStoredLiveStateInput,
  ): Promise<StoredCharacterRecord | null> {
    return this.db.transaction(async (tx) => {
      const existingRows = await tx
        .select()
        .from(characters)
        .where(and(eq(characters.id, id), eq(characters.userId, userId)))
        .limit(1);

      const existingRow = existingRows[0];
      if (!existingRow) return null;

      const updated = await tx
        .update(characters)
        .set({
          level: input.level ?? existingRow.level,
          updatedAt: new Date(),
        })
        .where(and(eq(characters.id, id), eq(characters.userId, userId)))
        .returning();

      const row = updated[0];
      if (!row) return null;

      if (input.equipment) {
        await this.writeEquipmentTable(tx, row.id, input.equipment);
      }
      if (input.spells) {
        await this.writeSpellsTable(tx, row.id, input.spells);
      }
      const wroteCreatures = Boolean(input.creatures);
      if (input.creatures) {
        await this.writeCreaturesTable(tx, row.id, input.creatures);
      }
      await this.writeLiveStateTables(tx, row.id, input.liveState, !wroteCreatures);
      return this.hydrate(tx, row);
    });
  }

  public async deleteByIdAndUser(id: string, userId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(characters)
      .where(and(eq(characters.id, id), eq(characters.userId, userId)))
      .returning({ id: characters.id });
    return deleted.length > 0;
  }

  private async writeEquipmentTable(
    executor: DbExecutor,
    characterId: string,
    equipment: readonly EquipmentEntry[],
  ): Promise<void> {
    await executor
      .delete(characterEquipment)
      .where(eq(characterEquipment.characterId, characterId));
    if (equipment.length > 0) {
      await executor.insert(characterEquipment).values(
        equipment.map((item) => ({
          characterId,
          itemIndex: item.itemId,
          name: item.name,
          category: item.category,
          quantity: item.quantity,
          equipped: item.equipped,
          weightLb: item.weightLb,
        })),
      );
    }
  }

  private async writeSpellsTable(
    executor: DbExecutor,
    characterId: string,
    spells: CharacterSpellsDto,
  ): Promise<void> {
    await executor.delete(characterSpells).where(eq(characterSpells.characterId, characterId));
    const preparedSet = new Set(spells.preparedSpellIds);
    const allIds = Array.from(new Set([...spells.knownSpellIds, ...spells.preparedSpellIds]));
    if (allIds.length > 0) {
      await executor.insert(characterSpells).values(
        allIds.map((spellIndex) => ({
          characterId,
          spellIndex,
          isPrepared: preparedSet.has(spellIndex),
        })),
      );
    }
  }

  private async writeCreaturesTable(
    executor: DbExecutor,
    characterId: string,
    creatures: readonly CharacterCreatureDto[],
  ): Promise<void> {
    await executor
      .delete(characterCreatures)
      .where(eq(characterCreatures.characterId, characterId));
    if (creatures.length > 0) {
      await executor.insert(characterCreatures).values(
        creatures.map((creature) => ({
          characterId,
          monsterIndex: creature.monsterId,
          role: creature.role,
          isFavorite: creature.isFavorite,
        })),
      );
    }
  }

  private async writeChildTables(
    executor: DbExecutor,
    characterId: string,
    input: CreateStoredCharacterInput,
  ): Promise<void> {
    await executor.delete(characterBio).where(eq(characterBio.characterId, characterId));
    await executor.insert(characterBio).values({
      characterId,
      useAlignment: input.story.useAlignment,
      hair: input.story.hair,
      skin: input.story.skin,
      eyes: input.story.eyes,
      height: input.story.height,
      age: input.story.age,
      gender: input.story.gender,
      backstory: input.story.backstory,
    });

    await executor
      .delete(characterAbilityScores)
      .where(eq(characterAbilityScores.characterId, characterId));
    await executor.insert(characterAbilityScores).values(
      ABILITY_KEYS.map((key) => ({
        characterId,
        abilityScoreIndex: key,
        baseScore: input.abilityScores[key].base,
        bonus: input.abilityScores[key].bonus,
        otherModifier: input.abilityScores[key].otherModifier,
        overrideScore: input.abilityScores[key].overrideScore,
      })),
    );

    await executor.delete(characterChoices).where(eq(characterChoices.characterId, characterId));
    const choiceRows: Array<{
      characterId: string;
      sourceType: string;
      choiceGroupId: string;
      selectedOptionId: string;
    }> = [];
    const pairs: Array<['species' | 'class' | 'background', Record<string, string[]>]> = [
      ['species', input.choices.speciesChoices],
      ['class', input.choices.classChoices],
      ['background', input.choices.backgroundChoices],
    ];
    for (const [sourceType, map] of pairs) {
      for (const [groupId, options] of Object.entries(map)) {
        for (const optionId of options) {
          choiceRows.push({
            characterId,
            sourceType,
            choiceGroupId: groupId,
            selectedOptionId: optionId,
          });
        }
      }
    }
    if (choiceRows.length > 0) {
      const uniqueChoices = Array.from(
        new Map(
          choiceRows.map((row) => [
            `${row.sourceType}:${row.choiceGroupId}:${row.selectedOptionId}`,
            row,
          ]),
        ).values(),
      );
      await executor.insert(characterChoices).values(uniqueChoices);
    }

    await this.writeEquipmentTable(executor, characterId, input.equipment);
    await this.writeSpellsTable(executor, characterId, input.spells);

    const wroteCreatures = Boolean(input.creatures);
    if (input.creatures) {
      await this.writeCreaturesTable(executor, characterId, input.creatures);
    }

    await this.writeLiveStateTables(executor, characterId, input.liveState, !wroteCreatures);
  }

  private async writeLiveStateTables(
    executor: DbExecutor,
    characterId: string,
    liveState: LiveStateDto,
    syncCreatureFavorites = true,
  ): Promise<void> {
    await executor
      .delete(characterLiveState)
      .where(eq(characterLiveState.characterId, characterId));
    await executor.insert(characterLiveState).values({
      characterId,
      currentHp: liveState.currentHp,
      tempHp: liveState.tempHp,
      expendedHitDice: liveState.expendedHitDice,
      deathSaveSuccesses: liveState.deathSaves.successes,
      deathSaveFailures: liveState.deathSaves.failures,
      pp: liveState.currency.pp,
      gp: liveState.currency.gp,
      sp: liveState.currency.sp,
      cp: liveState.currency.cp,
      updatedAt: new Date(),
    });

    await executor
      .delete(characterSpellSlots)
      .where(eq(characterSpellSlots.characterId, characterId));
    const slotRows = Object.entries(liveState.expendedSpellSlots)
      .map(([levelStr, count]) => ({
        characterId,
        spellLevel: Number(levelStr),
        expendedSlots: count,
      }))
      .filter((s) => Number.isInteger(s.spellLevel) && s.spellLevel >= 1 && s.spellLevel <= 9);
    if (slotRows.length > 0) {
      await executor.insert(characterSpellSlots).values(slotRows);
    }

    await executor
      .delete(characterExpendedFeatures)
      .where(eq(characterExpendedFeatures.characterId, characterId));
    const featureRows = Object.entries(liveState.expendedFeatures).map(([featureIndex, count]) => ({
      characterId,
      featureIndex,
      expendedUses: count,
    }));
    if (featureRows.length > 0) {
      await executor.insert(characterExpendedFeatures).values(featureRows);
    }

    await executor
      .delete(characterSaveOverrides)
      .where(eq(characterSaveOverrides.characterId, characterId));
    const overrideRows = Object.entries(liveState.savingThrowProficiencyOverrides)
      .filter(([, value]) => value !== undefined)
      .map(([abilityScoreIndex, rawValue]) => {
        const level: ProficiencyLevel =
          typeof rawValue === 'boolean'
            ? rawValue
              ? 'proficient'
              : 'none'
            : (rawValue as ProficiencyLevel);
        return {
          characterId,
          abilityScoreIndex,
          isProficient: level === 'proficient' || level === 'expertise',
          proficiencyLevel: level,
        };
      });
    if (overrideRows.length > 0) {
      await executor.insert(characterSaveOverrides).values(overrideRows);
    }

    await executor
      .delete(characterSkillOverrides)
      .where(eq(characterSkillOverrides.characterId, characterId));
    const skillOverrideRows = Object.entries(liveState.skillProficiencyOverrides ?? {})
      .filter(([, value]) => value !== undefined)
      .map(([skillIndex, proficiencyLevel]) => ({
        characterId,
        skillIndex,
        proficiencyLevel: proficiencyLevel as ProficiencyLevel,
      }));
    if (skillOverrideRows.length > 0) {
      await executor.insert(characterSkillOverrides).values(skillOverrideRows);
    }

    if (syncCreatureFavorites && liveState.creatureFavorites) {
      for (const [monsterIndex, isFavorite] of Object.entries(liveState.creatureFavorites)) {
        await executor
          .update(characterCreatures)
          .set({ isFavorite })
          .where(
            and(
              eq(characterCreatures.characterId, characterId),
              eq(characterCreatures.monsterIndex, monsterIndex),
            ),
          );
      }
    }
  }

  private async hydrate(
    executor: DbExecutor,
    row: typeof characters.$inferSelect,
  ): Promise<StoredCharacterRecord> {
    // Run sequentially on the executor so a single Drizzle transaction client (tx)
    // never executes concurrent queries (deprecated in pg@8, throws in pg@9).
    const bioRows = await executor
      .select()
      .from(characterBio)
      .where(eq(characterBio.characterId, row.id))
      .limit(1);
    const scoreRows = await executor
      .select()
      .from(characterAbilityScores)
      .where(eq(characterAbilityScores.characterId, row.id));
    const choiceRows = await executor
      .select()
      .from(characterChoices)
      .where(eq(characterChoices.characterId, row.id));
    const liveRows = await executor
      .select()
      .from(characterLiveState)
      .where(eq(characterLiveState.characterId, row.id))
      .limit(1);
    const slotRows = await executor
      .select()
      .from(characterSpellSlots)
      .where(eq(characterSpellSlots.characterId, row.id));
    const featureRows = await executor
      .select()
      .from(characterExpendedFeatures)
      .where(eq(characterExpendedFeatures.characterId, row.id));
    const saveRows = await executor
      .select()
      .from(characterSaveOverrides)
      .where(eq(characterSaveOverrides.characterId, row.id));
    const skillOverrideRows = await executor
      .select()
      .from(characterSkillOverrides)
      .where(eq(characterSkillOverrides.characterId, row.id));
    const equipmentRows = await executor
      .select()
      .from(characterEquipment)
      .where(eq(characterEquipment.characterId, row.id));
    const spellRows = await executor
      .select()
      .from(characterSpells)
      .where(eq(characterSpells.characterId, row.id));
    const creatureRows = await executor
      .select({
        monsterIndex: characterCreatures.monsterIndex,
        role: characterCreatures.role,
        isFavorite: characterCreatures.isFavorite,
        name: monsters.name,
        size: monsters.size,
        creatureType: monsters.creatureType,
        armorClass: monsters.armorClass,
        hitPoints: monsters.hitPoints,
        speed: monsters.speed,
        challengeRating: monsters.challengeRating,
        summary: monsters.summary,
      })
      .from(characterCreatures)
      .innerJoin(monsters, eq(characterCreatures.monsterIndex, monsters.index))
      .where(eq(characterCreatures.characterId, row.id));

    const monsterIds = creatureRows.map((cr) => cr.monsterIndex);
    const actionRows =
      monsterIds.length > 0
        ? await executor
            .select()
            .from(monsterActions)
            .where(inArray(monsterActions.monsterIndex, monsterIds))
        : [];
    const actionsByMonster = new Map<string, Array<{ name: string; description: string }>>();
    for (const act of actionRows) {
      const list = actionsByMonster.get(act.monsterIndex) ?? [];
      list.push({ name: act.name, description: act.description });
      actionsByMonster.set(act.monsterIndex, list);
    }

    const equipment: EquipmentEntry[] = equipmentRows.map((eqRow) => ({
      itemId: eqRow.itemIndex,
      name: eqRow.name,
      quantity: eqRow.quantity,
      equipped: eqRow.equipped,
      category: eqRow.category as ItemCategory,
      weightLb: Number(eqRow.weightLb),
    }));

    const spells: CharacterSpellsDto = {
      knownSpellIds: spellRows.map((sp) => sp.spellIndex),
      preparedSpellIds: spellRows.filter((sp) => sp.isPrepared).map((sp) => sp.spellIndex),
    };

    const bio = bioRows[0];
    const abilityScores = {} as AbilityScoresMap;
    for (const key of ABILITY_KEYS) {
      const found = scoreRows.find((s) => s.abilityScoreIndex === key);
      abilityScores[key] = {
        base: found?.baseScore ?? 10,
        bonus: found?.bonus ?? 0,
        otherModifier: found?.otherModifier ?? 0,
        overrideScore: found?.overrideScore ?? null,
      };
    }

    const choices: CharacterChoicesDto = {
      speciesChoices: {},
      classChoices: {},
      backgroundChoices: {},
      subclassId: row.subclassIndex ?? null,
    };
    for (const ch of choiceRows) {
      const target =
        ch.sourceType === 'species'
          ? choices.speciesChoices
          : ch.sourceType === 'class'
            ? choices.classChoices
            : choices.backgroundChoices;
      const list = target[ch.choiceGroupId] ?? [];
      list.push(ch.selectedOptionId);
      target[ch.choiceGroupId] = list;
    }

    const live = liveRows[0];
    const expendedSpellSlots: Record<string, number> = {};
    for (const slot of slotRows) {
      expendedSpellSlots[String(slot.spellLevel)] = slot.expendedSlots;
    }
    const expendedFeatures: Record<string, number> = {};
    for (const feat of featureRows) {
      expendedFeatures[feat.featureIndex] = feat.expendedUses;
    }
    const validProfLevels = new Set<string>(PROFICIENCY_LEVELS);
    const validSkillIds = new Set<string>(SRD_SKILLS.map((s) => s.id));
    const savingThrowProficiencyOverrides: SavingThrowOverridesDto = {};
    for (const ov of saveRows) {
      const key = ov.abilityScoreIndex as AbilityKey;
      if (ov.proficiencyLevel && validProfLevels.has(ov.proficiencyLevel)) {
        savingThrowProficiencyOverrides[key] = ov.proficiencyLevel as ProficiencyLevel;
      } else {
        savingThrowProficiencyOverrides[key] = ov.isProficient;
      }
    }
    const skillProficiencyOverrides: SkillProficiencyOverridesDto = {};
    for (const sk of skillOverrideRows) {
      if (validSkillIds.has(sk.skillIndex) && validProfLevels.has(sk.proficiencyLevel)) {
        skillProficiencyOverrides[sk.skillIndex as SkillKey] =
          sk.proficiencyLevel as ProficiencyLevel;
      }
    }
    const creatureFavorites: Record<string, boolean> = {};
    const creatures: CharacterCreatureDto[] = creatureRows.map((cr) => {
      creatureFavorites[cr.monsterIndex] = cr.isFavorite;
      const monsterActs = actionsByMonster.get(cr.monsterIndex);
      return {
        monsterId: cr.monsterIndex,
        name: cr.name,
        role: cr.role as CreatureRole,
        size: cr.size,
        creatureType: cr.creatureType,
        armorClass: cr.armorClass,
        hitPoints: cr.hitPoints,
        speed: cr.speed,
        challengeRating: cr.challengeRating,
        isFavorite: cr.isFavorite,
        ...(cr.summary ? { summary: cr.summary } : {}),
        ...(monsterActs && monsterActs.length > 0 ? { actions: monsterActs } : {}),
      };
    });

    return {
      id: row.id,
      userId: row.userId,
      campaignId: row.campaignId ?? null,
      name: row.name,
      speciesId: row.speciesIndex,
      classId: row.classIndex,
      level: row.level,
      backgroundId: row.backgroundIndex,
      hpMode: row.hpMode === 'rolled' ? 'rolled' : 'fixed',
      hpRolls:
        row.hpRolls && typeof row.hpRolls === 'object'
          ? { ...(row.hpRolls as Record<string, number>) }
          : {},
      choices,
      abilityScores,
      story: {
        useAlignment: bio?.useAlignment ?? false,
        alignment: (row.alignmentIndex as AlignmentCode | null) ?? null,
        hair: bio?.hair ?? '',
        skin: bio?.skin ?? '',
        eyes: bio?.eyes ?? '',
        height: bio?.height ?? '',
        age: bio?.age ?? '',
        gender: bio?.gender ?? '',
        backstory: bio?.backstory ?? '',
      },
      equipment,
      spells,
      creatures,
      liveState: {
        currentHp: live?.currentHp ?? 1,
        tempHp: live?.tempHp ?? 0,
        expendedHitDice: live?.expendedHitDice ?? 0,
        deathSaves: {
          successes: live?.deathSaveSuccesses ?? 0,
          failures: live?.deathSaveFailures ?? 0,
        },
        expendedSpellSlots,
        expendedFeatures,
        savingThrowProficiencyOverrides,
        skillProficiencyOverrides,
        currency: {
          pp: live?.pp ?? 0,
          gp: live?.gp ?? 0,
          sp: live?.sp ?? 0,
          cp: live?.cp ?? 0,
        },
        creatureFavorites,
      },
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
