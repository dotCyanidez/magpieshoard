import crypto from 'node:crypto';
import type { CreateHomebrewRequest, HomebrewEntryDto, HomebrewType } from '@magpies-hoard/domain';
import { and, eq } from 'drizzle-orm';
import type { AppDb } from '../db/client.js';
import { homebrewEntries } from '../db/schema.js';
import { HttpError } from '../middleware/errorHandler.js';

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

  public async findByIdForOwner(id: string, ownerUserId: string): Promise<HomebrewEntryDto | null> {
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
      ...(input.shortDescription !== undefined ? { shortDescription: input.shortDescription } : {}),
      description: input.description,
      ...(input.templateSourceId !== undefined ? { templateSourceId: input.templateSourceId } : {}),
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
    if (existing.type !== input.type) {
      throw new HttpError(
        400,
        `Cannot change homebrew entry type from '${existing.type}' to '${input.type}'`,
      );
    }

    const updated: HomebrewEntryDto = {
      id: existing.id,
      ownerUserId: existing.ownerUserId,
      source: 'homebrew',
      type: existing.type,
      name: input.name,
      ...(input.shortDescription !== undefined ? { shortDescription: input.shortDescription } : {}),
      description: input.description,
      ...(input.templateSourceId !== undefined ? { templateSourceId: input.templateSourceId } : {}),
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

type HomebrewEntryRow = typeof homebrewEntries.$inferSelect;

function toHomebrewEntryDto(row: HomebrewEntryRow): HomebrewEntryDto {
  return {
    id: row.id,
    ownerUserId: row.ownerUserId,
    source: 'homebrew',
    type: row.type as HomebrewType,
    name: row.name,
    ...(row.shortDescription !== null ? { shortDescription: row.shortDescription } : {}),
    description: row.description,
    ...(row.templateSourceId !== null ? { templateSourceId: row.templateSourceId } : {}),
    payload: row.payload ? { ...row.payload } : {},
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * PostgreSQL 16 (Drizzle ORM) implementation backed by `homebrew_entries`
 * for lossless persistence of all 6 Homebrew Forge creation types.
 */
export class PgHomebrewRepository implements IHomebrewRepository {
  private readonly db: AppDb;

  public constructor(db: AppDb) {
    this.db = db;
  }

  public async listByOwner(ownerUserId: string, type?: HomebrewType): Promise<HomebrewEntryDto[]> {
    const condition = type
      ? and(eq(homebrewEntries.ownerUserId, ownerUserId), eq(homebrewEntries.type, type))
      : eq(homebrewEntries.ownerUserId, ownerUserId);

    const rows = await this.db.select().from(homebrewEntries).where(condition);
    return rows.map(toHomebrewEntryDto);
  }

  public async findByIdForOwner(id: string, ownerUserId: string): Promise<HomebrewEntryDto | null> {
    const rows = await this.db
      .select()
      .from(homebrewEntries)
      .where(and(eq(homebrewEntries.id, id), eq(homebrewEntries.ownerUserId, ownerUserId)))
      .limit(1);

    const row = rows[0];
    return row ? toHomebrewEntryDto(row) : null;
  }

  public async create(
    ownerUserId: string,
    input: CreateHomebrewRequest,
  ): Promise<HomebrewEntryDto> {
    const id = `hb-${input.type}-${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date();

    const rows = await this.db
      .insert(homebrewEntries)
      .values({
        id,
        ownerUserId,
        type: input.type,
        name: input.name,
        shortDescription: input.shortDescription ?? null,
        description: input.description,
        templateSourceId: input.templateSourceId ?? null,
        payload: { ...input.payload },
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    const created = rows[0];
    if (!created) {
      throw new Error('Failed to create homebrew entry');
    }
    return toHomebrewEntryDto(created);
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
    if (existing.type !== input.type) {
      throw new HttpError(
        400,
        `Cannot change homebrew entry type from '${existing.type}' to '${input.type}'`,
      );
    }

    const rows = await this.db
      .update(homebrewEntries)
      .set({
        name: input.name,
        shortDescription: input.shortDescription ?? null,
        description: input.description,
        templateSourceId: input.templateSourceId ?? null,
        payload: { ...input.payload },
        updatedAt: new Date(),
      })
      .where(and(eq(homebrewEntries.id, id), eq(homebrewEntries.ownerUserId, ownerUserId)))
      .returning();

    const updated = rows[0];
    return updated ? toHomebrewEntryDto(updated) : null;
  }

  public async delete(id: string, ownerUserId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(homebrewEntries)
      .where(and(eq(homebrewEntries.id, id), eq(homebrewEntries.ownerUserId, ownerUserId)))
      .returning({ id: homebrewEntries.id });

    return deleted.length > 0;
  }
}
