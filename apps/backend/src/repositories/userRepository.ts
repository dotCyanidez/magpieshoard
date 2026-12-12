import crypto from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import type { AppDb } from '../db/client.js';
import { oauthAccounts, users } from '../db/schema.js';

export interface UserRecord {
  id: string;
  email: string;
  displayName: string | null;
  passwordHash: string | null;
  createdAt: Date;
}

export interface CreateUserInput {
  email: string;
  displayName: string | null;
  passwordHash: string | null;
}

export interface IUserRepository {
  findById(id: string): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  findByOAuthAccount(provider: string, providerAccountId: string): Promise<UserRecord | null>;
  create(input: CreateUserInput): Promise<UserRecord>;
  linkOAuthAccount(userId: string, provider: string, providerAccountId: string): Promise<void>;
  getLinkedProviders(userId: string): Promise<string[]>;
}

export class InMemoryUserRepository implements IUserRepository {
  private readonly usersById = new Map<string, UserRecord>();
  private readonly oauthLinks: Array<{
    userId: string;
    provider: string;
    providerAccountId: string;
  }> = [];

  public constructor(initialUsers: readonly UserRecord[] = []) {
    for (const user of initialUsers) {
      this.usersById.set(user.id, { ...user, email: user.email.toLowerCase() });
    }
  }

  public async findById(id: string): Promise<UserRecord | null> {
    return this.usersById.get(id) ?? null;
  }

  public async findByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.toLowerCase();
    for (const user of this.usersById.values()) {
      if (user.email.toLowerCase() === normalized) {
        return user;
      }
    }
    return null;
  }

  public async findByOAuthAccount(
    provider: string,
    providerAccountId: string,
  ): Promise<UserRecord | null> {
    const link = this.oauthLinks.find(
      (item) => item.provider === provider && item.providerAccountId === providerAccountId,
    );
    if (!link) return null;
    return this.findById(link.userId);
  }

  public async create(input: CreateUserInput): Promise<UserRecord> {
    const record: UserRecord = {
      id: crypto.randomUUID(),
      email: input.email.toLowerCase(),
      displayName: input.displayName,
      passwordHash: input.passwordHash,
      createdAt: new Date(),
    };
    this.usersById.set(record.id, record);
    return record;
  }

  public async linkOAuthAccount(
    userId: string,
    provider: string,
    providerAccountId: string,
  ): Promise<void> {
    const exists = this.oauthLinks.some(
      (item) => item.provider === provider && item.providerAccountId === providerAccountId,
    );
    if (!exists) {
      this.oauthLinks.push({ userId, provider, providerAccountId });
    }
  }

  public async getLinkedProviders(userId: string): Promise<string[]> {
    return Array.from(
      new Set(this.oauthLinks.filter((item) => item.userId === userId).map((i) => i.provider)),
    );
  }
}

export class PgUserRepository implements IUserRepository {
  private readonly db: AppDb;

  public constructor(db: AppDb) {
    this.db = db;
  }

  public async findById(id: string): Promise<UserRecord | null> {
    const rows = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return rows[0] ?? null;
  }

  public async findByEmail(email: string): Promise<UserRecord | null> {
    const rows = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);
    return rows[0] ?? null;
  }

  public async findByOAuthAccount(
    provider: string,
    providerAccountId: string,
  ): Promise<UserRecord | null> {
    const rows = await this.db
      .select({ user: users })
      .from(oauthAccounts)
      .innerJoin(users, eq(oauthAccounts.userId, users.id))
      .where(
        and(
          eq(oauthAccounts.provider, provider),
          eq(oauthAccounts.providerAccountId, providerAccountId),
        ),
      )
      .limit(1);
    return rows[0]?.user ?? null;
  }

  public async create(input: CreateUserInput): Promise<UserRecord> {
    const rows = await this.db
      .insert(users)
      .values({
        email: input.email.toLowerCase(),
        displayName: input.displayName,
        passwordHash: input.passwordHash,
      })
      .returning();

    const created = rows[0];
    if (!created) {
      throw new Error('Failed to create user record');
    }
    return created;
  }

  public async linkOAuthAccount(
    userId: string,
    provider: string,
    providerAccountId: string,
  ): Promise<void> {
    await this.db
      .insert(oauthAccounts)
      .values({ userId, provider, providerAccountId })
      .onConflictDoNothing();
  }

  public async getLinkedProviders(userId: string): Promise<string[]> {
    const rows = await this.db
      .select({ provider: oauthAccounts.provider })
      .from(oauthAccounts)
      .where(eq(oauthAccounts.userId, userId));
    return Array.from(new Set(rows.map((r) => r.provider)));
  }
}
