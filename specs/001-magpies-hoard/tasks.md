---

description: "Dependency-ordered vertical-slice task list for Magpies Hoard (3-Layer MVVM + 3-Layer REST/Swagger + Independent-Subagent Red-Green TDD)"
---

# Tasks: Magpies Hoard — D&D 5e (2024) Character Creator, Live Sheet & Homebrew Forge

**Input**: Design documents from `/specs/001-magpies-hoard/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/openapi.yaml`, `epics-and-stories.md`, `.specify/memory/constitution.md` (`v1.5.0`)

**OOP & SOLID Engineering Standard (MANDATORY — Constitution Principle III)**:
- All domain calculators (`packages/domain`), backend classes (`repositories/`, `services/`, `controllers/`), and frontend ViewModels/Models MUST apply **Object-Oriented Programming (OOP)** and **SOLID** principles (SRP, OCP, LSP, ISP, DIP) with constructor-injected interfaces (`IUserRepository`, `ICharacterRepository`, `IRulesRepository`, `IHomebrewRepository`, `IOAuthProviderClient`).

**Git Flow Branching (MANDATORY — 3-Developer Parallel Lane Team & AI Agents)**:
- **Dev 1 — Character Creation** (`MH-101`–`MH-105`, `MH-202`) | **Dev 2 — Live Character Sheet** (`MH-203`, `MH-301`–`MH-303`, `MH-401`, `MH-501`) | **Dev 3 — Homebrew Forge** (`MH-601`–`MH-604`). All three collaborate on Epic 0 (`MH-001`, `MH-002`) + Auth (`MH-201`).

- **NEVER commit feature code directly to `main` or `develop`.**

- Before starting any ticket (`MH-xxx`), verify `git branch --show-current`, pull latest `develop`, and branch: `git checkout -b feature/<ticket-id>-<short-name> develop` (e.g., `feature/MH-101-species-selection`).

- Open a Pull Request into `develop` (requires passing CI + 1 peer review). Releases use `release/vX.Y.Z` → `main` + `develop`; urgent fixes use `hotfix/<name>` → `main` + `develop`.

**Tests (MANDATORY — Constitution Principle VI)**:
Every vertical slice MUST follow **Independent-Subagent Red-Green TDD**:
1. **`[TEST-SUBAGENT RED]`**: A separate subagent writes the Vitest unit/ViewModel/API integration tests and Playwright E2E/visual tests strictly from `spec.md`, `data-model.md`, and `contracts/openapi.yaml` *before* production code exists, and verifies they **FAIL (Red)**.

2. **`[GREEN]`**: Implement Backend (Repository → Service → Controller/Swagger) and Frontend MVVM (Model → ViewModel → View) to make those tests **PASS (Green)** without weakening assertions.

3. **`[QA-GATE]`**: Run `npm run typecheck && npm run lint && npm run test:unit && npm run test:integration && npm run test:e2e`.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Maps to User Stories in `spec.md` (`[US1]`–`[US6]`) and tickets in `epics-and-stories.md` (`MH-xxx`)

---

## Phase 1: Setup & QA Harness (Epic 0 — MH-001)

**Purpose**: Initialize the 3-workspace TypeScript monorepo, Docker Compose stack, strict QA tooling, and CI pipeline.

- [x] T001 Create monorepo workspace structure (`package.json`, `packages/domain/`, `apps/backend/`, `apps/frontend/`, `tsconfig.base.json`) per `plan.md`

- [x] T002 [P] Configure strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), ESLint with MVVM layer-boundary rules (forbidding `views/` from importing `models/` directly), and Prettier in `eslint.config.js` and `.prettierrc`

- [x] T003 [P] Configure Vitest (domain, backend unit/integration, frontend ViewModel) in `vitest.config.ts` and Playwright (`1280×840` viewport) in `apps/frontend/playwright.config.ts`

- [x] T004 [P] Create containerization files (`docker-compose.yml`, `apps/backend/Dockerfile`, `apps/frontend/Dockerfile`, `.env.example`) for PostgreSQL 16, Backend REST API + Swagger UI, and Frontend SPA

- [x] T005 [P] Create GitHub Actions QA workflow in `.github/workflows/ci.yml` triggered on pushes/PRs targeting `develop`, `main`, `release/*`, and `hotfix/*`, running typecheck, lint, format check, Vitest unit/integration tests, Playwright E2E tests, and Docker build validation

---

## Phase 2: Foundational Infrastructure & Hoard Dark Gold Primitives (Epic 0 — MH-001, MH-002)

**Purpose**: Blocking prerequisites required before any vertical slice begins — DB/migrations, Express + Swagger UI shell, Hoard Dark Gold CSS tokens, and shared V8 UI primitives.

**⚠️ CRITICAL**: No user story work begins until Phase 2 passes its foundation check.

- [x] T006 Initialize PostgreSQL 16 Drizzle strict-3NF schema (matching `data-model.md` & Figma ER Diagram `14:2` in `KxYVZCg0kMeamkYS6hNq4x`: `users` with `display_name` & nullable `password_hash`, `oauth_accounts` with composite `UQ1(provider, provider_account_id)`, normalized SRD 5.2.1 tables with `source` & `owner_user_id`, `class_key_stats`, `characters`, `character_bio`, `character_live_state`, `character_ability_scores`, `character_choices`, `character_expended_features`, `character_spell_slots`, `character_save_overrides`, `character_creatures`, and Zone 5/6 lookup tables) + **demo character seed (*Rowan Halstead*, Level 1 Human Paladin, Soldier)** so Dev 2 (Live Sheet) is unblocked from Day 1, in `apps/backend/src/db/schema.ts`, `apps/backend/src/db/migrate.ts`, and `apps/backend/src/db/seed/demoCharacter.ts`

- [x] T007 [P] Create Express app shell with Zod request validation middleware, centralized error handler, `GET /api/health`, and Swagger UI mounting `specs/001-magpies-hoard/contracts/openapi.yaml` at `/api/docs` in `apps/backend/src/app.ts`, `apps/backend/src/swagger/setupSwagger.ts`, and `apps/backend/src/server.ts`

- [x] T008 [P] Define shared D&D 5e (2024) domain types and Zod validation schemas (quoting exact `data-model.md` constraints: name `1..80`, level `1..20`, base ability `8..15`, Point Buy `<= 27`, `useAlignment` default `false`, backstory max `5000`) in `packages/domain/src/types/index.ts` and `packages/domain/src/schemas/index.ts`

- [x] T009 [P] Create Hoard Dark Gold design tokens (`#12151A`, `#1B2026`, `#171B20`, `#D6AB61`, `#28241A`, `#829B8A`, `#34393D`, `#F0E9DB`, `#ADB0AC`), `DM Sans` + serif typography in `apps/frontend/src/styles/tokens.css` and `apps/frontend/src/styles/global.css`, and bundle V8 artwork assets in `apps/frontend/public/assets/`

- [x] T010 [P] Create shared V8 View primitives (`GlobalNav`, `SeamlessCollapsible` with zero border/box when expanded, `GoldHoverTip`, `ApiClient`) in `apps/frontend/src/views/components/` and `apps/frontend/src/models/apiClient.ts`

- [x] T011 [TEST-SUBAGENT RED] Write foundational smoke & visual tests verifying `GET /api/health`, Swagger UI `/api/docs`, `00 — Home` V8 tokens, seamless collapsible behavior, and zero dice rollers in `apps/backend/tests/integration/health.test.ts` and `apps/frontend/tests/e2e/home.spec.ts`

- [x] T012 Implement `00 — Home` (`HomePage.tsx`) with Magpie hero art, `Create a character →`, `Explore your hoard`, and 01/02/03 cards in `apps/frontend/src/views/pages/HomePage.tsx` and verify Phase 2 tests turn GREEN

**Checkpoint**: Containerized stack, Swagger UI, DB schema, MVVM shell, and `00 — Home` are live and green.

---

## Phase 3: User Story 1 — Guided 6-Step Character Creator (Epic 1 — Priority: P1 🎯 MVP)

**Goal**: Enable any unauthenticated visitor to build a complete D&D 5e (2024 SRD) character from Home through Steps I–VI with beginner hover tooltips and deterministic rules math.

**Independent Test**: Open `00 — Home` logged out → complete Species, Class, Background (+ Story), Point Buy Abilities, Equipment, and Summary → verify all derived stats match 5e (2024) rules and zero digital dice rollers exist.

### Vertical Slice MH-101: Step I — Species Selection

- [x] T013 [P] [US1] [TEST-SUBAGENT RED] Write Vitest API integration tests for `GET /api/rules/species`, ViewModel unit tests for species selection/choices, and Playwright E2E/visual test for Species Grid → 3-column Species Detail in `apps/backend/tests/integration/rules.species.test.ts`, `apps/frontend/tests/viewmodels/builderSpecies.test.ts`, and `apps/frontend/tests/e2e/builder-species.spec.ts`

- [x] T014 [US1] Implement `rules_species` seed (`srd-2024`), `RulesRepository.findSpecies`, `RulesService.listSpecies`, and `GET /api/rules/species` in `apps/backend/src/db/seed/species.json`, `apps/backend/src/repositories/rulesRepository.ts`, `apps/backend/src/services/rulesService.ts`, and `apps/backend/src/controllers/rulesController.ts`

- [x] T015 [US1] Implement `rulesModel.getSpecies`, `builderViewModel` species state/commands, and thin MVVM views (`SpeciesGridView.tsx`, `SpeciesDetailView.tsx` with seamless collapsibles & gold hover tips) in `apps/frontend/src/models/rulesModel.ts`, `apps/frontend/src/viewmodels/builderViewModel.ts`, and `apps/frontend/src/views/pages/builder/`

### Vertical Slice MH-102: Step II — Class Selection, Starting Spells & Level Preview

- [x] T016 [P] [US1] [TEST-SUBAGENT RED] Write Vitest API integration tests for `GET /api/rules/classes` and `GET /api/rules/spells`, ViewModel tests for class/starting-spell selection & `Level 1 ▾` preview, and Playwright E2E/visual test asserting `Level 1 ▾` appears next to class title ONLY in `apps/backend/tests/integration/rules.classes.test.ts`, `apps/backend/tests/integration/rules.spells.test.ts`, `apps/frontend/tests/viewmodels/builderClass.test.ts`, and `apps/frontend/tests/e2e/builder-class.spec.ts`

- [x] T017 [US1] Implement `rules_classes` seed (`srd-2024`, 12 classes with 1 SRD subclass each, key stats, L1–20 progression) and `rules_spells` seed (`srd-2024`), `RulesRepository` (`findClasses`, `findSpells`), `RulesService`, and `GET /api/rules/classes` + `GET /api/rules/spells` in `apps/backend/src/db/seed/classes.json`, `apps/backend/src/db/seed/spells.json`, `apps/backend/src/repositories/rulesRepository.ts`, `apps/backend/src/services/rulesService.ts`, and `apps/backend/src/controllers/rulesController.ts`

- [x] T018 [US1] Implement `rulesModel` (`getClasses`, `getSpells`), `builderViewModel` class/spell/level commands (including mid-flow re-selection cleanup), and `ClassGridView.tsx` / `ClassDetailView.tsx` (`Level 1 ▾` next to class title) in `apps/frontend/src/models/rulesModel.ts`, `apps/frontend/src/viewmodels/builderViewModel.ts`, and `apps/frontend/src/views/pages/builder/`

### Vertical Slice MH-103: Step III — Background, Origin & Your Story

- [x] T019 [P] [US1] [TEST-SUBAGENT RED] Write Vitest API integration tests for `GET /api/rules/backgrounds`, ViewModel tests for `useAlignment` (default `false`), 6 appearance fields, and backstory modal, and Playwright E2E/visual test in `apps/backend/tests/integration/rules.backgrounds.test.ts`, `apps/frontend/tests/viewmodels/builderBackground.test.ts`, and `apps/frontend/tests/e2e/builder-background.spec.ts`

- [x] T020 [US1] Implement `rules_backgrounds` seed (`srd-2024` incl. Soldier), `RulesRepository.findBackgrounds`, `RulesService.listBackgrounds`, and `GET /api/rules/backgrounds` in `apps/backend/src/db/seed/backgrounds.json`, `apps/backend/src/repositories/rulesRepository.ts`, `apps/backend/src/services/rulesService.ts`, and `apps/backend/src/controllers/rulesController.ts`

- [x] T021 [US1] Implement `builderViewModel` background/story state and thin views (`BackgroundView.tsx`, `OriginLoreModal.tsx`, `StoryModal.tsx` with `Do you use alignment?` default `No` and 6 appearance inputs) in `apps/frontend/src/viewmodels/builderViewModel.ts`, `apps/frontend/src/views/pages/builder/BackgroundView.tsx`, and `apps/frontend/src/views/modals/`

### Vertical Slice MH-104: Step IV — Point Buy Abilities & Derived Breakdown

- [x] T022 [P] [US1] [TEST-SUBAGENT RED] Write Vitest domain unit tests for Point Buy (`8..15`, 27-point budget, `Override Score` precedence, modifier formula), ViewModel stepper tests, and Playwright E2E/visual test (`★ Key Stat` badges, beginner keywords, `Bonus ⓘ` hover) in `packages/domain/tests/abilities.test.ts`, `apps/frontend/tests/viewmodels/builderAbilities.test.ts`, and `apps/frontend/tests/e2e/builder-abilities.spec.ts`
- [x] T023 [US1] Implement pure domain Point Buy and ability modifier calculators in `packages/domain/src/rules/pointBuy.ts` and `packages/domain/src/rules/abilities.ts`
- [x] T024 [US1] Implement `builderViewModel` ability stepper commands and thin views (`AbilitiesView.tsx`, `AbilityStepper.tsx` with 6-row breakdown and `Bonus ⓘ` hover) in `apps/frontend/src/viewmodels/builderViewModel.ts`, `apps/frontend/src/views/pages/builder/AbilitiesView.tsx`, and `apps/frontend/src/views/components/AbilityStepper.tsx`

### Vertical Slice MH-105: Step V & VI — Equipment & Summary Review

- [x] T025 [P] [US1] [TEST-SUBAGENT RED] Write Vitest domain tests for HP/AC/saves/skills/passive senses, API integration tests for `GET /api/rules/items`, and Playwright E2E full Steps I–VI walkthrough (asserting zero dice rollers) in `packages/domain/tests/combatAndSkills.test.ts`, `apps/backend/tests/integration/rules.items.test.ts`, and `apps/frontend/tests/e2e/builder-full-flow.spec.ts`
- [x] T026 [US1] Implement pure domain combat, skills, and derived character sheet calculator in `packages/domain/src/rules/combat.ts`, `packages/domain/src/rules/skills.ts`, and `packages/domain/src/rules/deriveCharacter.ts`
- [x] T027 [US1] Implement `rules_items` seed (`srd-2024`), `GET /api/rules/items`, `EquipmentView.tsx`, and `SummaryView.tsx` (`Finish & Open Sheet →`) in `apps/backend/src/db/seed/items.json`, `apps/backend/src/controllers/rulesController.ts`, and `apps/frontend/src/views/pages/builder/`

**Checkpoint**: User Story 1 (MVP) is independently functional, visually verified against V8, and passes all Red-Green TDD QA gates.

---

## Phase 4: User Story 2 — Accounts (Google OAuth & Email/Password), Auth Gate & My Characters (Epic 2 — Priority: P2)

**Goal**: Provide Google OAuth 2.0 (+ PKCE) and email/password authentication with auto-linking (`email_verified = true`), preserve unauthenticated builder drafts across both inline login and OAuth redirects (`localStorage` + `pendingAutoSave`), and deliver the `My Characters` roster (with isolated Edit flow preserving `live_state`) and strict ownership isolation.

**Independent Test**: Build character logged out → click `Finish & Open Sheet →` → register → verify draft saved and visible in `My Characters` → log in as User B and verify `404` on User A's character.

### Vertical Slice MH-201: Google OAuth 2.0 (+ PKCE), Email/Password Auth & Session

- [x] T028 [P] [US2] [TEST-SUBAGENT RED] Write Vitest + Supertest integration tests for `/api/auth/register` (`201`, `409`, `400`), `login` (`200`, `401`), `me` (`200`, `401`), `logout` (`204`), `GET /api/auth/oauth/google` (`302` with PKCE/state) & `callback` (valid upsert `302`, invalid state `400`), password hash & OAuth token non-leakage, ViewModel tests, and Playwright auth E2E test in `apps/backend/tests/integration/auth.test.ts`, `apps/frontend/tests/viewmodels/authViewModel.test.ts`, and `apps/frontend/tests/e2e/auth.spec.ts`

- [x] T029 [US2] Implement `UserRepository` (`users` + `oauth_accounts`), injectable `OAuthProviderClient` (Google OAuth 2.0 + PKCE + test stub), `AuthService` (`crypto.scrypt` salted hashing + timing-safe compare + signed JWT cookie/Bearer), `authMiddleware`, and `AuthController` in `apps/backend/src/repositories/userRepository.ts`, `apps/backend/src/services/oauthProvider.ts`, `apps/backend/src/services/authService.ts`, `apps/backend/src/middleware/authMiddleware.ts`, and `apps/backend/src/controllers/authController.ts`

- [x] T030 [US2] Implement `authModel.ts`, `authViewModel.ts`, and `AuthModal.tsx` ("Continue with Google" OAuth button + Email/Password form, wired into `GlobalNav` and preserving builder drafts across OAuth redirects) in `apps/frontend/src/models/authModel.ts`, `apps/frontend/src/viewmodels/authViewModel.ts`, and `apps/frontend/src/views/modals/AuthModal.tsx`

### Vertical Slice MH-202: Save Builder Draft & Auth Gate Preservation

- [x] T031 [P] [US2] [TEST-SUBAGENT RED] Write Vitest + Supertest tests for `POST /api/characters` (valid creation `201`, Point Buy >27 rejection `400`, unauthenticated `401`), `draftStorageModel` unit tests, and Playwright E2E test for anonymous build → auth prompt → saved character in `apps/backend/tests/integration/characters.create.test.ts`, `apps/frontend/tests/viewmodels/draftPreservation.test.ts`, and `apps/frontend/tests/e2e/builder-auth-save.spec.ts`
- [x] T032 [US2] Implement `CharacterRepository.create`, `CharacterService.create` (validating rules via `packages/domain` and initializing `live_state`), and `POST /api/characters` in `apps/backend/src/repositories/characterRepository.ts`, `apps/backend/src/services/characterService.ts`, and `apps/backend/src/controllers/characterController.ts`
- [x] T033 [US2] Implement `draftStorageModel.ts`, `characterModel.create`, and `builderViewModel.finishAndOpenSheet` (triggering `AuthModal` when logged out and auto-saving preserved draft upon login) in `apps/frontend/src/models/draftStorageModel.ts`, `apps/frontend/src/models/characterModel.ts`, and `apps/frontend/src/viewmodels/builderViewModel.ts`

### Vertical Slice MH-203: My Characters Roster & Strict Ownership Isolation

- [ ] T034 [P] [US2] [TEST-SUBAGENT RED] Write Vitest + Supertest tests for `GET /api/characters`, `GET/PUT/DELETE /api/characters/:id` including cross-user isolation (User B receives `404`), `rosterViewModel` unit tests, and Playwright E2E/visual test for `00b` empty state (golden d20) and `00c` saved card + delete confirmation in `apps/backend/tests/integration/characters.ownership.test.ts`, `apps/frontend/tests/viewmodels/rosterViewModel.test.ts`, and `apps/frontend/tests/e2e/my-characters.spec.ts`

- [ ] T035 [US2] Implement owner-scoped `CharacterRepository` (`findByUser`, `findByIdAndUser`, `updateByIdAndUser`, `deleteByIdAndUser`), `CharacterService`, and `GET/PUT/DELETE /api/characters/:id` in `apps/backend/src/repositories/characterRepository.ts`, `apps/backend/src/services/characterService.ts`, and `apps/backend/src/controllers/characterController.ts`

- [ ] T036 [US2] Implement `rosterViewModel.ts` and `MyCharactersPage.tsx` (`00b` empty state + `00c` saved cards with Open, Edit, and Delete confirmation) in `apps/frontend/src/viewmodels/rosterViewModel.ts` and `apps/frontend/src/views/pages/MyCharactersPage.tsx`

**Checkpoint**: User Stories 1 and 2 work end-to-end with verified per-user security isolation.

---

## Phase 5: User Story 3 — Live Character Sheet for Physical Dice Play (Epic 3 — Priority: P3)

**Goal**: Deliver the Live Character Sheet with persistent HP, Death Saves, Saving Throw toggles, 4 full V8 tabs, and 7 navigable octagonal rail tabs (Tabs 5–7 as clean placeholders) with zero digital dice rollers.

**Independent Test**: Open saved character → adjust HP & Death Saves → toggle Saving Throw proficiency → switch all 7 octagonal rail tabs → reload page and confirm state persists → assert zero dice rollers.

### Vertical Slice MH-301: Live Sheet Core Tab 1 (`Abilities, Senses & Saves`), HP & Death Saves

- [ ] T037 [P] [US3] [TEST-SUBAGENT RED] Write Vitest domain/API integration tests for `PATCH /api/characters/:id/live-state` (HP bounds `0..maxHp`, Death Saves `0..3`, auto-clear Death Saves on heal, Saving Throw toggles), `characterSheetViewModel` tests, and Playwright E2E/visual test for `09 — Abilities, Senses & Saves` in `apps/backend/tests/integration/characters.livestate.test.ts`, `apps/frontend/tests/viewmodels/characterSheetCore.test.ts`, and `apps/frontend/tests/e2e/live-sheet-core.spec.ts`

- [ ] T038 [US3] Implement `CharacterService.updateLiveState` and `PATCH /api/characters/:id/live-state` in `apps/backend/src/services/characterService.ts` and `apps/backend/src/controllers/characterController.ts`

- [ ] T039 [US3] Implement `characterSheetViewModel.ts` (HP, Death Saves, Saving Throw toggles, error/retry handling) and thin views (`LiveSheetPage.tsx`, `AbilitiesSavesTab.tsx`, `CompactAbilityCard.tsx` with in-place hover tips, `HpDeathSavesBar.tsx`) in `apps/frontend/src/viewmodels/characterSheetViewModel.ts`, `apps/frontend/src/views/pages/sheet/`, and `apps/frontend/src/views/components/`

### Vertical Slice MH-302: Live Sheet Core Tabs 2–4 (`Inventory`, `Spells`, `Actions`)

- [ ] T040 [P] [US3] [TEST-SUBAGENT RED] Write Vitest domain tests for spell save DC/attack bonus, spell slot expenditure (incl. Warlock short-rest Pact Magic), equipment AC/weight recalculation, plus Playwright E2E/visual tests for `09b — Inventory`, `09c — Spells`, and `09d — Actions` (zero roll buttons) in `packages/domain/tests/spells.test.ts` and `apps/frontend/tests/e2e/live-sheet-tabs.spec.ts`

- [ ] T041 [US3] Implement pure domain spellcasting & slot recovery math (incl. Warlock Pact Magic & Unarmored Defense) in `packages/domain/src/rules/spells.ts` and `packages/domain/src/rules/combat.ts`

- [ ] T042 [US3] Implement `characterSheetViewModel` inventory/currency/weight/spell/action commands and thin views (`InventoryTab.tsx`, `SpellsTab.tsx`, `ActionsTab.tsx`) in `apps/frontend/src/viewmodels/characterSheetViewModel.ts` and `apps/frontend/src/views/pages/sheet/`

### Vertical Slice MH-303: 7-Tab Octagonal Rail & Tabs 5–7 (`Feats, Traits & Proficiencies`, `Background`, `Extra`)

- [ ] T043 [P] [US3] [TEST-SUBAGENT RED] Write Vitest ViewModel tests for 7-tab rail navigation, `character_creatures` favorite toggle (`Mark as fav` ↔ `Unmark`), and Playwright E2E/visual test clicking all 7 octagonal rail tabs (verifying `09e`, `09f`, and `09g-v2` inline-collapsible creatures) in `apps/frontend/tests/viewmodels/octagonalRail.test.ts` and `apps/frontend/tests/e2e/live-sheet-rail.spec.ts`

- [ ] T044 [US3] Implement `OctagonalRail.tsx` (all 7 navigable tabs) and Tabs 5–7 views (`FeatsTraitsTab.tsx` `09e`, `BackgroundBioTab.tsx` `09f`, `ExtraCreaturesTab.tsx` `09g-v2` with inline collapsible creature stat blocks & `Mark as fav` / `Unmark` toggle backed by `character_creatures`) in `apps/frontend/src/views/components/OctagonalRail.tsx` and `apps/frontend/src/views/pages/sheet/`

**Checkpoint**: Live Character Sheet is fully playable at the table with persistent state across reloads.

---

## Phase 6: User Story 4 — Short & Long Rest Recovery (Epic 4 — Priority: P4)

**Goal**: Enable players to trigger Short Rest and Long Rest from the Live Sheet Rest modal with accurate D&D 5e (2024) recovery and persistence.

**Independent Test**: Damage character & expend spell slot → open Rest modal → trigger Short Rest (with physical-die healing input) and Long Rest → verify full recovery and persistence across reload.

### Vertical Slice MH-401: Short Rest & Long Rest Modal and Persistence

- [ ] T045 [P] [US4] [TEST-SUBAGENT RED] Write Vitest domain unit tests for Short/Long Rest rules, Supertest API integration tests for `POST /api/characters/:id/rest`, ViewModel tests, and Playwright E2E/visual test for Rest modal (`60:68`) in `packages/domain/tests/rest.test.ts`, `apps/backend/tests/integration/characters.rest.test.ts`, `apps/frontend/tests/viewmodels/restViewModel.test.ts`, and `apps/frontend/tests/e2e/live-sheet-rest.spec.ts`

- [ ] T046 [US4] Implement pure domain rest recovery in `packages/domain/src/rules/rest.ts`, `CharacterService.applyRest`, and `POST /api/characters/:id/rest` in `apps/backend/src/services/characterService.ts` and `apps/backend/src/controllers/characterController.ts`

- [ ] T047 [US4] Implement `characterModel.applyRest`, `characterSheetViewModel` rest commands, and `RestModal.tsx` (accepting optional manual physical-die Hit Dice healing total for Short Rest, never rolling digitally) in `apps/frontend/src/models/characterModel.ts`, `apps/frontend/src/viewmodels/characterSheetViewModel.ts`, and `apps/frontend/src/views/modals/RestModal.tsx`

**Checkpoint**: Rest recovery is accurate, persistent, and physical-dice compliant.

---

## Phase 7: User Story 5 — Full Free-to-Use SRD Catalog & Level 1–20 Scaling (Epic 5 — Priority: P5)

**Goal**: Ensure all free-to-use D&D 5e (2024 SRD) species, classes, backgrounds, items, and spells are seeded (source-tagged `srd-2024` for future homebrew extensibility) and Level 1–20 scaling works seamlessly on Class Detail and the Live Sheet.

**Independent Test**: Create characters from multiple SRD options, scale level from 1 → 5 → 20 via `Level 1 ▾`, and verify proficiency bonus, HP, features, and spell slots recalculate accurately and persist.

### Vertical Slice MH-501: Full SRD Catalog Seed & Level 1–20 Scaling

- [ ] T048 [P] [US5] [TEST-SUBAGENT RED] Write Vitest domain & API integration tests for Level 1–20 scaling (proficiency bonus `+2..+6`, HP progression, unlocked features, spell slot tables) and full SRD catalog completeness (`source: "srd-2024"`), plus Playwright E2E level-change test in `packages/domain/tests/levelScaling.test.ts`, `apps/backend/tests/integration/srd.catalog.test.ts`, and `apps/frontend/tests/e2e/level-scaling.spec.ts`

- [ ] T049 [US5] Expand SRD 5.2 (CC-BY-4.0) seed fixtures to all 9 species, 12 classes (+ 1 SRD subclass each), 4 backgrounds, 17 feats, core equipment, and SRD spells with beginner hover tooltips, fallback card styling for non-featured artwork, and the mandatory CC-BY-4.0 SRD 5.2 attribution notice in the app footer and README in `apps/backend/src/db/seed/`, `apps/frontend/src/views/components/Footer.tsx`, and `README.md`

- [ ] T050 [US5] Wire `LevelSelector.tsx` (`Level 1 ▾`) on `ClassDetailView.tsx` and `LiveSheetPage.tsx` (verified absent from all other builder steps) with persistent level scaling via `PATCH /api/characters/:id/live-state` in `apps/frontend/src/views/components/LevelSelector.tsx`

---

## Phase 8: User Story 6 — Homebrew Forge (Epic 6 — Priority: P2/P3 — Dev 3 Lane)

**Goal**: Deliver private per-user Homebrew Forge matching Figma V8 (`HB-00`–`HB-07b`, `10`–`10b`), backed by the same normalized 3NF SRD tables (`source = 'homebrew'`, `owner_user_id = user.id`) and `/api/homebrew/*` REST endpoints so creations appear immediately in the owner's Character Creator while remaining invisible to other users.

**Independent Test**: Open `Homebrew` → view empty state (`HB-00`) → Hub (`HB-01`) → Pre-Craft Modal (`HB-m0`) → create a custom Feat and Species → verify persistence in `My Homebrew` (`HB-00b`), visibility in owner's Character Creator, and `404` isolation for User B.

### Vertical Slice MH-601: My Homebrew Vault (Empty/Saved), Type Hub, Pre-Craft Modal & `/api/homebrew` CRUD

- [ ] T051 [P] [US6] [TEST-SUBAGENT RED] Write Vitest + Supertest integration tests for `GET/POST /api/homebrew` and `GET/PUT/DELETE /api/homebrew/:id` (strict owner isolation `404` for User B, invalid payload `400`), `homebrewViewModel` unit tests, and Playwright E2E/visual tests for `HB-00`, `HB-00b`, `HB-01`, `HB-m0`, and `HB-06` in `apps/backend/tests/integration/homebrew.crud.test.ts`, `apps/frontend/tests/viewmodels/homebrewViewModel.test.ts`, and `apps/frontend/tests/e2e/homebrew-hub.spec.ts`

- [ ] T052 [US6] Implement `IHomebrewRepository` / `HomebrewRepository` (owner-scoped queries on SRD tables with `source = 'homebrew'`), `HomebrewService` (OOP/SOLID strategy per `HomebrewType`), and `HomebrewController` (`/api/homebrew`, `/api/homebrew/:id`) in `apps/backend/src/repositories/homebrewRepository.ts`, `apps/backend/src/services/homebrewService.ts`, and `apps/backend/src/controllers/homebrewController.ts`

- [ ] T053 [US6] Implement `homebrewModel.ts`, `homebrewViewModel.ts`, and thin MVVM views (`MyHomebrewPage.tsx` `HB-00`/`HB-00b`, `HomebrewHubPage.tsx` `HB-01`, `PreCraftModal.tsx` `HB-m0`, `HomebrewDetailPage.tsx` `HB-06`) in `apps/frontend/src/models/homebrewModel.ts`, `apps/frontend/src/viewmodels/homebrewViewModel.ts`, and `apps/frontend/src/views/pages/homebrew/`

### Vertical Slice MH-602: Shared Modular Modals + Feat & Species Creators *(Homebrew MVP)*

- [ ] T054 [P] [US6] [TEST-SUBAGENT RED] Write Vitest + Supertest tests for creating/updating/deleting Homebrew Feats and Species (including `HB-02t` Add Species Trait + modular attachments), plus Playwright E2E/visual test verifying Overview (`10b`, `HB-02b`) and immediate availability in owner's Character Creator in `apps/backend/tests/integration/homebrew.feat-species.test.ts` and `apps/frontend/tests/e2e/homebrew-feat-species.spec.ts`

- [ ] T055 [US6] Implement reusable modular modals (`PrerequisitesModal`, `ModifierModal`, `SpellAttachModal`, `CreatureAttachModal`, `OptionModal`, `ActionModal`, `LvOverrideModal`, `AddTraitModal`, `LevelScalingModal`) + `FeatCreatorPage.tsx` (`10`/`10b`) and `SpeciesCreatorPage.tsx` (`HB-02`/`HB-02t`/`HB-02b`) in `apps/frontend/src/views/modals/homebrew/` and `apps/frontend/src/views/pages/homebrew/`

### Vertical Slice MH-603: Magic Item & Background Creators

- [ ] T056 [P] [US6] [TEST-SUBAGENT RED] Write Vitest + Supertest tests and Playwright E2E/visual tests for Homebrew Magic Item (`HB-05`/`HB-05b`) and Background (`HB-07`/`HB-07b`) creation & Overview in `apps/backend/tests/integration/homebrew.item-bg.test.ts` and `apps/frontend/tests/e2e/homebrew-item-bg.spec.ts`

- [ ] T057 [US6] Implement `MagicItemCreatorPage.tsx` (`HB-05`/`HB-05b`) and `BackgroundCreatorPage.tsx` (`HB-07`/`HB-07b`) + backend type handlers in `apps/backend/src/services/homebrewService.ts` and `apps/frontend/src/views/pages/homebrew/`

### Vertical Slice MH-604: Subclass & Full Class Creators

- [ ] T058 [P] [US6] [TEST-SUBAGENT RED] Write Vitest + Supertest tests and Playwright E2E/visual tests for Homebrew Subclass (`HB-04`/`HB-04b`, linked to parent SRD class) and Full Class (`HB-03`/`HB-03b`, `class_key_stats` + L1–20 progression) in `apps/backend/tests/integration/homebrew.class-subclass.test.ts` and `apps/frontend/tests/e2e/homebrew-class-subclass.spec.ts`

- [ ] T059 [US6] Implement `SubclassCreatorPage.tsx` (`HB-04`/`HB-04b`) and `FullClassCreatorPage.tsx` (`HB-03`/`HB-03b`) + backend type handlers in `apps/backend/src/services/homebrewService.ts` and `apps/frontend/src/views/pages/homebrew/`

**Checkpoint**: Homebrew Forge is live, owner-isolated, and integrated into the Character Creator.

---

## Phase 9: Polish, Release QA & Docker Verification (MH-502)

**Purpose**: Final cross-cutting QA verification, Swagger UI contract audit, visual regression audit, and clean Docker Compose smoke validation.

- [ ] T060 [P] Audit Swagger UI (`/api/docs`) against every implemented route in `apps/backend/src/controllers/` (including `/api/homebrew/*`) and verify 100% alignment with `specs/001-magpies-hoard/contracts/openapi.yaml`

- [ ] T061 [P] Run full Playwright E2E & visual verification suite at `1280×840` across Character Creator, Live Sheet (all 7 tabs), and Homebrew Forge, including automated DOM assertion that zero dice roller controls exist anywhere in `apps/frontend/tests/e2e/no-dice-roller.spec.ts`

- [ ] T062 Run full `quickstart.md` validation (`docker compose up --build`, `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run test:unit`, `npm run test:integration`, `npm run test:e2e`) and verify GitHub Actions CI passes green

---

## Dependencies & Execution Order

### Phase Dependencies
- **Phase 1 (Setup)** → **Phase 2 (Foundational + Demo Character Seed *Rowan Halstead*)** + **Auth (`MH-201`)** — shared foundation that unblocks all 3 developer lanes simultaneously.

- **Dev 1 Lane (Character Creation)**: **Phase 3 (US1 — `MH-101`–`MH-105`)** → **Phase 4 (`MH-202` Save Draft)**.

- **Dev 2 Lane (Live Character Sheet)**: **Phase 4 (`MH-203` My Characters)** → **Phase 5 (US3 — `MH-301`–`MH-303` all 7 tabs)** → **Phase 6 (US4 — `MH-401` Rests)** → **Phase 7 (US5 — `MH-501` Full SRD & Level 1–20)** — runs in parallel with Dev 1 from Day 1 using the seeded demo character *Rowan Halstead*.

- **Dev 3 Lane (Homebrew Forge)**: **Phase 8 (US6 — `MH-601` → `MH-602` → `MH-603` → `MH-604`)** — runs in parallel with Dev 1 & Dev 2 from Day 1 against `/api/homebrew/*`.

- **Phase 9 (Polish & Release QA — `MH-502`)** → depends on all desired phases complete.

### Within Every Vertical Slice (Strict Red-Green Subagent TDD + OOP & SOLID)
1. Dispatch **Independent Test-Author Subagent** (`[TEST-SUBAGENT RED]`) → writes Vitest + Playwright tests from spec/contracts → confirm **RED**.

2. Implement Backend 3-layer (`repositories/` → `services/` → `controllers/`) using OOP classes + SOLID interfaces.

3. Implement Frontend 3-layer MVVM (`models/` → `viewmodels/` → `views/`) using OOP ViewModels + pure Views.

4. Run full slice QA gate (`typecheck`, `lint`, `Vitest`, `Playwright`) → confirm **GREEN** without weakening test assertions.

### Implementation Strategy (3-Developer Parallel Lane Team with Git Flow)
- **Initialize `develop` branch** from `main` before Epic 0 begins (`git checkout -b develop && git push -u origin develop`).

- **Shared Kickoff (Epic 0 + Auth)**: All 3 developers finish `MH-001` (incl. 61-table 3NF schema + *Rowan Halstead* demo seed), `MH-002` (Hoard Dark Gold UI + Home), and `MH-201` (Auth) and merge them into `develop`.

- **Parallel 3-Lane Execution**:
  - **Dev 1 (Character Creation):** `MH-101` → `MH-102` → `MH-103` → `MH-104` → `MH-105` → `MH-202`

  - **Dev 2 (Live Sheet):** `MH-203` → `MH-301` → `MH-302` → `MH-303` → `MH-401` → `MH-501`

  - **Dev 3 (Homebrew Forge):** `MH-601` → `MH-602` (Feat & Species MVP) → `MH-603` (Magic Item & Background) → `MH-604` (Subclass & Full Class)
  
- **Release Cut**: When ready for exam/milestone delivery, branch `release/v1.0.0` from `develop`, run `MH-502` final QA, merge into `main` (tag `v1.0.0`), and merge back into `develop`.


---

## Phase 10: Convergence

- [ ] T063 Wire private user-owned Homebrew Subclasses, Backgrounds, Magic Items, and Feats into the Character Creator alongside SRD 5.2 options (Species and Classes are already integrated) per US6/AC3, FR-019 (partial)
- [x] T064 Document `GET /api/rules/monsters` and the `hpMode` / `hpRolls` fields on character request/response schemas in `specs/001-magpies-hoard/contracts/openapi.yaml` so Swagger UI matches all implemented Express routes per T060, Constitution IV (partial)
- [ ] T065 Reconcile the implemented 31-table PostgreSQL schema + `homebrew_entries` (`jsonb`) in `apps/backend/src/db/schema.ts` with the 61-table 3NF schema decision in `plan.md` (either expand remaining normalized homebrew tables or formally record the architectural simplification) per plan: Storage, T006 (partial)
- [ ] T066 Add dedicated `apps/frontend/tests/e2e/no-dice-roller.spec.ts` and `apps/frontend/tests/e2e/level-scaling.spec.ts` specs covering full cross-screen zero-dice-roller and Level 1–20 scaling assertions per T048, T061 (missing)
- [ ] T067 Review and formally document the out-of-spec additions (`Beginner Guided Tour` in `GuidedTourOverlay.tsx` and `Manage HP` per-level rolled HP in `BuilderHpModal.tsx`) or confirm they remain in v1 scope per spec.md (unrequested)
