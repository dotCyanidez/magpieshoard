# Epics, User Stories & Vertical-Slice Tickets: Magpies Hoard

**Feature**: `001-magpies-hoard` | **Architecture**: OOP & SOLID + 3-Layer MVVM (Frontend) + 3-Layer REST/Swagger (Backend) + PostgreSQL 16 (3NF) + Docker
**Branching (Git Flow — 3-Developer Parallel Lane Team & AI Agents)**:
- **Dev 1 — Character Creation** (Home, Steps I–VI, Save Draft)
- **Dev 2 — Live Character Sheet** (`My Characters`, all 7 Live Sheet tabs, Rests, Level 1–20 — unblocked from Day 1 via seeded demo character *Rowan Halstead* in `MH-001`)
- **Dev 3 — Homebrew Forge** (`My Homebrew`, Hub, Pre-Craft Modal, Shared Modals, Creators & Overviews)
- Every ticket below MUST be developed on its own branch created from `develop` (`feature/<ticket-id>-<short-name>`, e.g., `feature/MH-101-species-selection`) and merged back into `develop` via PR with passing CI + 1 peer review. Never commit directly to `main` or `develop`.
**QA Protocol**: Every ticket is delivered as an end-to-end **vertical slice** following **OOP & SOLID principles** (SRP, OCP, LSP, ISP, DIP) and **Independent-Subagent Red-Green TDD** (spec-driven tests written & verified **Red** by a separate subagent before production code is written to reach **Green**), verified by **Vitest** (unit/ViewModel/API integration) + **Playwright** (`1280×840` visual & user-flow tests) + **ESLint/Prettier/TypeScript** + **GitHub Actions CI**.

---

## Epic 0 — Walking Skeleton, Containerized Stack & QA Harness *(Shared Foundation)*
*Goal: Boot the 3-layer monorepo in Docker Compose with Swagger UI, strict-3NF PostgreSQL 16, demo character seed (Rowan Halstead) to unblock Dev 2 immediately, Hoard Dark Gold tokens, and automated CI/QA gates.*

| Ticket | Single Responsibility | Vertical Slice Scope | Unit & Visual/User Verification |
|---|---|---|---|
| **MH-001** | Monorepo, Docker Compose, 3NF DB + Demo Seed & CI QA Pipeline | `package.json` workspaces, `docker-compose.yml` (`db`, `backend`, `frontend`), 61-table strict-3NF Drizzle schema + demo character seed (*Rowan Halstead*), strict TS, ESLint MVVM boundary rules, Prettier, Vitest, Playwright, `.github/workflows/ci.yml` | `docker compose up --build` healthy; `GET /api/health` 200; Swagger UI live at `/api/docs`; demo character seeded; CI green |
| **MH-002** | Hoard Dark Gold Design System & Core UI Primitives | `styles/tokens.css`, `GlobalNav`, `SeamlessCollapsible`, `GoldHoverTip`, Figma V8 artwork assets, `00 — Home` view | Playwright visual test at `1280×840` verifying palette tokens, Home hero, seamless collapsible (no border/box), and zero dice rollers |

---

## Epic 1 — Guided 6-Step Character Creator (US1 — Priority: P1 🎯 MVP)
*Goal: Allow any visitor (no login required) to build a complete D&D 5e (2024 SRD) character from Home through Summary with beginner tooltips and deterministic rules math.*

| Ticket | User Story | Single Responsibility | Backend Slice | Frontend MVVM Slice | Red-Green Subagent Tests |
|---|---|---|---|---|---|
| **MH-101** | US1 | **Step I — Species Selection** | `rules_species` table + seed (`srd-2024`) → `RulesRepo` → `RulesService` → `GET /api/rules/species` | `rulesModel` → `builderViewModel` (species state/choices) → `SpeciesGridView` & `SpeciesDetailView` (3-col, seamless collapsibles, gold hover tips) | Vitest: `RulesService`, `GET /api/rules/species`, `builderViewModel` species choice; Playwright: Home → Species Grid → Species Detail visual & tooltip test |
| **MH-102** | US1 | **Step II — Class Selection, Starting Spells & Level Preview** | `rules_classes` (12 classes + 1 SRD subclass each) + `rules_spells` seed (`srd-2024`) → `GET /api/rules/classes`, `GET /api/rules/spells` | `rulesModel` → `builderViewModel` (class, starting spells & preview level) → `ClassGridView` & `ClassDetailView` (`Level 1 ▾` next to class title ONLY) | Vitest: class progression, key stats & spells; Playwright: Class Grid → Class Detail verifying `Level 1 ▾` placement and absence on other steps |
| **MH-103** | US1 | **Step III — Background, Origin & Your Story** | `rules_backgrounds` table + seed (`srd-2024`) → `GET /api/rules/backgrounds` | `builderViewModel` (background choices, `useAlignment` default `false`, 6 appearance fields, backstory) → `BackgroundView`, `OriginLoreModal`, `StoryModal` | Vitest: alignment toggle default `false` & story state; Playwright: Origin lore popup, `Do you use alignment?` Yes/No toggle, `Tell us your story ↗` modal |
| **MH-104** | US1 | **Step IV — Point Buy Abilities & Derived Breakdown** | `packages/domain` (`pointBuy.ts`, `abilities.ts`) validated on backend | `builderViewModel` (6 steppers 8–15, 27-pt budget, override) → `AbilitiesView` & `AbilityStepper` (gold headers/mods, keywords, `★ Key Stat` badges, 6-row breakdown with `Bonus ⓘ` hover) | Vitest: Point Buy cost table (8–15, max 27), modifier rounding, override precedence; Playwright: stepper increment/decrement, budget cap, `★ Key Stat` & `Bonus ⓘ` tooltip visual test |
| **MH-105** | US1 | **Step V & VI — Equipment & Summary Review** | `rules_items` table + seed (`srd-2024`) → `GET /api/rules/items`; `packages/domain` (`combat.ts`, `skills.ts`) | `builderViewModel` (equipment selection + full derived summary) → `EquipmentView` & `SummaryView` (`Finish & Open Sheet →`) | Vitest: HP/AC/saves/skills math & equipment totals; Playwright: full unauthenticated Steps I–VI walkthrough & zero dice roller assertion |

---

## Epic 2 — Accounts (Google OAuth & Email/Password), Auth Gate & Personal Hoard ("My Characters") (US2 — Priority: P2)
*Goal: Provide Google OAuth 2.0 + PKCE and email/password authentication with compliant salted password hashing & minimal PII retention, preserve anonymous builder drafts across both inline login and OAuth redirects, and enforce strict per-user character ownership.*

| Ticket | User Story | Single Responsibility | Backend Slice | Frontend MVVM Slice | Red-Green Subagent Tests |
|---|---|---|---|---|---|
| **MH-201** | US2 | **Google OAuth 2.0 (+ PKCE), Email/Password Auth & Session** | `users` (nullable `password_hash`) + `oauth_accounts` tables → `UserRepo` → `AuthService` (`scrypt` + PKCE/state OAuth provider interface + JWT cookie/Bearer) → `register`, `login`, `logout`, `me`, `GET /api/auth/oauth/:provider`, `callback` | `authModel` → `authViewModel` → `AuthModal` ("Continue with Google" + Email/Password tabs, accessible from GlobalNav & auth gate) | Vitest + Supertest: OAuth PKCE/state validation, Google callback upsert, register/login/me/401/409, password hash & raw OAuth token non-leakage; Playwright: OAuth & email sign-in, reload persistence, logout |
| **MH-202** | US2 | **Save Builder Draft & Auth Gate Preservation** | `characters` table → `CharacterRepo` (scoped by `user_id`) → `CharacterService` (rules validation) → `POST /api/characters` | `draftStorageModel` + `characterModel` → `builderViewModel` (`finishAndSave`) → seamless auth prompt on `Finish & Open Sheet →` | Vitest + Supertest: valid/invalid Point Buy rejection (`400`), character creation (`201`); Playwright: build logged out → click Finish → sign up → draft saved & opens Live Sheet |
| **MH-203** | US2 | **My Characters Roster (Empty, Saved, Edit, Delete & Ownership Isolation)** | `GET /api/characters`, `GET/PUT/DELETE /api/characters/:id` with strict `user_id` ownership check | `characterModel` → `rosterViewModel` → `MyCharactersPage` (`00b` golden d20 empty state & `00c` saved cards + delete confirmation) | Vitest + Supertest: User B accessing/deleting User A's character returns `404`; Playwright: empty state → saved card → delete flow |

---

## Epic 3 — Live Character Sheet for Physical Dice Play (US3 — Priority: P3)
*Goal: Deliver the calm, glanceable 4-tab + 7-rail Live Character Sheet with persistent HP, Death Saves, Saving Throw toggles, and strict absence of digital dice rollers.*

| Ticket | User Story | Single Responsibility | Backend Slice | Frontend MVVM Slice | Red-Green Subagent Tests |
|---|---|---|---|---|---|
| **MH-301** | US3 | **Live Sheet Core Tab 1 (`Abilities, Senses & Saves`), HP & Death Saves** | `PATCH /api/characters/:id/live-state` (HP bounds, Death Saves auto-clear on heal, Save proficiency toggles) | `characterModel` → `characterSheetViewModel` → `LiveSheetPage`, `AbilitiesSavesTab`, `HpDeathSavesBar`, `CompactAbilityCard` (in-place hover tips) | Vitest + Supertest: HP damage/heal/0-HP Death Saves/save toggle persistence; Playwright: HP edit, Death Save circles, reload persistence, zero dice rollers |
| **MH-302** | US3 | **Live Sheet Core Tabs 2–4 (`Inventory`, `Spells`, `Actions`)** | `rules_spells` table + seed (`srd-2024`) → `GET /api/rules/spells`; live-state updates for equipped gear & spell slots | `characterSheetViewModel` (equip toggle, slot tracking, derived attack/spell bonuses) → `InventoryTab`, `SpellsTab`, `ActionsTab` | Vitest: AC update on equip, spell save DC/attack bonus, slot expenditure; Playwright: switching tabs <200ms, tabletop attack/spell displays without roll buttons |
| **MH-303** | US3 | **7-Tab Octagonal Rail & Tabs 5–7 (`Feats, Traits & Proficiencies`, `Background`, `Extra`)** | `character_creatures` favorite toggle (`Mark as fav` ↔ `Unmark`) via `PATCH /api/characters/:id/live-state` | `characterSheetViewModel` (`activeRailTab: 1..7`) → `OctagonalRail`, `FeatsTraitsTab` (`09e`), `BackgroundBioTab` (`09f`), `ExtraCreaturesTab` (`09g-v2` inline collapsible creatures) | Vitest: ViewModel 7-tab switching & favorite toggle; Playwright: click all 7 octagonal rail tabs, expand/collapse creatures & toggle favorite |

---

## Epic 4 — Short & Long Rest Recovery (US4 — Priority: P4 — Dev 2 Lane)
*Goal: Automate D&D 5e (2024) Short and Long Rest recovery from the Live Sheet Rest modal without digital dice rolling.*

| Ticket | User Story | Single Responsibility | Backend Slice | Frontend MVVM Slice | Red-Green Subagent Tests |
|---|---|---|---|---|---|
| **MH-401** | US4 | **Short Rest & Long Rest Modal and Persistence** | `packages/domain/src/rules/rest.ts` → `CharacterService.applyRest` → `POST /api/characters/:id/rest` | `characterModel` → `characterSheetViewModel` (`takeShortRest`, `takeLongRest`) → `RestModal` (manual physical-die Hit Dice healing input for Short Rest) | Vitest + Supertest: Short vs Long Rest recovery rules & persistence; Playwright: damage character, spend slot, trigger Long Rest, reload & verify full recovery |

---

## Epic 5 — Full Free-to-Use SRD Catalog & Level 1–20 Scaling (US5 — Priority: P5)
*Goal: Complete the full D&D 5e (2024 SRD) dataset and dynamic Level 1–20 scaling on Class Detail & Live Sheet.*

| Ticket | User Story | Single Responsibility | Backend Slice | Frontend MVVM Slice | Red-Green Subagent Tests |
|---|---|---|---|---|---|
| **MH-501** | US5 | **Full D&D 5e (2024 SRD) Seed & Level 1–20 Scaling** | Full SRD seed fixtures (9 species, 12 classes + 1 SRD subclass each, 4 backgrounds, 17 feats, items, spells tagged `srd-2024`); level scaling validation on `PATCH /api/characters/:id/live-state` & `PUT /api/characters/:id` | `builderViewModel` & `characterSheetViewModel` (`setLevel(1..20)`) → `LevelSelector` (`Level 1 ▾`) on Class Detail & Live Sheet | Vitest: Level 1→5→20 proficiency bonus, HP, features, and spell slot scaling; Playwright: change level on Live Sheet, verify recalculated stats persist across reload |

---

## Epic 6 — Homebrew Forge (US6 — Priority: P2/P3 — Dev 3 Lane)
*Goal: Deliver private per-user Homebrew creation matching Figma V8 (`HB-00`–`HB-07b`, `10`–`10b`), using the same normalized 3NF SRD tables (`source = 'homebrew'`, `owner_user_id = user.id`) so creations are immediately usable in the owner's Character Creator.*

| Ticket | User Story | Single Responsibility | Backend Slice | Frontend MVVM Slice | Red-Green Subagent Tests |
|---|---|---|---|---|---|
| **MH-601** | US6 | **My Homebrew Vault (Empty/Saved), Type Hub, Pre-Craft Modal & `/api/homebrew` CRUD** | `IHomebrewRepository` / `HomebrewRepository` (owner-scoped) → `HomebrewService` (OOP/SOLID strategy per type) → `HomebrewController` (`GET/POST /api/homebrew`, `GET/PUT/DELETE /api/homebrew/:id`) | `homebrewModel` → `homebrewViewModel` → `MyHomebrewPage` (`HB-00` empty & `HB-00b` saved), `HomebrewHubPage` (`HB-01` 3×2 grid), `PreCraftModal` (`HB-m0`), `HomebrewDetailPage` (`HB-06`) | Vitest + Supertest: owner-scoped CRUD, User B gets `404`, invalid payload `400`; Playwright: empty state → Hub → Pre-Craft modal → saved vault |
| **MH-602** | US6 | **Shared Modular Modals + Feat & Species Creators** *(Homebrew MVP)* | Validation & persistence for `homebrew` Feats (`feats` + modifiers/options/spells/actions/creatures) & Species (`species` + traits + `HB-02t` Add Species Trait) | `homebrewViewModel` → reusable modal components (`Prerequisites`, `Modifier`, `Spell`, `Creature`, `Option`, `Action`, `LvOverride`, `AddTrait`, `LevelScaling`) + `FeatCreatorPage` (`10`/`10b`) & `SpeciesCreatorPage` (`HB-02`/`HB-02t`/`HB-02b`) | Vitest: Zod validation + ViewModel state; Playwright: create custom Feat & Species → verify Overview & appearance in owner's Character Creator |
| **MH-603** | US6 | **Magic Item & Background Creators** | Validation & persistence for `homebrew` Magic Items (`items` + rarity/attunement/charges/modifiers) & Backgrounds (`backgrounds` + skills/tools/origin feat/equipment) | `homebrewViewModel` → `MagicItemCreatorPage` (`HB-05`/`HB-05b`) & `BackgroundCreatorPage` (`HB-07`/`HB-07b`) | Vitest + Supertest: create/edit/delete Magic Item & Background; Playwright: full creation flow + Overview verification |
| **MH-604** | US6 | **Subclass & Full Class Creators** | Validation & persistence for `homebrew` Subclasses (`subclasses` linked to parent SRD class) & Full Classes (`classes` + `class_key_stats` + L1–20 progression) | `homebrewViewModel` → `SubclassCreatorPage` (`HB-04`/`HB-04b`) & `FullClassCreatorPage` (`HB-03`/`HB-03b`) | Vitest + Supertest: progression & key-stat validation; Playwright: create Subclass & Full Class + Overview verification |

---

## Release QA — Cross-Cutting Final Gate (All 3 Developers)

| Ticket | User Story | Single Responsibility | Backend Slice | Frontend MVVM Slice | Red-Green Subagent Tests |
|---|---|---|---|---|---|
| **MH-502** | Cross-Cutting | **Release QA, Swagger Contract Audit & Docker Smoke Gate** | Verify Swagger UI matches all live endpoints (incl. `/api/homebrew/*`); full Docker Compose clean boot test | Playwright full-journey visual regression across Character Creator, Live Sheet (7 tabs), and Homebrew Forge (`1280×840`) + automated zero-dice-roller DOM audit | Full CI green: `typecheck` + `lint` + `format:check` + `test:unit` + `test:integration` + `test:e2e` + `docker compose up` |
