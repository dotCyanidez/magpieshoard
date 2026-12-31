import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import {
  ABILITY_KEYS,
  mapHomebrewClassToClassDto,
  mapHomebrewSpeciesToSpeciesDto,
  type HomebrewType,
} from '@magpies-hoard/domain';
import { eq, inArray, sql } from 'drizzle-orm';
import type { Pool } from 'pg';
import { JsonRulesRepository, type IRulesRepository } from '../repositories/rulesRepository.js';
import { createDbClient, type AppDb } from './client.js';
import {
  abilityScores,
  alignments,
  backgrounds,
  characterAbilityScores,
  characterBio,
  characterChoices,
  characterCreatures,
  characterEquipment,
  characterLiveState,
  characterSpells,
  characters,
  classKeyStats,
  classes,
  equipment,
  feats,
  features,
  homebrewEntries,
  monsterActions,
  monsters,
  species,
  spells,
  subclasses,
  users,
} from './schema.js';
import {
  DEMO_CHARACTER_ROWAN_SEED,
  DEMO_USER_DISPLAY_NAME,
  DEMO_USER_EMAIL,
  DEMO_USER_ID,
  DEMO_USER_PASSWORD,
} from './seed/demoCharacter.js';

const ABILITY_SCORE_SEEDS = [
  {
    index: 'STR',
    name: 'Strength',
    shortName: 'STR',
    description: 'Physical power and athletics.',
  },
  {
    index: 'DEX',
    name: 'Dexterity',
    shortName: 'DEX',
    description: 'Agility, reflexes, and stealth.',
  },
  { index: 'CON', name: 'Constitution', shortName: 'CON', description: 'Endurance and vitality.' },
  {
    index: 'INT',
    name: 'Intelligence',
    shortName: 'INT',
    description: 'Reasoning and arcane memory.',
  },
  { index: 'WIS', name: 'Wisdom', shortName: 'WIS', description: 'Perception and insight.' },
  { index: 'CHA', name: 'Charisma', shortName: 'CHA', description: 'Force of personality.' },
] as const;

const ALIGNMENT_SEEDS = [
  { index: 'LG', name: 'Lawful Good', abbreviation: 'LG' },
  { index: 'NG', name: 'Neutral Good', abbreviation: 'NG' },
  { index: 'CG', name: 'Chaotic Good', abbreviation: 'CG' },
  { index: 'LN', name: 'Lawful Neutral', abbreviation: 'LN' },
  { index: 'TN', name: 'True Neutral', abbreviation: 'TN' },
  { index: 'CN', name: 'Chaotic Neutral', abbreviation: 'CN' },
  { index: 'LE', name: 'Lawful Evil', abbreviation: 'LE' },
  { index: 'NE', name: 'Neutral Evil', abbreviation: 'NE' },
  { index: 'CE', name: 'Chaotic Evil', abbreviation: 'CE' },
] as const;

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS ability_scores (
  index VARCHAR(16) PRIMARY KEY,
  name VARCHAR(32) NOT NULL,
  short_name VARCHAR(8) NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS alignments (
  index VARCHAR(32) PRIMARY KEY,
  name VARCHAR(64) NOT NULL,
  abbreviation VARCHAR(8) NOT NULL
);

CREATE TABLE IF NOT EXISTS languages (
  index VARCHAR(64) PRIMARY KEY,
  name VARCHAR(64) NOT NULL,
  type VARCHAR(32) NOT NULL
);

CREATE TABLE IF NOT EXISTS skills (
  index VARCHAR(64) PRIMARY KEY,
  name VARCHAR(64) NOT NULL,
  ability_score_index VARCHAR(16) NOT NULL REFERENCES ability_scores(index)
);

CREATE TABLE IF NOT EXISTS proficiencies (
  index VARCHAR(64) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  category VARCHAR(32) NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name VARCHAR(80),
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS oauth_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider VARCHAR(32) NOT NULL,
  provider_account_id VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS oauth_accounts_provider_account_uq
  ON oauth_accounts(provider, provider_account_id);

CREATE TABLE IF NOT EXISTS species (
  index VARCHAR(64) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  size VARCHAR(32) NOT NULL,
  speed SMALLINT NOT NULL,
  lore TEXT NOT NULL,
  artwork_key VARCHAR(64),
  source VARCHAR(20) NOT NULL DEFAULT 'srd-2024',
  owner_user_id UUID REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS subspecies (
  index VARCHAR(64) PRIMARY KEY,
  species_index VARCHAR(64) NOT NULL REFERENCES species(index) ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS classes (
  index VARCHAR(64) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  hit_die SMALLINT NOT NULL,
  spell_slot_recovery VARCHAR(20) NOT NULL DEFAULT 'long_rest',
  unarmored_defense_ability VARCHAR(16) REFERENCES ability_scores(index),
  lore TEXT NOT NULL,
  artwork_key VARCHAR(64),
  source VARCHAR(20) NOT NULL DEFAULT 'srd-2024',
  owner_user_id UUID REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS class_key_stats (
  class_index VARCHAR(64) NOT NULL REFERENCES classes(index) ON DELETE CASCADE,
  ability_score_index VARCHAR(16) NOT NULL REFERENCES ability_scores(index),
  PRIMARY KEY (class_index, ability_score_index)
);

CREATE TABLE IF NOT EXISTS subclasses (
  index VARCHAR(64) PRIMARY KEY,
  class_index VARCHAR(64) NOT NULL REFERENCES classes(index) ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL,
  unlock_level SMALLINT NOT NULL DEFAULT 3,
  description TEXT NOT NULL,
  source VARCHAR(20) NOT NULL DEFAULT 'srd-2024',
  owner_user_id UUID REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS backgrounds (
  index VARCHAR(64) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  origin_lore TEXT NOT NULL,
  source VARCHAR(20) NOT NULL DEFAULT 'srd-2024',
  owner_user_id UUID REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS feats (
  index VARCHAR(64) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  category VARCHAR(32) NOT NULL,
  repeatable BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT NOT NULL,
  source VARCHAR(20) NOT NULL DEFAULT 'srd-2024',
  owner_user_id UUID REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS features (
  index VARCHAR(64) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  class_index VARCHAR(64) REFERENCES classes(index) ON DELETE CASCADE,
  level SMALLINT NOT NULL DEFAULT 1,
  recharge VARCHAR(20) NOT NULL DEFAULT 'passive',
  max_uses SMALLINT,
  summary TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS equipment (
  index VARCHAR(64) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  armor_type VARCHAR(16),
  base_ac SMALLINT,
  max_dex_bonus SMALLINT,
  weight DOUBLE PRECISION NOT NULL DEFAULT 0,
  description TEXT NOT NULL,
  source VARCHAR(20) NOT NULL DEFAULT 'srd-2024',
  owner_user_id UUID REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS spells (
  index VARCHAR(64) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  level SMALLINT NOT NULL,
  casting_time VARCHAR(64) NOT NULL,
  range VARCHAR(64) NOT NULL,
  duration VARCHAR(64) NOT NULL,
  description TEXT NOT NULL,
  source VARCHAR(20) NOT NULL DEFAULT 'srd-2024',
  owner_user_id UUID REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS monsters (
  index VARCHAR(64) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  size VARCHAR(32) NOT NULL,
  creature_type VARCHAR(48) NOT NULL,
  armor_class SMALLINT NOT NULL,
  hit_points SMALLINT NOT NULL,
  speed VARCHAR(64) NOT NULL,
  challenge_rating VARCHAR(16) NOT NULL,
  summary TEXT,
  source VARCHAR(20) NOT NULL DEFAULT 'srd-2024',
  owner_user_id UUID REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS monster_actions (
  monster_index VARCHAR(64) NOT NULL REFERENCES monsters(index) ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL,
  description TEXT NOT NULL,
  PRIMARY KEY (monster_index, name)
);

CREATE TABLE IF NOT EXISTS characters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL,
  level SMALLINT NOT NULL DEFAULT 1,
  species_index VARCHAR(64) NOT NULL REFERENCES species(index),
  subspecies_index VARCHAR(64) REFERENCES subspecies(index),
  class_index VARCHAR(64) NOT NULL REFERENCES classes(index),
  subclass_index VARCHAR(64) REFERENCES subclasses(index),
  background_index VARCHAR(64) NOT NULL REFERENCES backgrounds(index),
  alignment_index VARCHAR(32) REFERENCES alignments(index),
  hp_mode VARCHAR(16) NOT NULL DEFAULT 'fixed',
  hp_rolls JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS character_bio (
  character_id UUID PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,
  use_alignment BOOLEAN NOT NULL DEFAULT FALSE,
  hair VARCHAR(60),
  skin VARCHAR(60),
  eyes VARCHAR(60),
  height VARCHAR(60),
  age VARCHAR(60),
  gender VARCHAR(60),
  backstory TEXT
);

CREATE TABLE IF NOT EXISTS character_live_state (
  character_id UUID PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,
  current_hp INTEGER NOT NULL,
  temp_hp INTEGER NOT NULL DEFAULT 0,
  expended_hit_dice SMALLINT NOT NULL DEFAULT 0,
  death_save_successes SMALLINT NOT NULL DEFAULT 0,
  death_save_failures SMALLINT NOT NULL DEFAULT 0,
  pp INTEGER NOT NULL DEFAULT 0,
  gp INTEGER NOT NULL DEFAULT 0,
  sp INTEGER NOT NULL DEFAULT 0,
  cp INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS character_ability_scores (
  character_id UUID NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  ability_score_index VARCHAR(16) NOT NULL REFERENCES ability_scores(index),
  base_score SMALLINT NOT NULL,
  bonus SMALLINT NOT NULL DEFAULT 0,
  other_modifier SMALLINT NOT NULL DEFAULT 0,
  override_score SMALLINT,
  PRIMARY KEY (character_id, ability_score_index)
);

CREATE TABLE IF NOT EXISTS character_choices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  character_id UUID NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  source_type VARCHAR(24) NOT NULL,
  choice_group_id VARCHAR(64) NOT NULL,
  selected_option_id VARCHAR(64) NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS character_choices_uq
  ON character_choices(character_id, source_type, choice_group_id, selected_option_id);

CREATE TABLE IF NOT EXISTS character_expended_features (
  character_id UUID NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  feature_index VARCHAR(64) NOT NULL REFERENCES features(index) ON DELETE CASCADE,
  expended_uses SMALLINT NOT NULL DEFAULT 0,
  PRIMARY KEY (character_id, feature_index)
);

CREATE TABLE IF NOT EXISTS character_spell_slots (
  character_id UUID NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  spell_level SMALLINT NOT NULL,
  expended_slots SMALLINT NOT NULL DEFAULT 0,
  PRIMARY KEY (character_id, spell_level)
);

CREATE TABLE IF NOT EXISTS character_save_overrides (
  character_id UUID NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  ability_score_index VARCHAR(16) NOT NULL REFERENCES ability_scores(index),
  is_proficient BOOLEAN NOT NULL,
  proficiency_level VARCHAR(16),
  PRIMARY KEY (character_id, ability_score_index)
);

CREATE TABLE IF NOT EXISTS character_skill_overrides (
  character_id UUID NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  skill_index VARCHAR(64) NOT NULL,
  proficiency_level VARCHAR(16) NOT NULL,
  PRIMARY KEY (character_id, skill_index)
);

CREATE TABLE IF NOT EXISTS character_creatures (
  character_id UUID NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  monster_index VARCHAR(64) NOT NULL REFERENCES monsters(index) ON DELETE CASCADE,
  role VARCHAR(24) NOT NULL,
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (character_id, monster_index)
);

CREATE TABLE IF NOT EXISTS character_equipment (
  character_id UUID NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  item_index VARCHAR(64) NOT NULL,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(24) NOT NULL,
  quantity SMALLINT NOT NULL DEFAULT 1,
  equipped BOOLEAN NOT NULL DEFAULT FALSE,
  weight_lb DOUBLE PRECISION NOT NULL DEFAULT 0,
  PRIMARY KEY (character_id, item_index)
);

CREATE TABLE IF NOT EXISTS character_spells (
  character_id UUID NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  spell_index VARCHAR(64) NOT NULL,
  is_prepared BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (character_id, spell_index)
);

CREATE TABLE IF NOT EXISTS homebrew_entries (
  id VARCHAR(64) PRIMARY KEY,
  owner_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(24) NOT NULL,
  name VARCHAR(100) NOT NULL,
  short_description VARCHAR(500),
  description TEXT NOT NULL,
  template_source_id VARCHAR(64),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS homebrew_entries_owner_type_idx
  ON homebrew_entries(owner_user_id, type);

ALTER TABLE equipment ALTER COLUMN weight TYPE DOUBLE PRECISION;
ALTER TABLE character_equipment ALTER COLUMN weight_lb TYPE DOUBLE PRECISION;
ALTER TABLE characters ADD COLUMN IF NOT EXISTS hp_mode VARCHAR(16) NOT NULL DEFAULT 'fixed';
ALTER TABLE characters ADD COLUMN IF NOT EXISTS hp_rolls JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE character_live_state ADD COLUMN IF NOT EXISTS pp INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  dm_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invite_code VARCHAR(32) NOT NULL UNIQUE,
  shared_homebrew_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  attendance_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  allow_players_view_sheets BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS campaign_members (
  campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role VARCHAR(16) NOT NULL,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (campaign_id, user_id)
);

CREATE TABLE IF NOT EXISTS campaign_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  author_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(140) NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  is_private BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS campaign_notes_campaign_idx
  ON campaign_notes(campaign_id);

CREATE TABLE IF NOT EXISTS campaign_attendance_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  session_date VARCHAR(10) NOT NULL,
  created_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS campaign_attendance_sessions_campaign_idx
  ON campaign_attendance_sessions(campaign_id);

CREATE TABLE IF NOT EXISTS campaign_attendance_entries (
  session_id UUID NOT NULL REFERENCES campaign_attendance_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(16) NOT NULL,
  PRIMARY KEY (session_id, user_id)
);

ALTER TABLE characters ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES campaigns(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS characters_campaign_idx ON characters(campaign_id);
ALTER TABLE character_save_overrides ADD COLUMN IF NOT EXISTS proficiency_level VARCHAR(16);
`;

export async function ensureDatabaseSchema(pool: Pool): Promise<void> {
  await pool.query(SCHEMA_SQL);
}

export async function seedDatabase(
  db: AppDb,
  rulesRepo: IRulesRepository = new JsonRulesRepository(),
  seedDemo = false,
): Promise<void> {
  const [speciesList, classList, backgroundList, featList, itemList, spellList, monsterList] =
    await Promise.all([
      rulesRepo.findSpecies(),
      rulesRepo.findClasses(),
      rulesRepo.findBackgrounds(),
      rulesRepo.findFeats(),
      rulesRepo.findItems(),
      rulesRepo.findSpells(),
      rulesRepo.findMonsters(),
    ]);

  await db
    .insert(abilityScores)
    .values([...ABILITY_SCORE_SEEDS])
    .onConflictDoNothing();
  await db
    .insert(alignments)
    .values([...ALIGNMENT_SEEDS])
    .onConflictDoNothing();

  if (speciesList.length > 0) {
    await db
      .insert(species)
      .values(
        speciesList.map((s) => ({
          index: s.id,
          name: s.name,
          size: s.size,
          speed: s.speedFt,
          lore: s.lore,
          artworkKey: s.artworkKey,
          source: s.source,
        })),
      )
      .onConflictDoNothing();
  }

  if (classList.length > 0) {
    await db
      .insert(classes)
      .values(
        classList.map((c) => ({
          index: c.id,
          name: c.name,
          hitDie: c.hitDie,
          spellSlotRecovery: c.spellSlotRecovery,
          unarmoredDefenseAbility: c.unarmoredDefenseAbility,
          lore: c.lore,
          artworkKey: c.artworkKey,
          source: c.source,
        })),
      )
      .onConflictDoNothing();

    const keyStatRows = classList.flatMap((c) =>
      c.keyStats.map((abilityScoreIndex) => ({ classIndex: c.id, abilityScoreIndex })),
    );
    if (keyStatRows.length > 0) {
      await db.insert(classKeyStats).values(keyStatRows).onConflictDoNothing();
    }

    const subclassRows = classList.flatMap((c) =>
      c.subclasses.map((sc) => ({
        index: sc.id,
        classIndex: c.id,
        name: sc.name,
        unlockLevel: sc.unlockLevel,
        description: sc.summary,
        source: c.source,
      })),
    );
    if (subclassRows.length > 0) {
      await db.insert(subclasses).values(subclassRows).onConflictDoNothing();
    }

    const featureRows = [
      ...speciesList.flatMap((s) =>
        s.features.map((f) => ({
          index: f.id,
          name: f.name,
          classIndex: null,
          level: f.levelRequired ?? 1,
          recharge: f.recharge ?? 'passive',
          maxUses: f.maxUses ?? null,
          summary: f.summary,
        })),
      ),
      ...classList.flatMap((c) => [
        ...c.features.map((f) => ({
          index: f.id,
          name: f.name,
          classIndex: c.id,
          level: f.levelRequired ?? 1,
          recharge: f.recharge ?? 'passive',
          maxUses: f.maxUses ?? null,
          summary: f.summary,
        })),
        ...c.subclasses.flatMap((sc) =>
          sc.features.map((f) => ({
            index: f.id,
            name: f.name,
            classIndex: c.id,
            level: f.levelRequired ?? sc.unlockLevel,
            recharge: f.recharge ?? 'passive',
            maxUses: f.maxUses ?? null,
            summary: f.summary,
          })),
        ),
      ]),
      ...backgroundList.flatMap((b) =>
        b.features.map((f) => ({
          index: f.id,
          name: f.name,
          classIndex: null,
          level: f.levelRequired ?? 1,
          recharge: f.recharge ?? 'passive',
          maxUses: f.maxUses ?? null,
          summary: f.summary,
        })),
      ),
    ];
    if (featureRows.length > 0) {
      // Upsert so an existing database picks up corrected levels and texts from
      // the seed JSON (single source of truth) without creating duplicates.
      await db
        .insert(features)
        .values(featureRows)
        .onConflictDoUpdate({
          target: features.index,
          set: {
            name: sql`excluded.name`,
            classIndex: sql`excluded.class_index`,
            level: sql`excluded.level`,
            recharge: sql`excluded.recharge`,
            maxUses: sql`excluded.max_uses`,
            summary: sql`excluded.summary`,
          },
        });
    }
  }

  if (backgroundList.length > 0) {
    await db
      .insert(backgrounds)
      .values(
        backgroundList.map((b) => ({
          index: b.id,
          name: b.name,
          originLore: b.originLore,
          source: b.source,
        })),
      )
      .onConflictDoNothing();
  }

  if (featList.length > 0) {
    await db
      .insert(feats)
      .values(
        featList.map((f) => ({
          index: f.id,
          name: f.name,
          category: f.category,
          repeatable: f.repeatable,
          description: f.description,
          source: f.source,
        })),
      )
      .onConflictDoNothing();
  }

  if (itemList.length > 0) {
    await db
      .insert(equipment)
      .values(
        itemList.map((item) => ({
          index: item.id,
          name: item.name,
          armorType: item.properties?.armorType ?? item.armorType ?? null,
          baseAc: item.properties?.acBase ?? item.armorClassBase ?? null,
          maxDexBonus: item.properties?.maxDexBonus ?? null,
          weight: item.weightLb,
          description: item.properties?.tooltip ?? item.summary ?? item.name,
          source: item.source,
        })),
      )
      .onConflictDoNothing();
  }

  if (spellList.length > 0) {
    await db
      .insert(spells)
      .values(
        spellList.map((sp) => ({
          index: sp.id,
          name: sp.name,
          level: sp.level,
          castingTime: sp.castingTime,
          range: sp.range,
          duration: sp.duration,
          description: sp.description,
          source: sp.source,
        })),
      )
      .onConflictDoNothing();
  }

  if (monsterList.length > 0) {
    await db
      .insert(monsters)
      .values(
        monsterList.map((m) => ({
          index: m.monsterId,
          name: m.name,
          size: m.size,
          creatureType: m.creatureType,
          armorClass: m.armorClass,
          hitPoints: m.hitPoints,
          speed: m.speed,
          challengeRating: m.challengeRating,
          summary: m.summary ?? null,
          source: 'srd-2024',
        })),
      )
      .onConflictDoNothing();

    const actionRows = monsterList.flatMap((m) =>
      (m.actions ?? []).map((act) => ({
        monsterIndex: m.monsterId,
        name: act.name,
        description: act.description,
      })),
    );
    if (actionRows.length > 0) {
      await db.insert(monsterActions).values(actionRows).onConflictDoNothing();
    }
  }

  if (!seedDemo) {
    return;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(DEMO_USER_PASSWORD, salt, 64).toString('hex');
  const insertedDemoUsers = await db
    .insert(users)
    .values({
      id: DEMO_USER_ID,
      email: DEMO_USER_EMAIL.toLowerCase(),
      displayName: DEMO_USER_DISPLAY_NAME,
      passwordHash: `${salt}:${derivedKey}`,
    })
    .onConflictDoNothing()
    .returning({ id: users.id });

  // Only seed Rowan when the demo user is first created so deleting Rowan
  // doesn't resurrect him on restart, and an existing account with the demo
  // email under a different UUID never triggers a foreign-key violation.
  const demoUserJustCreated = insertedDemoUsers.length > 0;
  if (!demoUserJustCreated) {
    return;
  }

  const existingRowan = await db
    .select({ id: characters.id })
    .from(characters)
    .where(eq(characters.id, DEMO_CHARACTER_ROWAN_SEED.id))
    .limit(1);

  if (existingRowan.length === 0) {
    await db.transaction(async (tx) => {
      await tx.insert(characters).values({
        id: DEMO_CHARACTER_ROWAN_SEED.id,
        userId: DEMO_USER_ID,
        name: DEMO_CHARACTER_ROWAN_SEED.name,
        level: DEMO_CHARACTER_ROWAN_SEED.level,
        speciesIndex: DEMO_CHARACTER_ROWAN_SEED.speciesId,
        classIndex: DEMO_CHARACTER_ROWAN_SEED.classId,
        subclassIndex: DEMO_CHARACTER_ROWAN_SEED.choices.subclassId,
        backgroundIndex: DEMO_CHARACTER_ROWAN_SEED.backgroundId,
        alignmentIndex: DEMO_CHARACTER_ROWAN_SEED.story.useAlignment
          ? DEMO_CHARACTER_ROWAN_SEED.story.alignment
          : null,
      });

      await tx.insert(characterBio).values({
        characterId: DEMO_CHARACTER_ROWAN_SEED.id,
        useAlignment: DEMO_CHARACTER_ROWAN_SEED.story.useAlignment,
        hair: DEMO_CHARACTER_ROWAN_SEED.story.hair,
        skin: DEMO_CHARACTER_ROWAN_SEED.story.skin,
        eyes: DEMO_CHARACTER_ROWAN_SEED.story.eyes,
        height: DEMO_CHARACTER_ROWAN_SEED.story.height,
        age: DEMO_CHARACTER_ROWAN_SEED.story.age,
        gender: DEMO_CHARACTER_ROWAN_SEED.story.gender,
        backstory: DEMO_CHARACTER_ROWAN_SEED.story.backstory,
      });

      await tx.insert(characterAbilityScores).values(
        ABILITY_KEYS.map((key) => ({
          characterId: DEMO_CHARACTER_ROWAN_SEED.id,
          abilityScoreIndex: key,
          baseScore: DEMO_CHARACTER_ROWAN_SEED.abilityScores[key].base,
          bonus: DEMO_CHARACTER_ROWAN_SEED.abilityScores[key].bonus,
          otherModifier: DEMO_CHARACTER_ROWAN_SEED.abilityScores[key].otherModifier,
          overrideScore: DEMO_CHARACTER_ROWAN_SEED.abilityScores[key].overrideScore,
        })),
      );

      const choiceRows: Array<{
        characterId: string;
        sourceType: string;
        choiceGroupId: string;
        selectedOptionId: string;
      }> = [];
      const pairs: Array<['species' | 'class' | 'background', Record<string, string[]>]> = [
        ['species', DEMO_CHARACTER_ROWAN_SEED.choices.speciesChoices],
        ['class', DEMO_CHARACTER_ROWAN_SEED.choices.classChoices],
        ['background', DEMO_CHARACTER_ROWAN_SEED.choices.backgroundChoices],
      ];
      for (const [sourceType, map] of pairs) {
        for (const [groupId, options] of Object.entries(map)) {
          for (const optionId of options) {
            choiceRows.push({
              characterId: DEMO_CHARACTER_ROWAN_SEED.id,
              sourceType,
              choiceGroupId: groupId,
              selectedOptionId: optionId,
            });
          }
        }
      }
      if (choiceRows.length > 0) {
        await tx.insert(characterChoices).values(choiceRows).onConflictDoNothing();
      }

      await tx.insert(characterEquipment).values(
        DEMO_CHARACTER_ROWAN_SEED.equipment.map((item) => ({
          characterId: DEMO_CHARACTER_ROWAN_SEED.id,
          itemIndex: item.itemId,
          name: item.name,
          category: item.category,
          quantity: item.quantity,
          equipped: item.equipped,
          weightLb: item.weightLb,
        })),
      );

      const preparedSet = new Set(DEMO_CHARACTER_ROWAN_SEED.spells.preparedSpellIds);
      const allSpellIds = Array.from(
        new Set([
          ...DEMO_CHARACTER_ROWAN_SEED.spells.knownSpellIds,
          ...DEMO_CHARACTER_ROWAN_SEED.spells.preparedSpellIds,
        ]),
      );
      if (allSpellIds.length > 0) {
        await tx.insert(characterSpells).values(
          allSpellIds.map((spellIndex) => ({
            characterId: DEMO_CHARACTER_ROWAN_SEED.id,
            spellIndex,
            isPrepared: preparedSet.has(spellIndex),
          })),
        );
      }

      if (DEMO_CHARACTER_ROWAN_SEED.creatures.length > 0) {
        await tx.insert(characterCreatures).values(
          DEMO_CHARACTER_ROWAN_SEED.creatures.map((cr) => ({
            characterId: DEMO_CHARACTER_ROWAN_SEED.id,
            monsterIndex: cr.monsterId,
            role: cr.role,
            isFavorite: cr.isFavorite,
          })),
        );
      }

      await tx.insert(characterLiveState).values({
        characterId: DEMO_CHARACTER_ROWAN_SEED.id,
        currentHp: DEMO_CHARACTER_ROWAN_SEED.liveState.currentHp,
        tempHp: DEMO_CHARACTER_ROWAN_SEED.liveState.tempHp,
        expendedHitDice: DEMO_CHARACTER_ROWAN_SEED.liveState.expendedHitDice,
        deathSaveSuccesses: DEMO_CHARACTER_ROWAN_SEED.liveState.deathSaves.successes,
        deathSaveFailures: DEMO_CHARACTER_ROWAN_SEED.liveState.deathSaves.failures,
        pp: DEMO_CHARACTER_ROWAN_SEED.liveState.currency.pp,
        gp: DEMO_CHARACTER_ROWAN_SEED.liveState.currency.gp,
        sp: DEMO_CHARACTER_ROWAN_SEED.liveState.currency.sp,
        cp: DEMO_CHARACTER_ROWAN_SEED.liveState.currency.cp,
      });
    });
  }
}

async function syncExistingHomebrewRules(db: AppDb): Promise<void> {
  const rows = await db
    .select()
    .from(homebrewEntries)
    .where(inArray(homebrewEntries.type, ['species', 'class']));

  for (const row of rows) {
    const entry = {
      id: row.id,
      ownerUserId: row.ownerUserId,
      source: 'homebrew' as const,
      type: row.type as HomebrewType,
      name: row.name,
      ...(row.shortDescription !== null ? { shortDescription: row.shortDescription } : {}),
      description: row.description,
      ...(row.templateSourceId !== null ? { templateSourceId: row.templateSourceId } : {}),
      payload: row.payload ? { ...row.payload } : {},
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };

    if (entry.type === 'species') {
      const dto = mapHomebrewSpeciesToSpeciesDto(entry);
      await db
        .insert(species)
        .values({
          index: dto.id,
          name: dto.name.slice(0, 80),
          size: dto.size.slice(0, 32),
          speed: dto.speedFt,
          lore: dto.lore,
          artworkKey: null,
          source: 'homebrew',
          ownerUserId: entry.ownerUserId,
        })
        .onConflictDoNothing();
    } else if (entry.type === 'class') {
      const dto = mapHomebrewClassToClassDto(entry);
      await db
        .insert(classes)
        .values({
          index: dto.id,
          name: dto.name.slice(0, 80),
          hitDie: dto.hitDie,
          spellSlotRecovery: dto.spellSlotRecovery,
          unarmoredDefenseAbility: dto.unarmoredDefenseAbility,
          lore: dto.lore,
          artworkKey: null,
          source: 'homebrew',
          ownerUserId: entry.ownerUserId,
        })
        .onConflictDoNothing();
    }
  }
}

export async function initializeDatabase(
  databaseUrl: string,
  options: { seedDemo?: boolean; rulesRepo?: IRulesRepository } = {},
): Promise<{ db: AppDb; pool: Pool }> {
  const { db, pool } = createDbClient(databaseUrl);
  await ensureDatabaseSchema(pool);
  await seedDatabase(db, options.rulesRepo ?? new JsonRulesRepository(), options.seedDemo ?? false);
  await syncExistingHomebrewRules(db);
  return { db, pool };
}

export async function runMigrations(databaseUrl: string): Promise<void> {
  const { pool } = await initializeDatabase(databaseUrl, {
    seedDemo: process.env.NODE_ENV !== 'production' || process.env.ENABLE_DEMO_SEED === 'true',
  });
  try {
    console.log('[db:migrate] PostgreSQL schema verified and SRD 5.2 seed synchronized.');
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('[db:migrate] DATABASE_URL is required.');
    process.exit(1);
  }
  runMigrations(url).catch((err) => {
    console.error('[db:migrate] Failed:', err);
    process.exit(1);
  });
}
