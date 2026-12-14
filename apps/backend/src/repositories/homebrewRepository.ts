import crypto from 'node:crypto';
import type { CreateHomebrewRequest, HomebrewEntryDto, HomebrewType } from '@magpies-hoard/domain';
import { and, eq } from 'drizzle-orm';
import type { AppDb } from '../db/client.js';
import { backgrounds, classes, equipment, feats, species, subclasses } from '../db/schema.js';

export interface IHomebrewRepository {
  listByOwner(ownerUserId: string, type?: HomebrewType): Promise<HomebrewEntryDto[]>;
  findByIdForOwner(id: string, ownerUserId: string): Promise<HomebrewEntryDto | null>;
  create(ownerUserId: string, input: CreateHomebrewRequest): Promise<HomebrewEntryDto>;
  update(
    id: string,
    ownerUserId: string,
    input: CreateHomebrewRequest,
  ): Promise<HomebrewEntryDto | null>;
  delete(id: string, ownerUserId: string): Promise<boolean>;
}

export class InMemoryHomebrewRepository implements IHomebrewRepository {
  private readonly entries = new Map<string, HomebrewEntryDto>();

  public async listByOwner(ownerUserId: string, type?: HomebrewType): Promise<HomebrewEntryDto[]> {
    const results: HomebrewEntryDto[] = [];
    for (const entry of this.entries.values()) {
      if (entry.ownerUserId !== ownerUserId) {
        continue;
      }
      if (type && entry.type !== type) {
        continue;
      }
      results.push({ ...entry, payload: { ...entry.payload } });
    }
    return results;
  }

  public async findByIdForOwner(
    id: string,
    ownerUserId: string,
  ): Promise<HomebrewEntryDto | null> {
    const entry = this.entries.get(id);
    if (!entry || entry.ownerUserId !== ownerUserId) {
      return null;
    }
    return { ...entry, payload: { ...entry.payload } };
  }

  public async create(
    ownerUserId: string,
    input: CreateHomebrewRequest,
  ): Promise<HomebrewEntryDto> {
    const now = new Date().toISOString();
    const id = `hb-${input.type}-${crypto.randomUUID()}`;
    const record: HomebrewEntryDto = {
      id,
      ownerUserId,
      source: 'homebrew',
      type: input.type,
      name: input.name,
      ...(input.shortDescription !== undefined
        ? { shortDescription: input.shortDescription }
        : {}),
      description: input.description,
      ...(input.templateSourceId !== undefined
        ? { templateSourceId: input.templateSourceId }
        : {}),
      payload: { ...input.payload },
      createdAt: now,
      updatedAt: now,
    };

    this.entries.set(id, record);
    return { ...record, payload: { ...record.payload } };
  }

  public async update(
    id: string,
    ownerUserId: string,
    input: CreateHomebrewRequest,
  ): Promise<HomebrewEntryDto | null> {
    const existing = this.entries.get(id);
    if (!existing || existing.ownerUserId !== ownerUserId) {
      return null;
    }

    const updated: HomebrewEntryDto = {
      id: existing.id,
      ownerUserId: existing.ownerUserId,
      source: 'homebrew',
      type: input.type,
      name: input.name,
      ...(input.shortDescription !== undefined
        ? { shortDescription: input.shortDescription }
        : {}),
      description: input.description,
      ...(input.templateSourceId !== undefined
        ? { templateSourceId: input.templateSourceId }
        : {}),
      payload: { ...input.payload },
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };

    this.entries.set(id, updated);
    return { ...updated, payload: { ...updated.payload } };
  }

  public async delete(id: string, ownerUserId: string): Promise<boolean> {
    const existing = this.entries.get(id);
    if (!existing || existing.ownerUserId !== ownerUserId) {
      return false;
    }
    return this.entries.delete(id);
  }
}

/**
 * PostgreSQL 16 (Drizzle ORM) implementation backed by the strict-3NF SRD tables
 * where source = 'homebrew' and owner_user_id = ownerUserId.
 */
export class PgHomebrewRepository implements IHomebrewRepository {
  private readonly db: AppDb;

  public constructor(db: AppDb) {
    this.db = db;
  }

  public async listByOwner(ownerUserId: string, type?: HomebrewType): Promise<HomebrewEntryDto[]> {
    const types: HomebrewType[] = type
      ? [type]
      : ['species', 'class', 'subclass', 'background', 'item', 'feat'];

    const batches = await Promise.all(types.map((t) => this.listByType(ownerUserId, t)));
    return batches.flat();
  }

  public async findByIdForOwner(
    id: string,
    ownerUserId: string,
  ): Promise<HomebrewEntryDto | null> {
    const all = await this.listByOwner(ownerUserId);
    return all.find((entry) => entry.id === id) ?? null;
  }

  public async create(
    ownerUserId: string,
    input: CreateHomebrewRequest,
  ): Promise<HomebrewEntryDto> {
    const index = `hb-${input.type}-${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();

    switch (input.type) {
      case 'species':
        await this.db.insert(species).values({
          index,
          name: input.name,
          size: typeof input.payload.size === 'string' ? input.payload.size : 'Medium',
          speed: typeof input.payload.speedFt === 'number' ? input.payload.speedFt : 30,
          lore: input.description,
          source: 'homebrew',
          ownerUserId,
        });
        break;
      case 'class':
        await this.db.insert(classes).values({
          index,
          name: input.name,
          hitDie: typeof input.payload.hitDie === 'number' ? input.payload.hitDie : 8,
          lore: input.description,
          source: 'homebrew',
          ownerUserId,
        });
        break;
      case 'subclass':
        await this.db.insert(subclasses).values({
          index,
          classIndex:
            typeof input.payload.parentClassId === 'string'
              ? input.payload.parentClassId
              : 'fighter',
          name: input.name,
          unlockLevel:
            typeof input.payload.unlockLevel === 'number' ? input.payload.unlockLevel : 3,
          description: input.description,
          source: 'homebrew',
          ownerUserId,
        });
        break;
      case 'background':
        await this.db.insert(backgrounds).values({
          index,
          name: input.name,
          originLore: input.description,
          source: 'homebrew',
          ownerUserId,
        });
        break;
      case 'item':
        await this.db.insert(equipment).values({
          index,
          name: input.name,
          weight: typeof input.payload.weightLb === 'number' ? input.payload.weightLb : 0,
          description: input.description,
          source: 'homebrew',
          ownerUserId,
        });
        break;
      case 'feat':
        await this.db.insert(feats).values({
          index,
          name: input.name,
          category:
            typeof input.payload.category === 'string' ? input.payload.category : 'general',
          repeatable: Boolean(input.payload.repeatable),
          description: input.description,
          source: 'homebrew',
          ownerUserId,
        });
        break;
    }

    return {
      id: index,
      ownerUserId,
      source: 'homebrew',
      type: input.type,
      name: input.name,
      ...(input.shortDescription !== undefined
        ? { shortDescription: input.shortDescription }
        : {}),
      description: input.description,
      ...(input.templateSourceId !== undefined
        ? { templateSourceId: input.templateSourceId }
        : {}),
      payload: { ...input.payload },
      createdAt: now,
      updatedAt: now,
    };
  }

  public async update(
    id: string,
    ownerUserId: string,
    input: CreateHomebrewRequest,
  ): Promise<HomebrewEntryDto | null> {
    const existing = await this.findByIdForOwner(id, ownerUserId);
    if (!existing) {
      return null;
    }

    const now = new Date().toISOString();

    switch (input.type) {
      case 'species':
        await this.db
          .update(species)
          .set({
            name: input.name,
            size: typeof input.payload.size === 'string' ? input.payload.size : 'Medium',
            speed: typeof input.payload.speedFt === 'number' ? input.payload.speedFt : 30,
            lore: input.description,
          })
          .where(and(eq(species.index, id), eq(species.ownerUserId, ownerUserId)));
        break;
      case 'class':
        await this.db
          .update(classes)
          .set({
            name: input.name,
            hitDie: typeof input.payload.hitDie === 'number' ? input.payload.hitDie : 8,
            lore: input.description,
          })
          .where(and(eq(classes.index, id), eq(classes.ownerUserId, ownerUserId)));
        break;
      case 'subclass':
        await this.db
          .update(subclasses)
          .set({
            name: input.name,
            unlockLevel:
              typeof input.payload.unlockLevel === 'number' ? input.payload.unlockLevel : 3,
            description: input.description,
          })
          .where(and(eq(subclasses.index, id), eq(subclasses.ownerUserId, ownerUserId)));
        break;
      case 'background':
        await this.db
          .update(backgrounds)
          .set({ name: input.name, originLore: input.description })
          .where(and(eq(backgrounds.index, id), eq(backgrounds.ownerUserId, ownerUserId)));
        break;
      case 'item':
        await this.db
          .update(equipment)
          .set({
            name: input.name,
            weight: typeof input.payload.weightLb === 'number' ? input.payload.weightLb : 0,
            description: input.description,
          })
          .where(and(eq(equipment.index, id), eq(equipment.ownerUserId, ownerUserId)));
        break;
      case 'feat':
        await this.db
          .update(feats)
          .set({
            name: input.name,
            category:
              typeof input.payload.category === 'string' ? input.payload.category : 'general',
            repeatable: Boolean(input.payload.repeatable),
            description: input.description,
          })
          .where(and(eq(feats.index, id), eq(feats.ownerUserId, ownerUserId)));
        break;
    }

    return {
      ...existing,
      type: input.type,
      name: input.name,
      ...(input.shortDescription !== undefined
        ? { shortDescription: input.shortDescription }
        : {}),
      description: input.description,
      ...(input.templateSourceId !== undefined
        ? { templateSourceId: input.templateSourceId }
        : {}),
      payload: { ...input.payload },
      updatedAt: now,
    };
  }

  public async delete(id: string, ownerUserId: string): Promise<boolean> {
    const existing = await this.findByIdForOwner(id, ownerUserId);
    if (!existing) {
      return false;
    }

    switch (existing.type) {
      case 'species':
        await this.db
          .delete(species)
          .where(and(eq(species.index, id), eq(species.ownerUserId, ownerUserId)));
        break;
      case 'class':
        await this.db
          .delete(classes)
          .where(and(eq(classes.index, id), eq(classes.ownerUserId, ownerUserId)));
        break;
      case 'subclass':
        await this.db
          .delete(subclasses)
          .where(and(eq(subclasses.index, id), eq(subclasses.ownerUserId, ownerUserId)));
        break;
      case 'background':
        await this.db
          .delete(backgrounds)
          .where(and(eq(backgrounds.index, id), eq(backgrounds.ownerUserId, ownerUserId)));
        break;
      case 'item':
        await this.db
          .delete(equipment)
          .where(and(eq(equipment.index, id), eq(equipment.ownerUserId, ownerUserId)));
        break;
      case 'feat':
        await this.db
          .delete(feats)
          .where(and(eq(feats.index, id), eq(feats.ownerUserId, ownerUserId)));
        break;
    }

    return true;
  }

  private async listByType(ownerUserId: string, type: HomebrewType): Promise<HomebrewEntryDto[]> {
    const now = new Date().toISOString();

    switch (type) {
      case 'species': {
        const rows = await this.db
          .select()
          .from(species)
          .where(and(eq(species.source, 'homebrew'), eq(species.ownerUserId, ownerUserId)));
        return rows.map((row) => ({
          id: row.index,
          ownerUserId,
          source: 'homebrew',
          type: 'species',
          name: row.name,
          description: row.lore,
          payload: { size: row.size, speedFt: row.speed },
          createdAt: now,
          updatedAt: now,
        }));
      }
      case 'class': {
        const rows = await this.db
          .select()
          .from(classes)
          .where(and(eq(classes.source, 'homebrew'), eq(classes.ownerUserId, ownerUserId)));
        return rows.map((row) => ({
          id: row.index,
          ownerUserId,
          source: 'homebrew',
          type: 'class',
          name: row.name,
          description: row.lore,
          payload: { hitDie: row.hitDie, spellSlotRecovery: row.spellSlotRecovery },
          createdAt: now,
          updatedAt: now,
        }));
      }
      case 'subclass': {
        const rows = await this.db
          .select()
          .from(subclasses)
          .where(and(eq(subclasses.source, 'homebrew'), eq(subclasses.ownerUserId, ownerUserId)));
        return rows.map((row) => ({
          id: row.index,
          ownerUserId,
          source: 'homebrew',
          type: 'subclass',
          name: row.name,
          description: row.description,
          payload: { parentClassId: row.classIndex, unlockLevel: row.unlockLevel },
          createdAt: now,
          updatedAt: now,
        }));
      }
      case 'background': {
        const rows = await this.db
          .select()
          .from(backgrounds)
          .where(and(eq(backgrounds.source, 'homebrew'), eq(backgrounds.ownerUserId, ownerUserId)));
        return rows.map((row) => ({
          id: row.index,
          ownerUserId,
          source: 'homebrew',
          type: 'background',
          name: row.name,
          description: row.originLore,
          payload: {},
          createdAt: now,
          updatedAt: now,
        }));
      }
      case 'item': {
        const rows = await this.db
          .select()
          .from(equipment)
          .where(and(eq(equipment.source, 'homebrew'), eq(equipment.ownerUserId, ownerUserId)));
        return rows.map((row) => ({
          id: row.index,
          ownerUserId,
          source: 'homebrew',
          type: 'item',
          name: row.name,
          description: row.description,
          payload: { weightLb: row.weight, armorType: row.armorType, baseAc: row.baseAc },
          createdAt: now,
          updatedAt: now,
        }));
      }
      case 'feat': {
        const rows = await this.db
          .select()
          .from(feats)
          .where(and(eq(feats.source, 'homebrew'), eq(feats.ownerUserId, ownerUserId)));
        return rows.map((row) => ({
          id: row.index,
          ownerUserId,
          source: 'homebrew',
          type: 'feat',
          name: row.name,
          description: row.description,
          payload: { category: row.category, repeatable: row.repeatable },
          createdAt: now,
          updatedAt: now,
        }));
      }
    }
  }
}
