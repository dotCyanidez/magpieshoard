import crypto from 'node:crypto';
import type {
  AttendanceStatus,
  CampaignMemberRole,
  CreateCampaignNoteRequest,
  CreateCampaignRequest,
  UpdateCampaignNoteRequest,
  UpdateCampaignRequest,
} from '@magpies-hoard/domain';
import { and, desc, eq, inArray } from 'drizzle-orm';
import type { AppDb } from '../db/client.js';
import {
  campaignAttendanceEntries,
  campaignAttendanceSessions,
  campaignMembers,
  campaignNotes,
  campaigns,
} from '../db/schema.js';

export interface StoredCampaignRecord {
  id: string;
  name: string;
  description: string;
  dmUserId: string;
  inviteCode: string;
  sharedHomebrewEnabled: boolean;
  attendanceEnabled: boolean;
  allowPlayersViewSheets: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface StoredCampaignMemberRecord {
  campaignId: string;
  userId: string;
  role: CampaignMemberRole;
  joinedAt: Date;
}

export interface StoredCampaignNoteRecord {
  id: string;
  campaignId: string;
  authorUserId: string;
  title: string;
  content: string;
  isPrivate: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface StoredAttendanceEntryRecord {
  sessionId: string;
  userId: string;
  status: AttendanceStatus;
}

export interface StoredAttendanceSessionRecord {
  id: string;
  campaignId: string;
  sessionDate: string;
  createdByUserId: string;
  createdAt: Date;
  entries: StoredAttendanceEntryRecord[];
}

export interface ICampaignRepository {
  listByUser(
    userId: string,
  ): Promise<
    Array<{ campaign: StoredCampaignRecord; role: CampaignMemberRole; playerCount: number }>
  >;
  findById(campaignId: string): Promise<StoredCampaignRecord | null>;
  findByInviteCode(inviteCode: string): Promise<StoredCampaignRecord | null>;
  create(
    dmUserId: string,
    input: CreateCampaignRequest,
    inviteCode: string,
  ): Promise<StoredCampaignRecord>;
  update(campaignId: string, input: UpdateCampaignRequest): Promise<StoredCampaignRecord | null>;
  updateInviteCode(campaignId: string, inviteCode: string): Promise<StoredCampaignRecord | null>;
  delete(campaignId: string): Promise<boolean>;

  findMember(campaignId: string, userId: string): Promise<StoredCampaignMemberRecord | null>;
  listMembers(campaignId: string): Promise<StoredCampaignMemberRecord[]>;
  addMember(
    campaignId: string,
    userId: string,
    role: CampaignMemberRole,
  ): Promise<StoredCampaignMemberRecord>;
  removeMember(campaignId: string, userId: string): Promise<boolean>;

  listNotes(campaignId: string): Promise<StoredCampaignNoteRecord[]>;
  findNoteById(noteId: string): Promise<StoredCampaignNoteRecord | null>;
  createNote(
    campaignId: string,
    authorUserId: string,
    input: CreateCampaignNoteRequest,
  ): Promise<StoredCampaignNoteRecord>;
  updateNote(
    noteId: string,
    input: UpdateCampaignNoteRequest,
  ): Promise<StoredCampaignNoteRecord | null>;
  deleteNote(noteId: string): Promise<boolean>;

  listAttendanceSessions(campaignId: string): Promise<StoredAttendanceSessionRecord[]>;
  createAttendanceSession(
    campaignId: string,
    createdByUserId: string,
    sessionDate: string,
    entries: Array<{ userId: string; status: AttendanceStatus }>,
  ): Promise<StoredAttendanceSessionRecord>;
}

export class InMemoryCampaignRepository implements ICampaignRepository {
  private readonly campaigns = new Map<string, StoredCampaignRecord>();
  private readonly members = new Map<string, StoredCampaignMemberRecord[]>();
  private readonly notes = new Map<string, StoredCampaignNoteRecord>();
  private readonly attendance = new Map<string, StoredAttendanceSessionRecord[]>();

  public async listByUser(
    userId: string,
  ): Promise<
    Array<{ campaign: StoredCampaignRecord; role: CampaignMemberRole; playerCount: number }>
  > {
    const results: Array<{
      campaign: StoredCampaignRecord;
      role: CampaignMemberRole;
      playerCount: number;
    }> = [];
    for (const campaign of this.campaigns.values()) {
      const mems = this.members.get(campaign.id) ?? [];
      const me = mems.find((m) => m.userId === userId);
      if (me) {
        results.push({
          campaign: { ...campaign },
          role: me.role,
          playerCount: mems.length,
        });
      }
    }
    return results.sort((a, b) => b.campaign.updatedAt.getTime() - a.campaign.updatedAt.getTime());
  }

  public async findById(campaignId: string): Promise<StoredCampaignRecord | null> {
    const found = this.campaigns.get(campaignId);
    return found ? { ...found } : null;
  }

  public async findByInviteCode(inviteCode: string): Promise<StoredCampaignRecord | null> {
    for (const c of this.campaigns.values()) {
      if (c.inviteCode === inviteCode) {
        return { ...c };
      }
    }
    return null;
  }

  public async create(
    dmUserId: string,
    input: CreateCampaignRequest,
    inviteCode: string,
  ): Promise<StoredCampaignRecord> {
    const now = new Date();
    const record: StoredCampaignRecord = {
      id: crypto.randomUUID(),
      name: input.name,
      description: input.description ?? '',
      dmUserId,
      inviteCode,
      sharedHomebrewEnabled: input.sharedHomebrewEnabled,
      attendanceEnabled: input.attendanceEnabled,
      allowPlayersViewSheets: input.allowPlayersViewSheets,
      createdAt: now,
      updatedAt: now,
    };
    this.campaigns.set(record.id, record);
    this.members.set(record.id, [
      { campaignId: record.id, userId: dmUserId, role: 'dm', joinedAt: now },
    ]);
    return { ...record };
  }

  public async update(
    campaignId: string,
    input: UpdateCampaignRequest,
  ): Promise<StoredCampaignRecord | null> {
    const existing = this.campaigns.get(campaignId);
    if (!existing) return null;
    const updated: StoredCampaignRecord = {
      ...existing,
      name: input.name,
      description: input.description ?? '',
      sharedHomebrewEnabled: input.sharedHomebrewEnabled,
      attendanceEnabled: input.attendanceEnabled,
      allowPlayersViewSheets: input.allowPlayersViewSheets,
      updatedAt: new Date(),
    };
    this.campaigns.set(campaignId, updated);
    return { ...updated };
  }

  public async updateInviteCode(
    campaignId: string,
    inviteCode: string,
  ): Promise<StoredCampaignRecord | null> {
    const existing = this.campaigns.get(campaignId);
    if (!existing) return null;
    const updated: StoredCampaignRecord = {
      ...existing,
      inviteCode,
      updatedAt: new Date(),
    };
    this.campaigns.set(campaignId, updated);
    return { ...updated };
  }

  public async delete(campaignId: string): Promise<boolean> {
    const existed = this.campaigns.delete(campaignId);
    this.members.delete(campaignId);
    this.attendance.delete(campaignId);
    for (const [noteId, note] of this.notes.entries()) {
      if (note.campaignId === campaignId) {
        this.notes.delete(noteId);
      }
    }
    return existed;
  }

  public async findMember(
    campaignId: string,
    userId: string,
  ): Promise<StoredCampaignMemberRecord | null> {
    const mems = this.members.get(campaignId) ?? [];
    const found = mems.find((m) => m.userId === userId);
    return found ? { ...found } : null;
  }

  public async listMembers(campaignId: string): Promise<StoredCampaignMemberRecord[]> {
    return (this.members.get(campaignId) ?? []).map((m) => ({ ...m }));
  }

  public async addMember(
    campaignId: string,
    userId: string,
    role: CampaignMemberRole,
  ): Promise<StoredCampaignMemberRecord> {
    const mems = this.members.get(campaignId) ?? [];
    const existing = mems.find((m) => m.userId === userId);
    if (existing) return { ...existing };
    const record: StoredCampaignMemberRecord = {
      campaignId,
      userId,
      role,
      joinedAt: new Date(),
    };
    mems.push(record);
    this.members.set(campaignId, mems);
    return { ...record };
  }

  public async removeMember(campaignId: string, userId: string): Promise<boolean> {
    const mems = this.members.get(campaignId) ?? [];
    const next = mems.filter((m) => m.userId !== userId);
    if (next.length === mems.length) return false;
    this.members.set(campaignId, next);
    return true;
  }

  public async listNotes(campaignId: string): Promise<StoredCampaignNoteRecord[]> {
    const matched: StoredCampaignNoteRecord[] = [];
    for (const note of this.notes.values()) {
      if (note.campaignId === campaignId) {
        matched.push({ ...note });
      }
    }
    return matched.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  public async findNoteById(noteId: string): Promise<StoredCampaignNoteRecord | null> {
    const found = this.notes.get(noteId);
    return found ? { ...found } : null;
  }

  public async createNote(
    campaignId: string,
    authorUserId: string,
    input: CreateCampaignNoteRequest,
  ): Promise<StoredCampaignNoteRecord> {
    const now = new Date();
    const record: StoredCampaignNoteRecord = {
      id: crypto.randomUUID(),
      campaignId,
      authorUserId,
      title: input.title,
      content: input.content,
      isPrivate: input.isPrivate,
      createdAt: now,
      updatedAt: now,
    };
    this.notes.set(record.id, record);
    return { ...record };
  }

  public async updateNote(
    noteId: string,
    input: UpdateCampaignNoteRequest,
  ): Promise<StoredCampaignNoteRecord | null> {
    const existing = this.notes.get(noteId);
    if (!existing) return null;
    const updated: StoredCampaignNoteRecord = {
      ...existing,
      title: input.title,
      content: input.content,
      isPrivate: input.isPrivate,
      updatedAt: new Date(),
    };
    this.notes.set(noteId, updated);
    return { ...updated };
  }

  public async deleteNote(noteId: string): Promise<boolean> {
    return this.notes.delete(noteId);
  }

  public async listAttendanceSessions(
    campaignId: string,
  ): Promise<StoredAttendanceSessionRecord[]> {
    return (this.attendance.get(campaignId) ?? [])
      .map((s) => ({ ...s, entries: s.entries.map((e) => ({ ...e })) }))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  public async createAttendanceSession(
    campaignId: string,
    createdByUserId: string,
    sessionDate: string,
    entries: Array<{ userId: string; status: AttendanceStatus }>,
  ): Promise<StoredAttendanceSessionRecord> {
    const sessionId = crypto.randomUUID();
    const record: StoredAttendanceSessionRecord = {
      id: sessionId,
      campaignId,
      sessionDate,
      createdByUserId,
      createdAt: new Date(),
      entries: entries.map((e) => ({ sessionId, userId: e.userId, status: e.status })),
    };
    const list = this.attendance.get(campaignId) ?? [];
    list.unshift(record);
    this.attendance.set(campaignId, list);
    return { ...record, entries: record.entries.map((e) => ({ ...e })) };
  }
}

export class PgCampaignRepository implements ICampaignRepository {
  private readonly db: AppDb;

  public constructor(db: AppDb) {
    this.db = db;
  }

  public async listByUser(
    userId: string,
  ): Promise<
    Array<{ campaign: StoredCampaignRecord; role: CampaignMemberRole; playerCount: number }>
  > {
    const memberships = await this.db
      .select()
      .from(campaignMembers)
      .where(eq(campaignMembers.userId, userId));

    if (memberships.length === 0) return [];

    const campaignIds = memberships.map((m) => m.campaignId);
    const campaignRows = await this.db
      .select()
      .from(campaigns)
      .where(inArray(campaigns.id, campaignIds))
      .orderBy(desc(campaigns.updatedAt));

    const allMembers = await this.db
      .select()
      .from(campaignMembers)
      .where(inArray(campaignMembers.campaignId, campaignIds));

    const countByCampaign = new Map<string, number>();
    for (const m of allMembers) {
      countByCampaign.set(m.campaignId, (countByCampaign.get(m.campaignId) ?? 0) + 1);
    }

    const roleByCampaign = new Map<string, CampaignMemberRole>(
      memberships.map((m) => [m.campaignId, m.role === 'dm' ? 'dm' : 'player']),
    );

    return campaignRows.map((c) => ({
      campaign: c,
      role: roleByCampaign.get(c.id) ?? 'player',
      playerCount: countByCampaign.get(c.id) ?? 1,
    }));
  }

  public async findById(campaignId: string): Promise<StoredCampaignRecord | null> {
    const rows = await this.db
      .select()
      .from(campaigns)
      .where(eq(campaigns.id, campaignId))
      .limit(1);
    return rows[0] ?? null;
  }

  public async findByInviteCode(inviteCode: string): Promise<StoredCampaignRecord | null> {
    const rows = await this.db
      .select()
      .from(campaigns)
      .where(eq(campaigns.inviteCode, inviteCode))
      .limit(1);
    return rows[0] ?? null;
  }

  public async create(
    dmUserId: string,
    input: CreateCampaignRequest,
    inviteCode: string,
  ): Promise<StoredCampaignRecord> {
    return this.db.transaction(async (tx) => {
      const inserted = await tx
        .insert(campaigns)
        .values({
          name: input.name,
          description: input.description ?? '',
          dmUserId,
          inviteCode,
          sharedHomebrewEnabled: input.sharedHomebrewEnabled,
          attendanceEnabled: input.attendanceEnabled,
          allowPlayersViewSheets: input.allowPlayersViewSheets,
        })
        .returning();

      const row = inserted[0];
      if (!row) {
        throw new Error('Failed to insert campaign record');
      }

      await tx.insert(campaignMembers).values({
        campaignId: row.id,
        userId: dmUserId,
        role: 'dm',
      });

      return row;
    });
  }

  public async update(
    campaignId: string,
    input: UpdateCampaignRequest,
  ): Promise<StoredCampaignRecord | null> {
    const updated = await this.db
      .update(campaigns)
      .set({
        name: input.name,
        description: input.description ?? '',
        sharedHomebrewEnabled: input.sharedHomebrewEnabled,
        attendanceEnabled: input.attendanceEnabled,
        allowPlayersViewSheets: input.allowPlayersViewSheets,
        updatedAt: new Date(),
      })
      .where(eq(campaigns.id, campaignId))
      .returning();
    return updated[0] ?? null;
  }

  public async updateInviteCode(
    campaignId: string,
    inviteCode: string,
  ): Promise<StoredCampaignRecord | null> {
    const updated = await this.db
      .update(campaigns)
      .set({ inviteCode, updatedAt: new Date() })
      .where(eq(campaigns.id, campaignId))
      .returning();
    return updated[0] ?? null;
  }

  public async delete(campaignId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(campaigns)
      .where(eq(campaigns.id, campaignId))
      .returning({ id: campaigns.id });
    return deleted.length > 0;
  }

  public async findMember(
    campaignId: string,
    userId: string,
  ): Promise<StoredCampaignMemberRecord | null> {
    const rows = await this.db
      .select()
      .from(campaignMembers)
      .where(and(eq(campaignMembers.campaignId, campaignId), eq(campaignMembers.userId, userId)))
      .limit(1);
    const row = rows[0];
    if (!row) return null;
    return { ...row, role: row.role === 'dm' ? 'dm' : 'player' };
  }

  public async listMembers(campaignId: string): Promise<StoredCampaignMemberRecord[]> {
    const rows = await this.db
      .select()
      .from(campaignMembers)
      .where(eq(campaignMembers.campaignId, campaignId));
    return rows.map((r) => ({ ...r, role: r.role === 'dm' ? 'dm' : 'player' }));
  }

  public async addMember(
    campaignId: string,
    userId: string,
    role: CampaignMemberRole,
  ): Promise<StoredCampaignMemberRecord> {
    await this.db
      .insert(campaignMembers)
      .values({ campaignId, userId, role })
      .onConflictDoNothing();
    const found = await this.findMember(campaignId, userId);
    if (!found) {
      throw new Error('Failed to add campaign member');
    }
    return found;
  }

  public async removeMember(campaignId: string, userId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(campaignMembers)
      .where(and(eq(campaignMembers.campaignId, campaignId), eq(campaignMembers.userId, userId)))
      .returning({ userId: campaignMembers.userId });
    return deleted.length > 0;
  }

  public async listNotes(campaignId: string): Promise<StoredCampaignNoteRecord[]> {
    return this.db
      .select()
      .from(campaignNotes)
      .where(eq(campaignNotes.campaignId, campaignId))
      .orderBy(desc(campaignNotes.createdAt));
  }

  public async findNoteById(noteId: string): Promise<StoredCampaignNoteRecord | null> {
    const rows = await this.db
      .select()
      .from(campaignNotes)
      .where(eq(campaignNotes.id, noteId))
      .limit(1);
    return rows[0] ?? null;
  }

  public async createNote(
    campaignId: string,
    authorUserId: string,
    input: CreateCampaignNoteRequest,
  ): Promise<StoredCampaignNoteRecord> {
    const inserted = await this.db
      .insert(campaignNotes)
      .values({
        campaignId,
        authorUserId,
        title: input.title,
        content: input.content,
        isPrivate: input.isPrivate,
      })
      .returning();
    const row = inserted[0];
    if (!row) {
      throw new Error('Failed to insert campaign note');
    }
    return row;
  }

  public async updateNote(
    noteId: string,
    input: UpdateCampaignNoteRequest,
  ): Promise<StoredCampaignNoteRecord | null> {
    const updated = await this.db
      .update(campaignNotes)
      .set({
        title: input.title,
        content: input.content,
        isPrivate: input.isPrivate,
        updatedAt: new Date(),
      })
      .where(eq(campaignNotes.id, noteId))
      .returning();
    return updated[0] ?? null;
  }

  public async deleteNote(noteId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(campaignNotes)
      .where(eq(campaignNotes.id, noteId))
      .returning({ id: campaignNotes.id });
    return deleted.length > 0;
  }

  public async listAttendanceSessions(
    campaignId: string,
  ): Promise<StoredAttendanceSessionRecord[]> {
    const sessions = await this.db
      .select()
      .from(campaignAttendanceSessions)
      .where(eq(campaignAttendanceSessions.campaignId, campaignId))
      .orderBy(desc(campaignAttendanceSessions.createdAt));

    if (sessions.length === 0) return [];

    const sessionIds = sessions.map((s) => s.id);
    const entries = await this.db
      .select()
      .from(campaignAttendanceEntries)
      .where(inArray(campaignAttendanceEntries.sessionId, sessionIds));

    const entriesBySession = new Map<string, StoredAttendanceEntryRecord[]>();
    for (const entry of entries) {
      const list = entriesBySession.get(entry.sessionId) ?? [];
      list.push({
        sessionId: entry.sessionId,
        userId: entry.userId,
        status: entry.status as AttendanceStatus,
      });
      entriesBySession.set(entry.sessionId, list);
    }

    return sessions.map((s) => ({
      ...s,
      entries: entriesBySession.get(s.id) ?? [],
    }));
  }

  public async createAttendanceSession(
    campaignId: string,
    createdByUserId: string,
    sessionDate: string,
    entries: Array<{ userId: string; status: AttendanceStatus }>,
  ): Promise<StoredAttendanceSessionRecord> {
    return this.db.transaction(async (tx) => {
      const inserted = await tx
        .insert(campaignAttendanceSessions)
        .values({
          campaignId,
          sessionDate,
          createdByUserId,
        })
        .returning();
      const session = inserted[0];
      if (!session) {
        throw new Error('Failed to create attendance session');
      }

      if (entries.length > 0) {
        await tx.insert(campaignAttendanceEntries).values(
          entries.map((e) => ({
            sessionId: session.id,
            userId: e.userId,
            status: e.status,
          })),
        );
      }

      return {
        ...session,
        entries: entries.map((e) => ({
          sessionId: session.id,
          userId: e.userId,
          status: e.status,
        })),
      };
    });
  }
}
