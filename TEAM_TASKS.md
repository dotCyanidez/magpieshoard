# Magpies Hoard — Team Task Guide (5-Developer Student Handbook)

Welcome to **Magpies Hoard** — our D&D 5e (2024 rules) Character Creator & Live Character Sheet web app!

This guide translates our technical Spec Kit (`specs/001-magpies-hoard/`) into a clear, step-by-step **ticket board** written for our 5-person student team. Every ticket is a **vertical slice** — meaning one ticket builds a complete working feature from **Database → Backend API → Frontend UI** so you can actually click through it and test it end-to-end.

---

## 1. The 5 Golden Rules (Read Before Coding!)

1. **Physical Dice Only (No Dice Roller!):** Magpies Hoard is for players rolling *real physical dice* at the table. Never add a "Roll" button, randomizer, or dice log anywhere.
2. **3-Layer Architecture Everywhere:**
   - **Frontend (3-Layer MVVM):**
     - `views/` — React UI only. **No math, no `fetch()` calls.**
     - `viewmodels/` — State, button actions, and form logic (easy to unit test without a browser!).
     - `models/` — API calls + local draft storage + shared D&D rules from `packages/domain`.
   - **Backend (3-Layer REST API):**
     - `controllers/` — HTTP routes, request validation, and **Swagger UI** (`/api/docs`).
     - `services/` — Business logic, auth/ownership checks, and D&D rules validation.
     - `repositories/` — PostgreSQL database queries (Drizzle ORM).
   - **Shared Rules (`packages/domain`):** All D&D 5e (2024) math lives in one pure TypeScript folder so Frontend and Backend always get the exact same numbers.
3. **Git Flow (Never Push to `main` or `develop`!):**
   - `main` = final exam/release code only.
   - `develop` = shared team integration branch.
   - Every ticket gets its own branch from `develop`:
     ```bash
     git checkout develop
     git pull origin develop
     git checkout -b feature/MH-101-species-selection
     ```
   - When done, open a **Pull Request → `develop`** (needs green CI + **1 teammate review**).
4. **Red-Green TDD (Tests First — No Cheating!):**
   - **RED:** Before writing feature code (or using an AI agent), have a **separate test subagent** write the tests strictly from the ticket & OpenAPI spec — and run them to confirm they **FAIL (Red)**.
   - **GREEN:** Write the feature code until those tests **PASS (Green)**. Never delete or weaken tests just to make them pass!
   - **REFACTOR:** Clean up your code while keeping all tests green.
5. **Visual Source of Truth:** Always match **Figma V8 (`Hoard Dark Gold`)** (`Si0A5J6cAEl21sHdXAPCYc`, page `39:2`). Never look at V1–V7.

---

## 2. How Our 5-Developer Team Splits the Work

```text
Phase 1 & 2 (Everyone together or 2 devs):
  [MH-001] Monorepo, Docker, Swagger, CI  ──▶  [MH-002] Hoard Dark Gold UI & Home
                                                      │
         ┌──────────────┬──────────────┬──────────────┼──────────────┐
         ▼              ▼              ▼              ▼              ▼
      Dev 1          Dev 2          Dev 3          Dev 4          Dev 5
   [MH-101]       [MH-102]       [MH-103]       [MH-104]       [MH-201]
    Species     Class+Spells   Background &    Point Buy       Google OAuth
   (Step I)       (Step II)    Story (III)     Abilities (IV)  & Email Auth
```

Once **Epic 0 (`MH-001` & `MH-002`)** is merged into `develop`, all 5 developers can work in parallel on separate `feature/MH-xxx-*` branches without stepping on each other's toes!

---

## 3. Definition of Done (Checklist Before Opening a PR)

Before you open a Pull Request into `develop`, run these commands and make sure every single one passes:

- [ ] `npm run typecheck` — Strict TypeScript passes with 0 errors
- [ ] `npm run lint` — ESLint (including MVVM layer rules) & Prettier pass
- [ ] `npm run test:unit` — Domain rules & ViewModel unit tests pass (Vitest)
- [ ] `npm run test:integration` — Backend REST API tests pass (Vitest + Supertest)
- [ ] `npm run test:e2e` — Visual & user-flow browser tests pass at `1280×840` (Playwright)
- [ ] **Swagger UI** (`/api/docs`) accurately shows any new/updated endpoints
- [ ] **No digital dice roller** exists anywhere in your changes

---

## 4. The Ticket Board (Epics → Vertical-Slice Tickets)

### Epic 0 — Project Foundation & Walking Skeleton *(Do This First!)*

#### Ticket `MH-001` — Monorepo, Docker Compose, Swagger UI & CI Pipeline
- **Branch:** `feature/MH-001-setup-and-qa`
- **What you're building:** The empty but running skeleton of the whole app so every teammate can boot Postgres, Backend + Swagger UI, and Frontend with one command (`docker compose up --build`).
- **Tasks (`T001`–`T007`):**
  - Set up `npm workspaces`: `packages/domain`, `apps/backend`, `apps/frontend`.
  - Configure strict TypeScript, ESLint (forbidding `views/` from importing `models/`), Prettier, Vitest, and Playwright (`1280×840`).
  - Create PostgreSQL Drizzle schema (`users`, `oauth_accounts`, `rules_*` with `source: 'srd-2024'` for future homebrew, `characters`).
  - Boot Express 5 with `GET /api/health` and Swagger UI at `/api/docs` loading `specs/001-magpies-hoard/contracts/openapi.yaml`.
  - Add `.github/workflows/ci.yml` running all QA checks on PRs to `develop` and `main`.
- **How to verify:** Run `docker compose up --build` → open `http://localhost:3001/api/docs` and `http://localhost:3001/api/health`.

#### Ticket `MH-002` — Hoard Dark Gold Design System & Home Screen
- **Branch:** `feature/MH-002-design-system-home`
- **What you're building:** Our shared visual theme and the landing page (`00 — Home`) so every builder step looks cohesive from day 1.
- **Tasks (`T008`–`T012`):**
  - Create `styles/tokens.css` with exact V8 Hoard Dark Gold colors (`#12151A`, `#1B2026`, `#171B20`, `#D6AB61`, `#28241A`, `#829B8A`, `#34393D`, `#F0E9DB`, `#ADB0AC`) and `DM Sans` + serif display fonts.
  - Build reusable View primitives: `GlobalNav`, `SeamlessCollapsible` (no border/box when expanded!), and `GoldHoverTip`.
  - Build `HomePage.tsx` (`00 — Home`) with the Magpie hero art and `Create a character →`.
- **Tests:** Independent test subagent writes health + `HomePage` Playwright visual test (`1280×840`, zero dice rollers).

---

### Epic 1 — Guided 6-Step Character Creator *(MVP — Works Without Login!)*

#### Ticket `MH-101` — Step I: Species Selection
- **Branch:** `feature/MH-101-species-selection`
- **What you're building:** The Species Grid (`01`) and 3-column Species Detail view (seamless collapsible Species Features | choice dropdowns with gold hover tips | Lore + `Continue to Class →`).
- **Backend:** Seed SRD 5.2 species (`rules_species`) → `RulesRepository` → `RulesService` → `GET /api/rules/species`.
- **Frontend MVVM:** `rulesModel.getSpecies()` → `builderViewModel` species state → `SpeciesGridView` & `SpeciesDetailView`.
- **Tests (Red → Green):** API returns typed `SpeciesDto[]` (`srd-2024`); ViewModel updates choices; Playwright clicks Home → Species Grid → Species Detail and checks hover tips & seamless collapsibles.

#### Ticket `MH-102` — Step II: Class Selection, Starting Spells & Level Preview
- **Branch:** `feature/MH-102-class-and-spells`
- **What you're building:** The Class Grid (`03`) and 3-column Class Detail view with **`Level 1 ▾` placed ONLY next to the class name** (never in the top-right header of other steps!) plus starting spell choices.
- **Backend:** Seed SRD 5.2 classes (12 classes + 1 SRD subclass each) & spells (`rules_classes`, `rules_spells`) → `GET /api/rules/classes`, `GET /api/rules/spells`.
- **Frontend MVVM:** `rulesModel` → `builderViewModel` class/level/spell state (auto-cleaning invalid choices if the player switches class mid-flow) → `ClassGridView` & `ClassDetailView`.
- **Tests (Red → Green):** API tests for classes & spells; Playwright confirms `Level 1 ▾` is next to the class title and absent on other builder steps.

#### Ticket `MH-103` — Step III: Background, Character Name & Your Story
- **Branch:** `feature/MH-103-background-and-story`
- **What you're building:** Background selection (`05`, SRD 5.2: *Acolyte, Criminal, Sage, Soldier*), Origin lore popup, **Character Name input** (`1..80` chars), `Do you use alignment?` toggle (**defaults to `No`**, hiding alignment until toggled `Yes`), 6 appearance fields (`Hair`, `Skin`, `Eyes`, `Height`, `Age`, `Gender`), and `Tell us your story ↗` modal.
- **Backend:** Seed SRD 5.2 backgrounds (`rules_backgrounds`) → `GET /api/rules/backgrounds`.
- **Frontend MVVM:** `builderViewModel` background & story state → `BackgroundView`, `OriginLoreModal`, `StoryModal`.
- **Tests (Red → Green):** ViewModel verifies `useAlignment` defaults to `false`; Playwright toggles alignment `No → Yes`, fills name + appearance, and saves backstory in the modal.

#### Ticket `MH-104` — Step IV: Point Buy Abilities & Derived Breakdown
- **Branch:** `feature/MH-104-point-buy-abilities`
- **What you're building:** The 6 interactive `+ / −` Point Buy Ability cards (`06`, Base `8..15`, 27-point budget), gold stat headers & large modifiers, updated beginner keywords (`Athletics · Melee`, `Initiative · Stealth`, `Scaling HP · Endurance`, `Arcane knowledge · Investigation`, `Perception · Survival`, `Performance · Silvered tongue`), **`★ Typical Key Stat`** badges, and the 6-row breakdown with hoverable `Bonus ⓘ` and `Override Score`.
- **Shared Domain (`packages/domain`):** Write pure `pointBuy.ts` & `abilities.ts` (cost table, modifier formula `floor((score - 10) / 2)`, override precedence).
- **Frontend MVVM:** `builderViewModel` stepper commands → `AbilitiesView` & `AbilityStepper`.
- **Tests (Red → Green):** Vitest unit tests for every Point Buy edge case (8–15 bounds, 27-point cap, override score); Playwright checks `★ Typical Key Stat` badges and `Bonus ⓘ` hover.

#### Ticket `MH-105` — Steps V & VI: Equipment & Final Summary
- **Branch:** `feature/MH-105-equipment-and-summary`
- **What you're building:** Step V Equipment (`07`) and Step VI Summary (`08`) with editable character name, full derived combat stats (HP, AC, Saves, Skills, Passive Senses), and `Finish & Open Sheet →`.
- **Shared Domain (`packages/domain`):** Pure `combat.ts`, `skills.ts`, and `deriveCharacter.ts`.
- **Backend:** Seed SRD 5.2 equipment (`rules_items`) → `GET /api/rules/items`.
- **Frontend MVVM:** `EquipmentView` & `SummaryView`.
- **Tests (Red → Green):** Vitest checks HP/AC/Saves/Skills math; Playwright walks all 6 steps logged out and asserts 0 digital dice rollers.

---

### Epic 2 — Login (Google OAuth & Email/Password) & "My Characters"

#### Ticket `MH-201` — Google OAuth 2.0 (+ PKCE) & Email/Password Auth
- **Branch:** `feature/MH-201-oauth-and-auth`
- **What you're building:** Secure user accounts supporting both **Continue with Google (OAuth 2.0 + PKCE)** and **Email + Password** (`crypto.scrypt` salted hashing, signed `HttpOnly` JWT cookie `mh_session`, auto-linking Google when `email_verified = true`, and a mockable `OAuthProviderClient` so CI tests run without real Google keys).
- **Backend:** `UserRepository` (`users` + `oauth_accounts`) → `AuthService` + `OAuthProviderClient` → `AuthController` (`register`, `login`, `logout`, `me`, `oauth/:provider`, `callback`).
- **Frontend MVVM:** `authModel` → `authViewModel` → `AuthModal` in `GlobalNav`.
- **Tests (Red → Green):** Supertest checks `201/200/400/401/409`, PKCE/state verification, password hash never returned, raw OAuth tokens never stored; Playwright tests login + reload persistence + logout.

#### Ticket `MH-202` — Save Builder Draft & Auth Gate Preservation
- **Branch:** `feature/MH-202-save-draft-auth-gate`
- **What you're building:** When a logged-out user clicks `Finish & Open Sheet →`, they are prompted to sign in (Google or Email/Password) and their **entire builder draft is preserved in `localStorage` (`pendingAutoSave`)** — even across a Google OAuth redirect — then saved automatically to PostgreSQL and opened in the Live Sheet!
- **Backend:** `CharacterRepository.create` → `CharacterService.create` (re-validates Point Buy & SRD rules server-side) → `POST /api/characters`.
- **Frontend MVVM:** `draftStorageModel` + `characterModel.create` → `builderViewModel.finishAndOpenSheet()`.
- **Tests (Red → Green):** Supertest rejects invalid Point Buy (`400`) and unauthenticated saves (`401`); Playwright builds logged out → signs in → verifies draft saved intact.

#### Ticket `MH-203` — My Characters Roster, Edit Flow & Ownership Security
- **Branch:** `feature/MH-203-my-characters-roster`
- **What you're building:** The `My Characters` page showing the playful empty state (`00b`: *"Oh no! It looks like a rogue snuck past our guards and stole your hoard!"*) or saved character cards (`00c`) with **Open**, **Edit** (reopens 6-step builder pre-filled without overwriting a separate draft, preserving `live_state`), and **Delete** (with confirmation).
- **Backend:** Owner-scoped `CharacterRepository` (`WHERE id = $1 AND user_id = $2`) → `GET /api/characters`, `GET/PUT/DELETE /api/characters/:id`.
- **Frontend MVVM:** `rosterViewModel` → `MyCharactersPage`.
- **Tests (Red → Green):** Supertest proves User B gets `404` when trying to view/edit/delete User A's character; Playwright tests empty state, saved card, and delete confirmation.

---

### Epic 3 — Live Character Sheet for Physical Dice Play

#### Ticket `MH-301` — Live Sheet Tab 1 (`Abilities, Senses & Saves`), HP & Death Saves
- **Branch:** `feature/MH-301-live-sheet-core`
- **What you're building:** The permanent left panel (portrait, HP bar `current / max`, clickable Death Saves `○○○ / ○○○`, AC/Init/Speed/Prof, 6 compact ability cards with in-place hover tooltips) + Tab 1 center panel (interactive Saving Throw proficiency toggles, Passive Senses, and the **vertically scrollable 18-skill table**).
- **Backend:** `PATCH /api/characters/:id/live-state` using `PartialLiveStateDto` (HP bounds `0..maxHp`, Death Saves auto-clear on heal).
- **Frontend MVVM:** `characterSheetViewModel` → `LiveSheetPage`, `AbilitiesSavesTab`, `HpDeathSavesBar`, `CompactAbilityCard`.
- **Tests (Red → Green):** Supertest verifies partial live-state updates & reload persistence; Playwright edits HP, clicks Death Saves, scrolls all 18 skills, and verifies 0 dice rollers.

#### Ticket `MH-302` — Live Sheet Tabs 2–4 (`Inventory`, `Spells`, `Actions`)
- **Branch:** `feature/MH-302-live-sheet-tabs`
- **What you're building:**
  - **Inventory (`09b`):** Clearly split **`Equipped:`** (gold checkboxes + `GP · SP · CP` coin purse) vs **`Backpack:`** (`Manage backpack` button + carried items + weight).
  - **Spells (`09c`):** Spellcasting stats + `Manage spells` + level filter pills (`All`, `Cantrips`, `Lv 1`, `Lv 2`) + spells grouped by level with right-aligned visual **Spell Slot pips**.
  - **Actions (`09d`):** Clearly split **`Actions:`** (`1 Action per round`) vs **`Bonus Actions:`** (`1 Bonus Action per round`) + Origin Feat card — strictly tabletop reference, zero roll buttons.
- **Shared Domain:** `spells.ts` (Spell Save DC, Spell Attack Bonus, Warlock Short Rest Pact Magic) + `combat.ts` (AC updates on equip, Unarmored Defense).
- **Frontend MVVM:** `characterSheetViewModel` → `InventoryTab`, `SpellsTab`, `ActionsTab`.
- **Tests (Red → Green):** Vitest checks AC/spell slot math; Playwright verifies tab switching (<200ms) and zero roll buttons.

#### Ticket `MH-303` — 7-Tab Octagonal Rail & Tabs 5–7 (`Feats`, `Background`, `Extra`)
- **Branch:** `feature/MH-303-octagonal-rail-tabs`
- **What you're building:** All 7 navigable tabs on the far-right octagonal rail, wiring Tabs 1–4 plus Tabs 5–7 (`Feats, Traits & Proficiencies` seamless list + proficiencies, `Background` Character Bio + Your Story, and `Extra` Your Creatures with inline-collapsible stat blocks + `Mark as fav` / `Unmark` toggle — or clean placeholders if scoped incrementally).
- **Frontend MVVM:** `characterSheetViewModel` (`activeRailTab: 1..7`) → `OctagonalRail` + Tab 5–7 views.
- **Tests (Red → Green):** ViewModel unit test for all 7 rail slots; Playwright clicks all 7 tabs with 0 errors.

---

### Epic 4 — Short & Long Rest Recovery

#### Ticket `MH-401` — Short Rest & Long Rest Modal
- **Branch:** `feature/MH-401-rest-recovery`
- **What you're building:** Clicking `Rest` on the Live Sheet opens `RestModal`:
  - **Short Rest:** Resets short-rest features (and Warlock Pact Magic slots); optionally spends Hit Dice using a **player-entered physical die total** (never rolled digitally!).
  - **Long Rest:** Restores `currentHp = maxHp`, clears Death Saves, resets **all** `expendedHitDice` (2024 rules!), resets all spell slots, and resets short/long-rest features.
- **Backend:** Pure `packages/domain/src/rules/rest.ts` → `CharacterService.applyRest` → `POST /api/characters/:id/rest`.
- **Frontend MVVM:** `characterModel.applyRest` → `characterSheetViewModel` → `RestModal`.
- **Tests (Red → Green):** Vitest + Supertest verify exact 2024 Short/Long Rest math; Playwright damages character, spends slot, triggers Long Rest, reloads, and verifies full recovery.

---

### Epic 5 — Complete SRD 5.2 Catalog, Level 1–20 Scaling & Final QA

#### Ticket `MH-501` — Full WotC SRD 5.2 Catalog & Level 1–20 Scaling
- **Branch:** `feature/MH-501-srd-catalog-and-leveling`
- **What you're building:** Complete free-to-use **Wizards of the Coast SRD 5.2 (CC-BY-4.0)** seed data (**9 Species**, **12 Classes + 1 SRD Subclass each**, **4 Backgrounds**, **17 Feats**, core equipment, SRD spells — all tagged `srd-2024`), working `Level 1 ▾` scaling (Levels `1..20`) on Class Detail & Live Sheet, and the mandatory **CC-BY-4.0 attribution notice** in the app footer and `README.md`.
- **Tests (Red → Green):** Vitest checks Level 1 → 5 → 20 proficiency bonus (`+2..+6`), HP, features, and spell slots; Playwright changes level on Live Sheet and confirms persistence across reload.

#### Ticket `MH-502` — Release QA, Swagger Audit & Docker Smoke Gate
- **Branch:** `release/v1.0.0` (cut from `develop` → merged into `main` & `develop`, tagged `v1.0.0`)
- **What you're building:** Final pre-exam quality pass:
  - Audit Swagger UI (`/api/docs`) against every backend route.
  - Run full Playwright visual & zero-dice-roller DOM audit across all screens at `1280×840`.
  - Clean `docker compose up --build` smoke test + green GitHub Actions CI.

---

## 5. Quick Reference Links (Full Spec Kit)
- Project Rules & Architecture: [constitution.md](.specify/memory/constitution.md)
- Detailed Requirements: [spec.md](specs/001-magpies-hoard/spec.md)
- Database & D&D Math: [data-model.md](specs/001-magpies-hoard/data-model.md)
- REST API / Swagger Contract: [openapi.yaml](specs/001-magpies-hoard/contracts/openapi.yaml)
- Granular Task Checklist (`T001`–`T053`): [tasks.md](specs/001-magpies-hoard/tasks.md)
