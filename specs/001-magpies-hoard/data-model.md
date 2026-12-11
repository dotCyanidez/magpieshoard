# Data Model: Magpies Hoard (Strict 3NF Relational Schema)

**Feature**: `001-magpies-hoard` | **Date**: 2026-12-11
**Authoritative Visual ER Diagram**: Figma `KxYVZCg0kMeamkYS6hNq4x` — Frame `14:2` (`D&D 5e (2024) — Magpies Hoard 3NF ER Diagram (Extended)`, **61 Tables**, strict 1NF/2NF/3NF, Crow's Foot IE notation).

All persistent entities live in PostgreSQL 16 (managed via Drizzle ORM migrations) and are accessed strictly through the backend Data Access Layer (`apps/backend/src/repositories/`). All derived D&D 5e (2024) statistics (`maxHp`, `armorClass`, `totalScore`, `modifier`, `proficiencyBonus`, `savingThrows`, `skills`, `passiveSenses`, `spellSaveDc`, `spellAttackBonus`) are computed deterministically in `packages/domain` — **never stored as stale truth** (Constitution Principle II & strict 3NF).

---

## 1. Core Application ER Overview (Zone 1 — Strict 3NF)

```mermaid
erDiagram
    USERS ||--o{ OAUTH_ACCOUNTS : links
    USERS ||--o{ CHARACTERS : owns
    CHARACTERS ||--|| CHARACTER_BIO : has
    CHARACTERS ||--|| CHARACTER_LIVE_STATE : tracks
    CHARACTERS ||--o{ CHARACTER_ABILITY_SCORES : allocates
    CHARACTERS ||--o{ CHARACTER_CHOICES : selects
    CHARACTERS ||--o{ CHARACTER_PROFICIENCIES : gains
    CHARACTERS ||--o{ CHARACTER_LANGUAGES : knows
    CHARACTERS ||--o{ CHARACTER_FEATS : takes
    CHARACTERS ||--o{ CHARACTER_EQUIPMENT : carries
    CHARACTERS ||--o{ CHARACTER_MAGIC_ITEMS : attunes
    CHARACTERS ||--o{ CHARACTER_SPELLS : prepares
    CHARACTERS ||--o{ CHARACTER_SPELL_SLOTS : expends
    CHARACTERS ||--o{ CHARACTER_EXPENDED_FEATURES : expends
    CHARACTERS ||--o{ CHARACTER_SAVE_OVERRIDES : overrides
    CHARACTERS ||--o{ CHARACTER_CREATURES : companions

    USERS {
        uuid id PK
        varchar display_name "VARCHAR(80) NULL"
        varchar email UK "VARCHAR(255) UQ"
        varchar password_hash "VARCHAR(255) NULL (OAuth-only)"
        timestamptz created_at
        timestamptz updated_at
    }

    OAUTH_ACCOUNTS {
        uuid id PK
        uuid user_id FK "-> users (CASCADE)"
        varchar provider "UQ1 (google | extensible)"
        varchar provider_account_id "UQ1 (OIDC sub)"
        timestamptz created_at
    }

    CHARACTERS {
        uuid id PK
        uuid user_id FK "-> users (CASCADE)"
        uuid campaign_id FK "NULL -> campaigns"
        varchar name "VARCHAR(80)"
        smallint level "1..20"
        varchar species_index FK "-> species"
        varchar subspecies_index FK "NULL -> subspecies"
        varchar class_index FK "-> classes"
        varchar subclass_index FK "NULL -> subclasses"
        varchar background_index FK "-> backgrounds"
        varchar alignment_index FK "NULL -> alignments"
        timestamptz created_at
        timestamptz updated_at
    }

    CHARACTER_BIO {
        uuid character_id PK,FK "-> characters (CASCADE)"
        boolean use_alignment "DEFAULT false"
        varchar hair "VARCHAR(60) NULL"
        varchar skin "VARCHAR(60) NULL"
        varchar eyes "VARCHAR(60) NULL"
        varchar height "VARCHAR(60) NULL"
        varchar age "VARCHAR(60) NULL"
        varchar gender "VARCHAR(60) NULL"
        text backstory "NULL (max 5000)"
    }

    CHARACTER_LIVE_STATE {
        uuid character_id PK,FK "-> characters (CASCADE)"
        int current_hp ">= 0"
        int temp_hp "DEFAULT 0"
        smallint expended_hit_dice "0..20"
        smallint death_save_successes "0..3"
        smallint death_save_failures "0..3"
        int gp "DEFAULT 0"
        int sp "DEFAULT 0"
        int cp "DEFAULT 0"
        timestamptz updated_at
    }

    CHARACTER_ABILITY_SCORES {
        uuid character_id PK,FK "-> characters"
        varchar ability_score_index PK,FK "-> ability_scores"
        smallint base_score "8..15 (Point Buy)"
        smallint bonus "0..2 (2024 Background)"
        smallint other_modifier "-10..10"
        smallint override_score "NULL (1..30)"
    }

    CHARACTER_CHOICES {
        uuid id PK
        uuid character_id FK "-> characters"
        varchar source_type "UQ1 (species|class|background)"
        varchar choice_group_id "UQ1"
        varchar selected_option_id "UQ1"
    }

    CHARACTER_EXPENDED_FEATURES {
        uuid character_id PK,FK "-> characters"
        varchar feature_index PK,FK "-> features"
        smallint expended_uses "DEFAULT 0"
    }

    CHARACTER_SPELL_SLOTS {
        uuid character_id PK,FK "-> characters"
        smallint spell_level PK "1..9"
        smallint expended_slots "DEFAULT 0"
    }

    CHARACTER_SAVE_OVERRIDES {
        uuid character_id PK,FK "-> characters"
        varchar ability_score_index PK,FK "-> ability_scores"
        boolean is_proficient
    }

    CHARACTER_CREATURES {
        uuid character_id PK,FK "-> characters"
        varchar monster_index PK,FK "-> monsters"
        varchar role "wildshape|familiar|companion"
        boolean is_favorite "DEFAULT false"
    }
```

---

## 2. All 6 Zones (61 Normalized Tables — Aligned with `dnd5eapi.co/api/2024` SRD 5.2.1)

### Zone 1 — Application: Users, Campaigns & Characters (19 Tables)
- **Auth & Users:** `users` (`display_name`, nullable `password_hash` salted `scrypt`, never returned in DTOs), `oauth_accounts` (composite `UNIQUE(provider, provider_account_id)`, raw OAuth tokens discarded after verification).
- **Campaigns (Extended / Post-v1):** `campaigns`, `campaign_members`.
- **Character Core & Bio:** `characters` (strict 3NF — no stored `max_hp` or `armor_class`; every query scoped by `WHERE id = $1 AND user_id = $2`), `character_bio` (`1:1`, 6 atomic appearance columns + `use_alignment` default `false` + `backstory`).
- **Character Build & Choices:** `character_ability_scores` (`base_score 8..15`, `bonus 0..2`, `other_modifier`, `override_score NULL`; Point Buy total `<= 27`), `character_choices`, `character_proficiencies` (`has_expertise`), `character_languages`, `character_feats` (surrogate `PK id UUID` supporting `feats.repeatable = true`), `character_equipment` (`quantity`, `equipped`), `character_magic_items` (`quantity`, `attuned`, `equipped`), `character_spells` (`is_prepared`, `is_always_prepared`).
- **Character Live Play State:** `character_live_state` (`1:1`: `current_hp`, `temp_hp`, `expended_hit_dice`, `death_save_successes/failures`, atomic `gp/sp/cp`), `character_spell_slots`, `character_expended_features`, `character_save_overrides`, `character_creatures` (`role`, `is_favorite` — powers `09g-v2` Extra tab).

### Zone 2 — Character Options: Species, Classes, Backgrounds & Feats (15 Tables)
- **Entities:** `species` (`speed SMALLINT`, `size`, `lore`, `artwork_key`), `subspecies`, `traits`, `backgrounds` (`origin_lore`), `feats` (`repeatable`), `classes` (`hit_die`, `spell_slot_recovery`, `unarmored_defense_ability`, `lore`, `artwork_key`), `subclasses` (`unlock_level DEFAULT 3`), `features` (`recharge`, `max_uses`, `summary`).
- **Junctions:** `species_traits`, `subspecies_traits`, `background_ability_scores`, `background_proficiencies`, `class_saving_throws`, `class_proficiencies`, `class_key_stats` (powers multiple `★ Typical Key Stat` badges, e.g., Paladin `STR/CON/CHA`).

### Zone 3 — Equipment & Magic Items (5 Tables)
- `equipment` (`armor_type` `light|medium|heavy|shield`, `max_dex_bonus` for Medium Armor `+2` cap, `weight`, damage, mastery), `equipment_category_map`, `equipment_weapon_properties`, `equipment_pack_contents`, `magic_items` (strict 3NF — no redundant `is_variant`).

### Zone 4 — Spells (4 Tables)
- `spells`, `spell_components`, `spell_classes`, `spell_subclasses`.

### Zone 5 — Creatures: Monsters & Animals (7 Tables)
- `monsters` (strict 3NF — CR-derived `proficiency_bonus` & `xp` omitted), `monster_actions`, `monster_proficiencies`, `monster_damage_modifiers`, `monster_condition_immunities`, `monster_languages` (`→languages`), `monster_senses` (`sense_type`, `range_ft`).

### Zone 6 — Core Rules & API Lookup Tables (11 Tables)
- `ability_scores`, `skills`, `proficiencies`, `languages`, `damage_types`, `conditions`, `magic_schools`, `alignments`, `equipment_categories`, `weapon_properties`, `weapon_mastery_properties`.

### Homebrew Extensibility (`FR-019`)
All **9 core rules entity tables** (`species`, `classes`, `subclasses`, `backgrounds`, `feats`, `equipment`, `magic_items`, `spells`, `monsters`) carry:
- `source VARCHAR(20) DEFAULT 'srd-2024'` (`'srd-2024' | 'homebrew'`)
- `owner_user_id UUID NULL FK → users` (`NULL` for global SRD 5.2.1 records; reserved for future user-owned Homebrew).

---

## 3. Incremental Migration Rollout by Epic (3-Developer Parallel Lane Team)

| Epic | Tables Migrated & Seeded |
|---|---|
| **Epic 0–1 (Builder MVP)** | Zone 6 lookups + Zone 2 (`species`, `classes`, `class_key_stats`, `subclasses`, `backgrounds`, `feats`, `features`, `traits`, junctions) + Zone 3 (`equipment`) + Zone 4 (`spells`) + Zone 1 (`users`, `oauth_accounts`, `characters`, `character_bio`, `character_ability_scores`, `character_choices`, `character_proficiencies`, `character_languages`, `character_feats`, `character_equipment`, `character_spells`) |
| **Epic 3–4 (Live Sheet & Rests)** | `character_live_state`, `character_spell_slots`, `character_expended_features`, `character_save_overrides`, `character_creatures` + Zone 5 (`monsters`, `monster_actions`, `monster_languages`, `monster_senses`, etc.) |
| **Post-v1 (Extended)** | `campaigns`, `campaign_members`, `magic_items`, `character_magic_items`, and Homebrew authoring UI |

---

## 4. Derived Domain Calculations (`packages/domain` — Never Stored)

Computed deterministically from the 3NF tables:
- **Total Score**: `override_score ?? (base_score + bonus + other_modifier)`
- **Ability Modifier**: `Math.floor((totalScore - 10) / 2)`
- **Proficiency Bonus**: `Math.ceil(level / 4) + 1` (`+2`..`+6`)
- **Max HP**: Level 1 = `hit_die + conMod`; Levels 2..N = `(hit_die / 2 + 1 + conMod)` per level (min `+1`) + species/feat bonuses.
- **Armor Class (AC)**: Equipped armor (`armor_type` + `max_dex_bonus` + shield), or Unarmored Defense (`10 + DEX + CON/WIS`), else `10 + DEX`.
- **Saving Throws / Skills / Passive Senses / Spell Save DC & Attack Bonus**: Derived from modifiers + `character_proficiencies` (`has_expertise`) + `character_save_overrides`.

---

## 5. State Transitions

- **Builder Draft → Saved Character**: Anonymous `localStorage` draft (`pendingAutoSave`) → Google OAuth (+ PKCE) or Email/Password auth → `POST /api/characters` writes `characters` + `character_bio` + `character_ability_scores` + `character_choices` + `character_live_state` (`current_hp = maxHp`, `death_save_* = 0`) in one PostgreSQL transaction.
- **HP & Death Saves**: Damage reduces `temp_hp` first, then `current_hp` down to `0`; at `0` HP Death Saves activate (`0..3`); healing `> 0` caps at `maxHp` and clears Death Saves.
- **Short Rest**: Resets `character_expended_features` where `features.recharge = 'short_rest'`; resets `character_spell_slots` if `classes.spell_slot_recovery = 'short_rest'` (Warlock); spends `hitDiceSpent` with player-entered physical die total `hitDiceHealed`.
- **Long Rest**: Sets `current_hp = maxHp`, clears Death Saves, resets `expended_hit_dice = 0` (2024 rules), clears `character_spell_slots`, and resets `short_rest` & `long_rest` features.
- **Edit / Level Change**: Preserves `character_live_state`, clamping `current_hp` to `[0, newMaxHp]` and `expended_hit_dice` to `[0, newLevel]`.
