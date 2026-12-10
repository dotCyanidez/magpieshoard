# Epics, User Stories & Vertical-Slice Tickets: Magpies Hoard

**Feature**: `001-magpies-hoard` | **Architecture**: 3-Layer MVVM (Frontend) + 3-Layer REST/Swagger (Backend) + PostgreSQL + Docker
**Branching (Git Flow — 5 Developers & AI Agents)**: Every ticket below MUST be developed on its own branch created from `develop` (`feature/<ticket-id>-<short-name>`, e.g., `feature/MH-101-species-selection`) and merged back into `develop` via PR with passing CI + 1 peer review. Never commit directly to `main` or `develop`.
**QA Protocol**: Every ticket is delivered as an end-to-end **vertical slice** using **Independent-Subagent Red-Green TDD** (spec-driven tests written & verified **Red** by a separate subagent before production code is written to reach **Green**), verified by **Vitest** (unit/ViewModel/API integration) + **Playwright** (`1280×840` visual & user-flow tests) + **ESLint/Prettier/TypeScript** + **GitHub Actions CI**.

---

## Epic 0 — Walking Skeleton, Containerized Stack & QA Harness
*Goal: Boot the 3-layer monorepo in Docker Compose with Swagger UI, PostgreSQL, Hoard Dark Gold tokens, and automated CI/QA gates so every vertical slice starts on solid ground.*

| Ticket | Single Responsibility | Vertical Slice Scope | Unit & Visual/User Verification |
|---|---|---|---|
| **MH-001** | Monorepo, Docker Compose & CI QA Pipeline | `package.json` workspaces, `docker-compose.yml` (`db`, `backend`, `frontend`), strict TS, ESLint MVVM boundary rules, Prettier, Vitest, Playwright, `.github/workflows/ci.yml` | `docker compose up --build` healthy; `GET /api/health` 200; Swagger UI live at `/api/docs`; CI green |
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
| **MH-303** | US3 | **7-Tab Octagonal Rail & Deferred Tabs (Tabs 5–7)** | N/A (read-only navigation state) | `characterSheetViewModel` (`activeRailTab: 1..7`) → `OctagonalRail` (7 navigable tabs) + clean styled placeholder views for Tabs 5–7 noting planned clarification | Vitest: ViewModel tab switching across all 7 slots; Playwright: click all 7 octagonal rail tabs with zero errors & clean placeholders on Tabs 5–7 |

---

## Epic 4 — Short & Long Rest Recovery (US4 — Priority: P4)
*Goal: Automate D&D 5e (2024) Short and Long Rest recovery from the Live Sheet Rest modal without digital dice rolling.*

| Ticket | User Story | Single Responsibility | Backend Slice | Frontend MVVM Slice | Red-Green Subagent Tests |
|---|---|---|---|---|---|
| **MH-401** | US4 | **Short Rest & Long Rest Modal and Persistence** | `packages/domain/src/rules/rest.ts` → `CharacterService.applyRest` → `POST /api/characters/:id/rest` | `characterModel` → `characterSheetViewModel` (`takeShortRest`, `takeLongRest`) → `RestModal` (manual physical-die Hit Dice healing input for Short Rest) | Vitest + Supertest: Short vs Long Rest recovery rules & persistence; Playwright: damage character, spend slot, trigger Long Rest, reload & verify full recovery |

---

## Epic 5 — Full Free-to-Use SRD Catalog, Level 1–20 Scaling & Final QA (US5 — Priority: P5)
*Goal: Complete the full D&D 5e (2024 SRD) dataset, dynamic Level 1–20 scaling on Class Detail & Live Sheet, and final release QA verification.*

| Ticket | User Story | Single Responsibility | Backend Slice | Frontend MVVM Slice | Red-Green Subagent Tests |
|---|---|---|---|---|---|
| **MH-501** | US5 | **Full D&D 5e (2024 SRD) Seed & Level 1–20 Scaling** | Full SRD seed fixtures (all free species, classes, backgrounds, items, spells tagged `srd-2024`); level scaling validation on `PATCH /api/characters/:id/live-state` & `PUT /api/characters/:id` | `builderViewModel` & `characterSheetViewModel` (`setLevel(1..20)`) → `LevelSelector` (`Level 1 ▾`) on Class Detail & Live Sheet | Vitest: Level 1→5→20 proficiency bonus, HP, features, and spell slot scaling; Playwright: change level on Live Sheet, verify recalculated stats persist across reload |
| **MH-502** | Cross-Cutting | **Release QA, Swagger Contract Audit & Docker Smoke Gate** | Verify Swagger UI matches all live endpoints; full Docker Compose clean boot test | Playwright full-journey visual regression across all core V8 screens (`1280×840`) + automated zero-dice-roller DOM audit | Full CI green: `typecheck` + `lint` + `format:check` + `test:unit` + `test:integration` + `test:e2e` + `docker compose up` |
