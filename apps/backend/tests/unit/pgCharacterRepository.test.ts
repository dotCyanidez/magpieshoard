import { describe, expect, it, vi } from 'vitest';
import type { AppDb } from '../../src/db/client.js';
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
} from '../../src/db/schema.js';
import {
  PgCharacterRepository,
  createSeededRowanRecord,
} from '../../src/repositories/characterRepository.js';

function createFakePgDb() {
  const insertedTables: unknown[] = [];
  const insertedValuesByTable = new Map<unknown, unknown[]>();
  const updatedTables: unknown[] = [];
  const deletedTables: unknown[] = [];

  const rowan = createSeededRowanRecord();
  const baseCharacterRow = {
    id: rowan.id,
    userId: rowan.userId,
    name: rowan.name,
    level: rowan.level,
    speciesIndex: rowan.speciesId,
    subspeciesIndex: null,
    classIndex: rowan.classId,
    subclassIndex: null,
    backgroundIndex: rowan.backgroundId,
    alignmentIndex: null,
    createdAt: rowan.createdAt,
    updatedAt: rowan.updatedAt,
  };

  let selectCount = 0;

  const makeExecutor = () => {
    const exec = {
      select: vi.fn().mockImplementation(() => {
        selectCount += 1;
        return {
          from: (table: unknown) => {
            const resolveRows = () => {
              if (table === characters) return [baseCharacterRow];
              if (table === characterBio) {
                return [
                  {
                    characterId: rowan.id,
                    useAlignment: false,
                    hair: rowan.story.hair,
                    skin: rowan.story.skin,
                    eyes: rowan.story.eyes,
                    height: rowan.story.height,
                    age: rowan.story.age,
                    gender: rowan.story.gender,
                    backstory: rowan.story.backstory,
                  },
                ];
              }
              if (table === characterAbilityScores) {
                return Object.entries(rowan.abilityScores).map(([key, val]) => ({
                  characterId: rowan.id,
                  abilityScoreIndex: key,
                  baseScore: val.base,
                  bonus: val.bonus,
                  otherModifier: val.otherModifier,
                  overrideScore: val.overrideScore,
                }));
              }
              if (table === characterChoices) return [];
              if (table === characterLiveState) {
                return [
                  {
                    characterId: rowan.id,
                    currentHp: 12,
                    tempHp: 0,
                    expendedHitDice: 0,
                    deathSaveSuccesses: 0,
                    deathSaveFailures: 0,
                    pp: 1,
                    gp: 23,
                    sp: 0,
                    cp: 0,
                    updatedAt: rowan.updatedAt,
                  },
                ];
              }
              if (table === characterSpellSlots) return [];
              if (table === characterExpendedFeatures) return [];
              if (table === characterSaveOverrides) return [];
              if (table === characterSkillOverrides) return [];
              if (table === characterEquipment) {
                return rowan.equipment.map((item) => ({
                  characterId: rowan.id,
                  itemIndex: item.itemId,
                  name: item.name,
                  category: item.category,
                  quantity: item.quantity,
                  equipped: item.equipped,
                  weightLb: item.weightLb,
                }));
              }
              if (table === characterSpells) {
                return [
                  { characterId: rowan.id, spellIndex: 'bless', isPrepared: true },
                  { characterId: rowan.id, spellIndex: 'divine-smite', isPrepared: false },
                ];
              }
              if (table === characterCreatures) {
                return [
                  {
                    monsterIndex: 'riding-horse',
                    role: 'companion',
                    isFavorite: true,
                    name: 'Riding Horse',
                    size: 'Large',
                    creatureType: 'Beast',
                    armorClass: 11,
                    hitPoints: 13,
                    speed: '60 ft.',
                    challengeRating: '1/4',
                    summary: 'A trained road mount.',
                  },
                ];
              }
              if (table === monsterActions) {
                return [
                  {
                    monsterIndex: 'riding-horse',
                    name: 'Hooves',
                    description: 'Melee Attack: +5 to hit.',
                  },
                ];
              }
              return [];
            };

            const chain = {
              innerJoin: () => chain,
              where: () => {
                const rows = resolveRows();
                const promise = Promise.resolve(rows) as Promise<unknown[]> & {
                  limit: () => Promise<unknown[]>;
                  orderBy: () => Promise<unknown[]>;
                };
                promise.limit = () => Promise.resolve(rows);
                promise.orderBy = () =>
                  Promise.resolve(
                    table === characters
                      ? [
                          {
                            id: baseCharacterRow.id,
                            userId: baseCharacterRow.userId,
                            name: baseCharacterRow.name,
                            speciesId: baseCharacterRow.speciesIndex,
                            classId: baseCharacterRow.classIndex,
                            level: baseCharacterRow.level,
                            backgroundId: baseCharacterRow.backgroundIndex,
                            updatedAt: baseCharacterRow.updatedAt,
                          },
                        ]
                      : rows,
                  );
                return promise;
              },
            };
            return chain;
          },
        };
      }),
      insert: vi.fn().mockImplementation((table: unknown) => {
        insertedTables.push(table);
        return {
          values: (vals: unknown) => {
            const list = insertedValuesByTable.get(table) ?? [];
            list.push(vals);
            insertedValuesByTable.set(table, list);
            const p = Promise.resolve([baseCharacterRow]) as Promise<unknown[]> & {
              returning: () => Promise<unknown[]>;
            };
            p.returning = () => Promise.resolve([baseCharacterRow]);
            return p;
          },
        };
      }),
      update: vi.fn().mockImplementation((table: unknown) => {
        updatedTables.push(table);
        return {
          set: () => ({
            where: () => {
              const p = Promise.resolve([baseCharacterRow]) as Promise<unknown[]> & {
                returning: () => Promise<unknown[]>;
              };
              p.returning = () => Promise.resolve([baseCharacterRow]);
              return p;
            },
          }),
        };
      }),
      delete: vi.fn().mockImplementation((table: unknown) => {
        deletedTables.push(table);
        return {
          where: () => {
            const p = Promise.resolve([{ id: rowan.id }]) as Promise<unknown[]> & {
              returning: () => Promise<unknown[]>;
            };
            p.returning = () => Promise.resolve([{ id: rowan.id }]);
            return p;
          },
        };
      }),
      transaction: vi.fn().mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => {
        return cb(exec);
      }),
    };
    return exec;
  };

  return {
    db: makeExecutor() as unknown as AppDb,
    insertedTables,
    insertedValuesByTable,
    updatedTables,
    deletedTables,
    getSelectCount: () => selectCount,
  };
}

describe('PgCharacterRepository (3NF Persistence & Hydration)', () => {
  it('findSummariesByUser executes a single summary query without N+1 child hydration', async () => {
    const fake = createFakePgDb();
    const repo = new PgCharacterRepository(fake.db);
    const rowan = createSeededRowanRecord();

    const summaries = await repo.findSummariesByUser(rowan.userId);
    expect(summaries).toHaveLength(1);
    expect(summaries[0]).toMatchObject({
      id: rowan.id,
      name: 'Rowan Halstead',
      speciesId: 'human',
      classId: 'paladin',
    });
    expect(fake.getSelectCount()).toBe(1);
  });

  it('findByIdAndUser hydrates equipment, spells, and creature summary + actions from 3NF tables', async () => {
    const fake = createFakePgDb();
    const repo = new PgCharacterRepository(fake.db);
    const rowan = createSeededRowanRecord();

    const loaded = await repo.findByIdAndUser(rowan.id, rowan.userId);
    expect(loaded).not.toBeNull();
    expect(loaded!.equipment.length).toBeGreaterThan(0);
    expect(loaded!.equipment.find((e) => e.itemId === 'chain-mail')?.equipped).toBe(true);
    expect(loaded!.spells).toEqual({
      knownSpellIds: ['bless', 'divine-smite'],
      preparedSpellIds: ['bless'],
    });
    expect(loaded!.creatures[0]).toMatchObject({
      monsterId: 'riding-horse',
      isFavorite: true,
      summary: 'A trained road mount.',
      actions: [{ name: 'Hooves', description: 'Melee Attack: +5 to hit.' }],
    });
    expect(loaded!.liveState.currency).toEqual({ pp: 1, gp: 23, sp: 0, cp: 0 });
  });

  it('updateLiveStateByIdAndUser writes equipment, spells, and creatures without redundant creature UPDATEs', async () => {
    const fake = createFakePgDb();
    const repo = new PgCharacterRepository(fake.db);
    const rowan = createSeededRowanRecord();

    await repo.updateLiveStateByIdAndUser(rowan.id, rowan.userId, {
      level: 2,
      liveState: {
        ...rowan.liveState,
        currency: { pp: 6, gp: 23, sp: 4, cp: 2 },
        creatureFavorites: { 'riding-horse': true },
      },
      equipment: rowan.equipment,
      spells: rowan.spells,
      creatures: rowan.creatures,
    });

    expect(fake.insertedTables).toContain(characterEquipment);
    expect(fake.insertedTables).toContain(characterSpells);
    expect(fake.insertedTables).toContain(characterCreatures);
    // Should NOT issue redundant UPDATEs on characterCreatures after replacing rows via writeCreaturesTable
    expect(fake.updatedTables).not.toContain(characterCreatures);

    const liveStateInserts = fake.insertedValuesByTable.get(characterLiveState) as Array<{
      pp: number;
      gp: number;
      sp: number;
      cp: number;
    }>;
    expect(liveStateInserts?.[0]).toMatchObject({
      pp: 6,
      gp: 23,
      sp: 4,
      cp: 2,
    });
  });

  it('preserves fractional equipment weightLb without integer rounding when writing to character_equipment', async () => {
    const fake = createFakePgDb();
    const repo = new PgCharacterRepository(fake.db);
    const rowan = createSeededRowanRecord();

    await repo.updateLiveStateByIdAndUser(rowan.id, rowan.userId, {
      liveState: rowan.liveState,
      equipment: [
        {
          itemId: 'dart',
          name: 'Dart',
          quantity: 4,
          equipped: false,
          category: 'weapon',
          weightLb: 0.25,
        },
      ],
    });

    const equipmentInserts = fake.insertedValuesByTable.get(characterEquipment) as Array<
      Array<{ itemIndex: string; weightLb: number }>
    >;
    expect(equipmentInserts?.[0]?.[0]).toMatchObject({
      itemIndex: 'dart',
      weightLb: 0.25,
    });
  });
});
