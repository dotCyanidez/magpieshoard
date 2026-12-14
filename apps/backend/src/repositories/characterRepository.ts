import crypto from 'node:crypto';
import type { CharacterDto, CharacterLiveState, CreateCharacterDto } from '@magpies-hoard/domain';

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
