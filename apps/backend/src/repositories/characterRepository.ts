import crypto from 'node:crypto';
import type { CharacterDto, CharacterLiveState, CreateCharacterDto } from '@magpies-hoard/domain';
import type { AppDb } from '../db/client.js';
import {
  characterAbilityScores,
  characterBio,
  characterLiveState,
  characters,
} from '../db/schema.js';

export interface ICharacterRepository {
  create(
    userId: string,
    input: CreateCharacterDto,
    initialLiveState: CharacterLiveState,
  ): Promise<CharacterDto>;
}

export class InMemoryCharacterRepository implements ICharacterRepository {
  private readonly characters = new Map<string, CharacterDto>();

  public async create(
    userId: string,
    input: CreateCharacterDto,
    initialLiveState: CharacterLiveState,
  ): Promise<CharacterDto> {
    const now = new Date().toISOString();
    const record: CharacterDto = {
      id: crypto.randomUUID(),
      userId,
      name: input.name,
      level: input.level,
      speciesIndex: input.speciesIndex,
      subspeciesIndex: input.subspeciesIndex,
      classIndex: input.classIndex,
      subclassIndex: input.subclassIndex,
      backgroundIndex: input.backgroundIndex,
      abilityMode: input.abilityMode ?? 'point-buy',
      bio: { ...input.bio },
      abilityScores: input.abilityScores.map((s) => ({ ...s })),
      liveState: { ...initialLiveState },
      createdAt: now,
      updatedAt: now,
    };

    this.characters.set(record.id, record);
    return record;
  }
}

export class DrizzleCharacterRepository implements ICharacterRepository {
  private readonly db: AppDb;

  public constructor(db: AppDb) {
    this.db = db;
  }

  public async create(
    userId: string,
    input: CreateCharacterDto,
    initialLiveState: CharacterLiveState,
  ): Promise<CharacterDto> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .insert(characters)
        .values({
          userId,
          name: input.name,
          level: input.level,
          speciesIndex: input.speciesIndex,
          subspeciesIndex: input.subspeciesIndex,
          classIndex: input.classIndex,
          subclassIndex: input.subclassIndex,
          backgroundIndex: input.backgroundIndex,
          alignmentIndex: input.bio.useAlignment ? input.bio.alignmentIndex : null,
        })
        .returning();

      if (!row) {
        throw new Error('Failed to insert character row');
      }

      await tx.insert(characterBio).values({
        characterId: row.id,
        useAlignment: input.bio.useAlignment,
        hair: input.bio.hair,
        skin: input.bio.skin,
        eyes: input.bio.eyes,
        height: input.bio.height,
        age: input.bio.age,
        gender: input.bio.gender,
        backstory: input.bio.backstory,
      });

      await tx.insert(characterLiveState).values({
        characterId: row.id,
        currentHp: initialLiveState.currentHp,
        tempHp: initialLiveState.tempHp,
        expendedHitDice: initialLiveState.expendedHitDice,
        deathSaveSuccesses: initialLiveState.deathSaveSuccesses,
        deathSaveFailures: initialLiveState.deathSaveFailures,
        gp: initialLiveState.gp,
        sp: initialLiveState.sp,
        cp: initialLiveState.cp,
      });

      await tx.insert(characterAbilityScores).values(
        input.abilityScores.map((s) => ({
          characterId: row.id,
          abilityScoreIndex: s.ability,
          baseScore: s.baseScore,
          bonus: s.bonus,
          otherModifier: s.otherModifier,
          overrideScore: s.overrideScore,
        })),
      );

      return {
        id: row.id,
        userId: row.userId,
        name: row.name,
        level: row.level,
        speciesIndex: row.speciesIndex,
        subspeciesIndex: row.subspeciesIndex,
        classIndex: row.classIndex,
        subclassIndex: row.subclassIndex,
        backgroundIndex: row.backgroundIndex,
        abilityMode: input.abilityMode ?? 'point-buy',
        bio: { ...input.bio },
        abilityScores: input.abilityScores.map((s) => ({ ...s })),
        liveState: { ...initialLiveState },
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      };
    });
  }
}
