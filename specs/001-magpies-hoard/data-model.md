# Data Model: Magpies Hoard

**Feature**: `001-magpies-hoard` | **Date**: 2026-12-10

All persistent entities live in PostgreSQL and are accessed strictly through the backend Data Access Layer (`repositories/`). Domain types and validation schemas are defined in `packages/domain` and shared across backend and frontend.

---

## 1. Entity Relationship Overview

```mermaid
erDiagram
    USERS ||--o{ OAUTH_ACCOUNTS : linked_to
    USERS ||--o{ CHARACTERS : owns
    RULES_SPECIES ||--o{ CHARACTERS : selected_by
    RULES_CLASSES ||--o{ CHARACTERS : selected_by
    RULES_BACKGROUNDS ||--o{ CHARACTERS : selected_by

    USERS {
        uuid id PK
        varchar email UK
        varchar password_hash "nullable (OAuth-only users)"
        varchar display_name
        timestamptz created_at
        timestamptz updated_at
    }

    OAUTH_ACCOUNTS {
        uuid id PK
        uuid user_id FK "NOT NULL, CASCADE DELETE"
        varchar provider "google | extensible"
        varchar provider_account_id
        timestamptz created_at
    }

    RULES_SPECIES {
        varchar id PK
        varchar name
        varchar source "srd-2024 | homebrew"
        uuid owner_user_id FK "nullable (null for SRD)"
        int speed_ft "e.g. 30"
        varchar size
        text lore
        varchar artwork_key "nullable"
        jsonb features
        jsonb choices
    }

    RULES_CLASSES {
        varchar id PK
        varchar name
        varchar source "srd-2024 | homebrew"
        uuid owner_user_id FK "nullable (null for SRD)"
        int hit_die "6|8|10|12"
        jsonb key_stats "e.g. ['STR','CON','CHA']"
        jsonb saving_throw_proficiencies
        varchar spellcasting_ability "nullable"
        varchar spell_slot_recovery "long_rest | short_rest (Warlock) | none"
        varchar unarmored_defense_ability "nullable (CON for Barbarian, WIS for Monk)"
        text lore
        varchar artwork_key "nullable"
        jsonb features_by_level
        jsonb subclasses "1 SRD 5.2 subclass per class at L3+"
        jsonb choices
        jsonb starting_equipment_options
    }

    RULES_BACKGROUNDS {
        varchar id PK
        varchar name
        varchar source "srd-2024 | homebrew"
        uuid owner_user_id FK "nullable (null for SRD)"
        varchar origin_feat_name
        text origin_lore
        jsonb features
        jsonb ability_bonus_options
        jsonb skill_proficiencies
        jsonb tool_or_gaming_options
        jsonb equipment_options
    }

    RULES_ITEMS {
        varchar id PK
        varchar name
        varchar category "weapon|armor|shield|gear|pack|tool"
        varchar source "srd-2024 | homebrew"
        uuid owner_user_id FK "nullable"
        jsonb properties "damage, ac, weight, cost, mastery, tooltip"
    }

    RULES_SPELLS {
        varchar id PK
        varchar name
        int level "0..9"
        varchar school
        varchar casting_time
        varchar range
        varchar duration
        varchar components
        jsonb class_ids
        text description
        varchar source "srd-2024 | homebrew"
        uuid owner_user_id FK "nullable"
    }

    CHARACTERS {
        uuid id PK
        uuid user_id FK "NOT NULL, CASCADE DELETE"
        varchar name "1..80 chars"
        varchar species_id FK
        varchar class_id FK
        int level "1..20"
        varchar background_id FK
        jsonb choices "species/class/background dropdown selections"
        jsonb ability_scores "base(8..15), bonuses, otherMod, override"
        jsonb story "useAlignment(bool), alignment, hair, skin, eyes, height, age, gender, backstory"
        jsonb equipment "selected items, equipped flags, quantities"
        jsonb spells "prepared/known spell IDs"
        jsonb live_state "currentHp, tempHp, deathSaves, expendedSlots, expendedFeatures, saveProfOverrides"
        timestamptz created_at
        timestamptz updated_at
    }
```

---

## 2. Entity Specifications & Validation Rules

### 2.1 `User` (`users`) & `OAuthAccount` (`oauth_accounts`)
- `users`:
  - `id`: UUID v4 primary key.
  - `email`: Required, normalized lowercase, valid email format, max 255 chars, unique constraint.
  - `password_hash`: Nullable salted `scrypt` hash (`null` for OAuth-only users; required when registering via email/password); never returned in any DTO or API response.
  - `display_name`: Optional string, max 80 chars.
  - `created_at` / `updated_at`: UTC timestamps.
- `oauth_accounts`:
  - `id`: UUID v4 primary key.
  - `user_id`: Required UUID FK → `users.id` (`ON DELETE CASCADE`).
  - `provider`: Enum/string (`'google'`, extensible for future providers such as `'github'` or `'discord'`).
  - `provider_account_id`: External subject identifier (`sub` from OIDC ID token); unique composite constraint `(provider, provider_account_id)`.
  - Raw third-party OAuth access/refresh tokens are **not stored** (discarded after identity verification to minimize sensitive data at rest).

### 2.2 `Rules Reference Entities` (`rules_species`, `rules_classes`, `rules_backgrounds`, `rules_items`, `rules_spells`)
- **Homebrew Extensibility (`FR-019`)**: Every rules table includes:
  - `source`: Enum (`'srd-2024'`, `'homebrew'`), defaulting to `'srd-2024'`.
  - `owner_user_id`: Nullable UUID FK to `users.id` (`NULL` for global SRD entries; reserved for future user-owned homebrew entries).
  - v1 seeds and serves `'srd-2024'` entries only; no homebrew creation endpoints exist in v1.
- Each feature/choice item in JSONB includes a beginner-friendly `tooltip` and `summary` string for the V8 gold hover tips.

### 2.3 `Character` (`characters`)
- `id`: UUID v4 primary key.
- `user_id`: Required UUID FK → `users.id` (`ON DELETE CASCADE`). Every repository query for a single character MUST scope by `WHERE id = $1 AND user_id = $2`.
- `name`: Required, trimmed string, length `1..80`.
- `species_id`, `class_id`, `background_id`: Required references to valid rules entries.
- `level`: Required integer, range `1..20` (default `1`).
- `ability_scores` (JSONB validated by Zod):
  - Six stats: `STR`, `DEX`, `CON`, `INT`, `WIS`, `CHA`.
  - Per stat:
    - `base`: Integer `8..15`. Total Point Buy cost across all 6 stats MUST be `<= 27` (costs: `8→0, 9→1, 10→2, 11→3, 12→4, 13→5, 14→7, 15→9`).
    - `bonus`: Integer `0..2` (background/origin bonus allocation under 2024 rules: `+2/+1` or `+1/+1/+1` across the background's allowed abilities, summing to `<= 3`).
    - `otherModifier`: Integer `-10..10` (default `0`, e.g., ASI or feat adjustments).
    - `overrideScore`: Nullable integer `1..30` (default `null`).
- `story` (JSONB):
  - `useAlignment`: Boolean, **default `false`** (`FR-010`).
  - `alignment`: Nullable enum (`LG|NG|CG|LN|TN|CN|LE|NE|CE`), cleared/ignored when `useAlignment` is `false`.
  - Appearance fields: `hair`, `skin`, `eyes`, `height`, `age`, `gender` (each optional string, max 60 chars).
  - `backstory`: Optional text, max 5000 chars.
- `equipment` (JSONB array):
  - Items with `{ itemId, name, quantity (int >= 1), equipped (bool), category, weightLb (number >= 0) }`.
- `currency` (embedded in `live_state` or `equipment` summary): `{ gp: int >= 0, sp: int >= 0, cp: int >= 0 }` (default `{ gp: 0, sp: 0, cp: 0 }`).
- `spells` (JSONB):
  - `{ knownSpellIds: string[], preparedSpellIds: string[] }`.
- `live_state` (JSONB):
  - `currentHp`: Integer `0..maxHp`.
  - `tempHp`: Integer `>= 0` (default `0`).
  - `expendedHitDice`: Integer `0..level` (default `0`; decremented/spent during Short Rest, fully reset to `0` on Long Rest per 2024 rules).
  - `deathSaves`: `{ successes: 0..3, failures: 0..3 }`.
  - `expendedSpellSlots`: Record of spell level (`1..9`) → expended count (`0..maxSlotsForLevel`).
  - `expendedFeatures`: Record of `featureId` → expended uses (`0..maxUses`).
  - `savingThrowProficiencyOverrides`: Record of ability (`STR|DEX|CON|INT|WIS|CHA`) → boolean (interactive toggles on Live Sheet).
  - `currency`: `{ gp: int >= 0, sp: int >= 0, cp: int >= 0 }`.

---

## 3. Derived Domain Calculations (`packages/domain` — never stored as stale truth)

Computed deterministically from `Character` + `Rules Reference Entities`:
- **Total Score**: `overrideScore ?? (base + bonus + otherModifier)`
- **Ability Modifier**: `Math.floor((totalScore - 10) / 2)`
- **Proficiency Bonus**: `Math.ceil(level / 4) + 1` (`+2` at L1–4, `+3` at L5–8, `+4` at L9–12, `+5` at L13–16, `+6` at L17–20)
- **Max HP**: Level 1 = `hitDie + conMod`; Levels 2..N = `(hitDie / 2 + 1 + conMod)` per level (minimum `+1` per level) + species bonuses (e.g., Dwarf Dwarven Toughness `+1/level`).
- **Armor Class (AC)**: Derived from equipped armor/shield + DEX modifier (respecting light/medium/heavy armor caps), or class Unarmored Defense (`10 + DEX + CON` for Barbarian, `10 + DEX + WIS` for Monk) when unarmored, otherwise `10 + DEX`.
- **Total Carried Weight**: Sum of `item.weightLb * item.quantity` across `equipment`.
- **Saving Throws**: `abilityMod + (isProficient ? proficiencyBonus : 0)`
- **Skills (18 D&D 5e skills)**: `governingAbilityMod + (isProficient ? proficiencyBonus : 0) + (hasExpertise ? proficiencyBonus : 0)`
- **Passive Perception / Investigation / Insight**: `10 + skillBonus`
- **Spell Save DC / Spell Attack Bonus**: `8 + profBonus + spellMod` / `profBonus + spellMod`

---

## 4. State Transitions

### 4.1 Builder Draft → Saved Character
1. **Anonymous Draft** (stored locally in browser storage via `draftStorageModel`): user progresses through Steps I–VI without an account.
2. **Auth Gate**: On `Finish & Open Sheet →`, if unauthenticated, user signs up or logs in; draft remains intact in storage.
3. **Persisted Character**: Draft is submitted to `POST /api/characters`, validated against D&D 5e (2024) rules, saved to PostgreSQL with initialized `live_state` (`currentHp = maxHp`, `deathSaves = {0, 0}`), local draft cleared, and user navigated to Live Character Sheet.

### 4.2 Live Sheet HP & Death Saves
- **Damage**: Reduces `tempHp` first, then `currentHp` down to minimum `0`.
- **At 0 HP**: Death Saves (`○○○ / ○○○`) become active; 3 successes → `Stabilized`, 3 failures → `Dead`.
- **Healing (`> 0`)**: Increases `currentHp` up to `maxHp` and automatically resets `deathSaves` to `{ successes: 0, failures: 0 }`.

### 4.3 Short Rest & Long Rest
- **Short Rest**: Resets all features tagged `recharge: "short_rest"`; if class has `spell_slot_recovery = "short_rest"` (Warlock Pact Magic), resets `expendedSpellSlots` to `0`; optionally spends `hitDiceSpent` (up to `level - expendedHitDice`) with player-entered physical die total `hitDiceHealed` (never rolled digitally!) to heal `currentHp` up to `maxHp`.
- **Long Rest**: Sets `currentHp = maxHp`, resets `deathSaves` to `{0, 0}`, resets `expendedHitDice` to `0` (per 2024 rules: all Hit Dice recover on Long Rest), resets all `expendedSpellSlots` to `0`, and resets all features tagged `short_rest` or `long_rest`.

### 4.4 Level Change & Edit Preservation
- On `PUT /api/characters/:id` or `PATCH /api/characters/:id/live-state` (`level` change), existing `live_state` is preserved and `currentHp` is clamped to `[0, newMaxHp]` (and `expendedHitDice` clamped to `[0, newLevel]`).
