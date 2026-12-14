import { ABILITY_KEYS } from '@magpies-hoard/domain';
import type { Pool } from 'pg';
import { JsonRulesRepository } from '../repositories/rulesRepository.js';

const ALIGNMENTS = [
  ['LG', 'Lawful Good'],
  ['NG', 'Neutral Good'],
  ['CG', 'Chaotic Good'],
  ['LN', 'Lawful Neutral'],
  ['TN', 'True Neutral'],
  ['CN', 'Chaotic Neutral'],
  ['LE', 'Lawful Evil'],
  ['NE', 'Neutral Evil'],
  ['CE', 'Chaotic Evil'],
] as const;

const ABILITY_NAMES: Record<string, string> = {
  STR: 'Strength',
  DEX: 'Dexterity',
  CON: 'Constitution',
  INT: 'Intelligence',
  WIS: 'Wisdom',
  CHA: 'Charisma',
};

/**
 * Ensures the core 3NF PostgreSQL tables and SRD 5.2 reference lookup rows exist
 * idempotently on server startup so real character saves persist cleanly in Postgres.
 */
export async function bootstrapDatabase(pool: Pool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS ability_scores (
      index VARCHAR(16) PRIMARY KEY,
      name VARCHAR(32) NOT NULL
    );

    CREATE TABLE IF NOT EXISTS alignments (
      index VARCHAR(32) PRIMARY KEY,
      name VARCHAR(48) NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email VARCHAR(255) NOT NULL UNIQUE,
      display_name VARCHAR(80),
      password_hash TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

    CREATE TABLE IF NOT EXISTS oauth_accounts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      provider VARCHAR(32) NOT NULL,
      provider_account_id VARCHAR(255) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (provider, provider_account_id)
    );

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
  `);

  for (const key of ABILITY_KEYS) {
    await pool.query(
      'INSERT INTO ability_scores (index, name) VALUES ($1, $2) ON CONFLICT (index) DO NOTHING',
      [key, ABILITY_NAMES[key] ?? key],
    );
  }

  for (const [code, name] of ALIGNMENTS) {
    await pool.query(
      'INSERT INTO alignments (index, name) VALUES ($1, $2) ON CONFLICT (index) DO NOTHING',
      [code, name],
    );
  }

  const rulesRepo = new JsonRulesRepository();
  const [speciesList, classList, bgList] = await Promise.all([
    rulesRepo.findSpecies(),
    rulesRepo.findClasses(),
    rulesRepo.findBackgrounds(),
  ]);

  for (const sp of speciesList) {
    await pool.query(
      `INSERT INTO species (index, name, size, speed, lore, artwork_key, source)
       VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (index) DO NOTHING`,
      [sp.id, sp.name, sp.size, sp.speedFt, sp.lore, sp.artworkKey, sp.source],
    );
  }

  for (const cls of classList) {
    await pool.query(
      `INSERT INTO classes (index, name, hit_die, spell_slot_recovery, unarmored_defense_ability, lore, artwork_key, source)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (index) DO NOTHING`,
      [
        cls.id,
        cls.name,
        cls.hitDie,
        cls.spellSlotRecovery,
        cls.unarmoredDefenseAbility,
        cls.lore,
        cls.artworkKey,
        cls.source,
      ],
    );
  }

  for (const bg of bgList) {
    await pool.query(
      `INSERT INTO backgrounds (index, name, origin_lore, source)
       VALUES ($1, $2, $3, $4) ON CONFLICT (index) DO NOTHING`,
      [bg.id, bg.name, bg.originLore, bg.source],
    );
  }
}
