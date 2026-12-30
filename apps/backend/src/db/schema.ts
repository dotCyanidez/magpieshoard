import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

// ============================================================================
// ZONE 6 — Core Rules & API Lookup Tables (Strict 3NF)
// ============================================================================

export const abilityScores = pgTable('ability_scores', {
  index: varchar('index', { length: 16 }).primaryKey(), // STR, DEX, CON, INT, WIS, CHA
  name: varchar('name', { length: 32 }).notNull(),
  shortName: varchar('short_name', { length: 8 }).notNull(),
  description: text('description').notNull(),
});

export const alignments = pgTable('alignments', {
  index: varchar('index', { length: 32 }).primaryKey(),
  name: varchar('name', { length: 64 }).notNull(),
  abbreviation: varchar('abbreviation', { length: 8 }).notNull(),
});

export const languages = pgTable('languages', {
  index: varchar('index', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 64 }).notNull(),
  type: varchar('type', { length: 32 }).notNull(), // Standard | Rare
});

export const skills = pgTable('skills', {
  index: varchar('index', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 64 }).notNull(),
  abilityScoreIndex: varchar('ability_score_index', { length: 16 })
    .notNull()
    .references(() => abilityScores.index),
});

export const proficiencies = pgTable('proficiencies', {
  index: varchar('index', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 80 }).notNull(),
  category: varchar('category', { length: 32 }).notNull(), // skill | armor | weapon | tool | saving-throw
});

// ============================================================================
// ZONE 1 (Auth) — Users & OAuth Accounts
// ============================================================================

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  displayName: varchar('display_name', { length: 80 }),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }), // NULL for OAuth-only accounts
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const oauthAccounts = pgTable(
  'oauth_accounts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: varchar('provider', { length: 32 }).notNull(), // google | extensible
    providerAccountId: varchar('provider_account_id', { length: 255 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('oauth_accounts_provider_account_uq').on(table.provider, table.providerAccountId),
  ],
);

// ============================================================================
// ZONE 2 — Character Options: Species, Classes, Backgrounds, Feats & Features
// All core rules entities include source ('srd-2024' | 'homebrew') & owner_user_id
// ============================================================================

export const species = pgTable('species', {
  index: varchar('index', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 80 }).notNull(),
  size: varchar('size', { length: 32 }).notNull(),
  speed: smallint('speed').notNull(),
  lore: text('lore').notNull(),
  artworkKey: varchar('artwork_key', { length: 64 }),
  source: varchar('source', { length: 20 }).default('srd-2024').notNull(),
  ownerUserId: uuid('owner_user_id').references(() => users.id, { onDelete: 'cascade' }),
});

export const subspecies = pgTable('subspecies', {
  index: varchar('index', { length: 64 }).primaryKey(),
  speciesIndex: varchar('species_index', { length: 64 })
    .notNull()
    .references(() => species.index, { onDelete: 'cascade' }),
  name: varchar('name', { length: 80 }).notNull(),
  description: text('description').notNull(),
});

export const classes = pgTable('classes', {
  index: varchar('index', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 80 }).notNull(),
  hitDie: smallint('hit_die').notNull(),
  spellSlotRecovery: varchar('spell_slot_recovery', { length: 20 }).default('long_rest').notNull(),
  unarmoredDefenseAbility: varchar('unarmored_defense_ability', { length: 16 }).references(
    () => abilityScores.index,
  ),
  lore: text('lore').notNull(),
  artworkKey: varchar('artwork_key', { length: 64 }),
  source: varchar('source', { length: 20 }).default('srd-2024').notNull(),
  ownerUserId: uuid('owner_user_id').references(() => users.id, { onDelete: 'cascade' }),
});

export const classKeyStats = pgTable(
  'class_key_stats',
  {
    classIndex: varchar('class_index', { length: 64 })
      .notNull()
      .references(() => classes.index, { onDelete: 'cascade' }),
    abilityScoreIndex: varchar('ability_score_index', { length: 16 })
      .notNull()
      .references(() => abilityScores.index),
  },
  (table) => [primaryKey({ columns: [table.classIndex, table.abilityScoreIndex] })],
);

export const subclasses = pgTable('subclasses', {
  index: varchar('index', { length: 64 }).primaryKey(),
  classIndex: varchar('class_index', { length: 64 })
    .notNull()
    .references(() => classes.index, { onDelete: 'cascade' }),
  name: varchar('name', { length: 80 }).notNull(),
  unlockLevel: smallint('unlock_level').default(3).notNull(),
  description: text('description').notNull(),
  source: varchar('source', { length: 20 }).default('srd-2024').notNull(),
  ownerUserId: uuid('owner_user_id').references(() => users.id, { onDelete: 'cascade' }),
});

export const backgrounds = pgTable('backgrounds', {
  index: varchar('index', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 80 }).notNull(),
  originLore: text('origin_lore').notNull(),
  source: varchar('source', { length: 20 }).default('srd-2024').notNull(),
  ownerUserId: uuid('owner_user_id').references(() => users.id, { onDelete: 'cascade' }),
});

export const feats = pgTable('feats', {
  index: varchar('index', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 80 }).notNull(),
  category: varchar('category', { length: 32 }).notNull(), // origin | general | fighting_style | epic_boon
  repeatable: boolean('repeatable').default(false).notNull(),
  description: text('description').notNull(),
  source: varchar('source', { length: 20 }).default('srd-2024').notNull(),
  ownerUserId: uuid('owner_user_id').references(() => users.id, { onDelete: 'cascade' }),
});

export const features = pgTable('features', {
  index: varchar('index', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  classIndex: varchar('class_index', { length: 64 }).references(() => classes.index, {
    onDelete: 'cascade',
  }),
  level: smallint('level').default(1).notNull(),
  recharge: varchar('recharge', { length: 20 }).default('passive').notNull(),
  maxUses: smallint('max_uses'),
  summary: text('summary').notNull(),
});

// ============================================================================
// ZONE 3, 4 & 5 — Equipment, Spells & Monsters (with Homebrew source columns)
// ============================================================================

export const equipment = pgTable('equipment', {
  index: varchar('index', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  armorType: varchar('armor_type', { length: 16 }), // light | medium | heavy | shield | null
  baseAc: smallint('base_ac'),
  maxDexBonus: smallint('max_dex_bonus'),
  weight: doublePrecision('weight').default(0).notNull(),
  description: text('description').notNull(),
  source: varchar('source', { length: 20 }).default('srd-2024').notNull(),
  ownerUserId: uuid('owner_user_id').references(() => users.id, { onDelete: 'cascade' }),
});

export const spells = pgTable('spells', {
  index: varchar('index', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  level: smallint('level').notNull(), // 0..9
  castingTime: varchar('casting_time', { length: 64 }).notNull(),
  range: varchar('range', { length: 64 }).notNull(),
  duration: varchar('duration', { length: 64 }).notNull(),
  description: text('description').notNull(),
  source: varchar('source', { length: 20 }).default('srd-2024').notNull(),
  ownerUserId: uuid('owner_user_id').references(() => users.id, { onDelete: 'cascade' }),
});

export const monsters = pgTable('monsters', {
  index: varchar('index', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  size: varchar('size', { length: 32 }).notNull(),
  creatureType: varchar('creature_type', { length: 48 }).notNull(),
  armorClass: smallint('armor_class').notNull(),
  hitPoints: smallint('hit_points').notNull(),
  speed: varchar('speed', { length: 64 }).notNull(),
  challengeRating: varchar('challenge_rating', { length: 16 }).notNull(),
  summary: text('summary'),
  source: varchar('source', { length: 20 }).default('srd-2024').notNull(),
  ownerUserId: uuid('owner_user_id').references(() => users.id, { onDelete: 'cascade' }),
});

export const monsterActions = pgTable(
  'monster_actions',
  {
    monsterIndex: varchar('monster_index', { length: 64 })
      .notNull()
      .references(() => monsters.index, { onDelete: 'cascade' }),
    name: varchar('name', { length: 80 }).notNull(),
    description: text('description').notNull(),
  },
  (table) => [primaryKey({ columns: [table.monsterIndex, table.name] })],
);

// ============================================================================
// ZONE 1 (Characters) — Strict 3NF Character Core, Bio & Live Tabletop State
// Derived stats (maxHp, armorClass, etc.) are NEVER stored here.
// ============================================================================

export const characters = pgTable('characters', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 80 }).notNull(),
  level: smallint('level').default(1).notNull(),
  speciesIndex: varchar('species_index', { length: 64 })
    .notNull()
    .references(() => species.index),
  subspeciesIndex: varchar('subspecies_index', { length: 64 }).references(() => subspecies.index),
  classIndex: varchar('class_index', { length: 64 })
    .notNull()
    .references(() => classes.index),
  subclassIndex: varchar('subclass_index', { length: 64 }).references(() => subclasses.index),
  backgroundIndex: varchar('background_index', { length: 64 })
    .notNull()
    .references(() => backgrounds.index),
  alignmentIndex: varchar('alignment_index', { length: 32 }).references(() => alignments.index),
  campaignId: uuid('campaign_id'),
  hpMode: varchar('hp_mode', { length: 16 }).default('fixed').notNull(),
  hpRolls: jsonb('hp_rolls').$type<Record<string, number>>().default({}).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const characterBio = pgTable('character_bio', {
  characterId: uuid('character_id')
    .primaryKey()
    .references(() => characters.id, { onDelete: 'cascade' }),
  useAlignment: boolean('use_alignment').default(false).notNull(),
  hair: varchar('hair', { length: 60 }),
  skin: varchar('skin', { length: 60 }),
  eyes: varchar('eyes', { length: 60 }),
  height: varchar('height', { length: 60 }),
  age: varchar('age', { length: 60 }),
  gender: varchar('gender', { length: 60 }),
  backstory: text('backstory'),
});

export const characterLiveState = pgTable('character_live_state', {
  characterId: uuid('character_id')
    .primaryKey()
    .references(() => characters.id, { onDelete: 'cascade' }),
  currentHp: integer('current_hp').notNull(),
  tempHp: integer('temp_hp').default(0).notNull(),
  expendedHitDice: smallint('expended_hit_dice').default(0).notNull(),
  deathSaveSuccesses: smallint('death_save_successes').default(0).notNull(),
  deathSaveFailures: smallint('death_save_failures').default(0).notNull(),
  pp: integer('pp').default(0).notNull(),
  gp: integer('gp').default(0).notNull(),
  sp: integer('sp').default(0).notNull(),
  cp: integer('cp').default(0).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const characterAbilityScores = pgTable(
  'character_ability_scores',
  {
    characterId: uuid('character_id')
      .notNull()
      .references(() => characters.id, { onDelete: 'cascade' }),
    abilityScoreIndex: varchar('ability_score_index', { length: 16 })
      .notNull()
      .references(() => abilityScores.index),
    baseScore: smallint('base_score').notNull(),
    bonus: smallint('bonus').default(0).notNull(),
    otherModifier: smallint('other_modifier').default(0).notNull(),
    overrideScore: smallint('override_score'),
  },
  (table) => [primaryKey({ columns: [table.characterId, table.abilityScoreIndex] })],
);

export const characterChoices = pgTable(
  'character_choices',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    characterId: uuid('character_id')
      .notNull()
      .references(() => characters.id, { onDelete: 'cascade' }),
    sourceType: varchar('source_type', { length: 24 }).notNull(), // species | class | background
    choiceGroupId: varchar('choice_group_id', { length: 64 }).notNull(),
    selectedOptionId: varchar('selected_option_id', { length: 64 }).notNull(),
  },
  (table) => [
    uniqueIndex('character_choices_uq').on(
      table.characterId,
      table.sourceType,
      table.choiceGroupId,
      table.selectedOptionId,
    ),
  ],
);

export const characterExpendedFeatures = pgTable(
  'character_expended_features',
  {
    characterId: uuid('character_id')
      .notNull()
      .references(() => characters.id, { onDelete: 'cascade' }),
    featureIndex: varchar('feature_index', { length: 64 })
      .notNull()
      .references(() => features.index, { onDelete: 'cascade' }),
    expendedUses: smallint('expended_uses').default(0).notNull(),
  },
  (table) => [primaryKey({ columns: [table.characterId, table.featureIndex] })],
);

export const characterSpellSlots = pgTable(
  'character_spell_slots',
  {
    characterId: uuid('character_id')
      .notNull()
      .references(() => characters.id, { onDelete: 'cascade' }),
    spellLevel: smallint('spell_level').notNull(), // 1..9
    expendedSlots: smallint('expended_slots').default(0).notNull(),
  },
  (table) => [primaryKey({ columns: [table.characterId, table.spellLevel] })],
);

export const characterSaveOverrides = pgTable(
  'character_save_overrides',
  {
    characterId: uuid('character_id')
      .notNull()
      .references(() => characters.id, { onDelete: 'cascade' }),
    abilityScoreIndex: varchar('ability_score_index', { length: 16 })
      .notNull()
      .references(() => abilityScores.index),
    isProficient: boolean('is_proficient').notNull(),
    proficiencyLevel: varchar('proficiency_level', { length: 16 }),
  },
  (table) => [primaryKey({ columns: [table.characterId, table.abilityScoreIndex] })],
);

export const characterSkillOverrides = pgTable(
  'character_skill_overrides',
  {
    characterId: uuid('character_id')
      .notNull()
      .references(() => characters.id, { onDelete: 'cascade' }),
    skillIndex: varchar('skill_index', { length: 64 }).notNull(),
    proficiencyLevel: varchar('proficiency_level', { length: 16 }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.characterId, table.skillIndex] })],
);

export const characterCreatures = pgTable(
  'character_creatures',
  {
    characterId: uuid('character_id')
      .notNull()
      .references(() => characters.id, { onDelete: 'cascade' }),
    monsterIndex: varchar('monster_index', { length: 64 })
      .notNull()
      .references(() => monsters.index, { onDelete: 'cascade' }),
    role: varchar('role', { length: 24 }).notNull(), // wildshape | familiar | companion
    isFavorite: boolean('is_favorite').default(false).notNull(),
  },
  (table) => [primaryKey({ columns: [table.characterId, table.monsterIndex] })],
);

export const characterEquipment = pgTable(
  'character_equipment',
  {
    characterId: uuid('character_id')
      .notNull()
      .references(() => characters.id, { onDelete: 'cascade' }),
    itemIndex: varchar('item_index', { length: 64 }).notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    category: varchar('category', { length: 24 }).notNull(),
    quantity: smallint('quantity').default(1).notNull(),
    equipped: boolean('equipped').default(false).notNull(),
    weightLb: doublePrecision('weight_lb').default(0).notNull(),
  },
  (table) => [primaryKey({ columns: [table.characterId, table.itemIndex] })],
);

export const characterSpells = pgTable(
  'character_spells',
  {
    characterId: uuid('character_id')
      .notNull()
      .references(() => characters.id, { onDelete: 'cascade' }),
    spellIndex: varchar('spell_index', { length: 64 }).notNull(),
    isPrepared: boolean('is_prepared').default(false).notNull(),
  },
  (table) => [primaryKey({ columns: [table.characterId, table.spellIndex] })],
);

// ============================================================================
// ZONE 7 — Private Homebrew Forge Entries (Lossless Structured Persistence)
// ============================================================================

export const homebrewEntries = pgTable(
  'homebrew_entries',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    ownerUserId: uuid('owner_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: varchar('type', { length: 24 }).notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    shortDescription: varchar('short_description', { length: 500 }),
    description: text('description').notNull(),
    templateSourceId: varchar('template_source_id', { length: 64 }),
    payload: jsonb('payload').$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('homebrew_entries_owner_type_idx').on(table.ownerUserId, table.type)],
);

// ============================================================================
// ZONE 8 — Private Campaigns (Invite Link / QR, Notes & Attendance)
// ============================================================================

export const campaigns = pgTable('campaigns', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description').default('').notNull(),
  dmUserId: uuid('dm_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  inviteCode: varchar('invite_code', { length: 32 }).notNull().unique(),
  sharedHomebrewEnabled: boolean('shared_homebrew_enabled').default(true).notNull(),
  attendanceEnabled: boolean('attendance_enabled').default(true).notNull(),
  allowPlayersViewSheets: boolean('allow_players_view_sheets').default(true).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const campaignMembers = pgTable(
  'campaign_members',
  {
    campaignId: uuid('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: varchar('role', { length: 16 }).notNull(), // dm | player
    joinedAt: timestamp('joined_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.campaignId, table.userId] })],
);

export const campaignNotes = pgTable(
  'campaign_notes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    campaignId: uuid('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    authorUserId: uuid('author_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 140 }).notNull(),
    content: text('content').default('').notNull(),
    isPrivate: boolean('is_private').default(false).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('campaign_notes_campaign_idx').on(table.campaignId)],
);

export const campaignAttendanceSessions = pgTable(
  'campaign_attendance_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    campaignId: uuid('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    sessionDate: varchar('session_date', { length: 10 }).notNull(), // YYYY-MM-DD
    createdByUserId: uuid('created_by_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('campaign_attendance_sessions_campaign_idx').on(table.campaignId)],
);

export const campaignAttendanceEntries = pgTable(
  'campaign_attendance_entries',
  {
    sessionId: uuid('session_id')
      .notNull()
      .references(() => campaignAttendanceSessions.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: varchar('status', { length: 16 }).notNull(), // present | not_present | sick_event
  },
  (table) => [primaryKey({ columns: [table.sessionId, table.userId] })],
);
