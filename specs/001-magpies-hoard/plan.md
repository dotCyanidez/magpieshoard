# Implementation Plan: Magpies Hoard — D&D 5e (2024) Character Creator & Live Sheet

**Branch**: `001-magpies-hoard` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-magpies-hoard/spec.md` and Constitution `v1.5.0` from `/.specify/memory/constitution.md`.

## Summary

Build **Magpies Hoard**, a desktop-first (`1280×840`) D&D 5e (2024 SRD 5.2) Character Creator, Live Character Sheet, and Homebrew Forge web application designed strictly for players rolling real physical dice at the table (zero digital dice rollers). The system uses **Object-Oriented Programming (OOP)** and **SOLID principles** across a **3-Layer MVVM** React + Vite + TypeScript frontend (`views/` → `viewmodels/` → `models/`) paired with a **3-Layer** Node.js + TypeScript REST API (`controllers/` + OpenAPI **Swagger UI** → `services/` → `repositories/` + strict-3NF PostgreSQL 16), sharing a pure framework-agnostic D&D 5e (2024) domain rules engine (`packages/domain`). Delivery is organized for a **3-developer team** working in parallel vertical-slice lanes (Dev 1: Character Creation, Dev 2: Live Sheet, Dev 3: Homebrew) using Git Flow, **independent-subagent Red-Green TDD**, and a strong automated QA gate (Vitest, Supertest, Playwright E2E/visual tests, ESLint/Prettier, strict TypeScript, Docker Compose, and GitHub Actions CI).

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode) on Node.js 22 LTS (backend/tooling) and ES2022 browser target (frontend)

**Primary Dependencies**:
- Shared Domain: `packages/domain` (pure TypeScript + `zod` schemas)
- Frontend (MVVM): React 19, Vite 6, React Router 7, CSS custom properties (Hoard Dark Gold tokens)
- Backend (3-Layer REST): Express 5, `zod`, `swagger-ui-express`, `yaml`, `drizzle-orm`, `pg`, `jsonwebtoken`, Node `crypto.scrypt`, injectable `OAuthProviderClient` (Google OAuth 2.0 + PKCE)
- Containerization: Docker + Docker Compose (`db`, `backend`, `frontend`)

**Storage**: PostgreSQL 16 (strict 3NF **61-table** relational schema per Figma ER Diagram `KxYVZCg0kMeamkYS6hNq4x` frame `14:2` and `data-model.md`: `users`, `oauth_accounts`, normalized SRD 5.2.1 rules + `source`/`owner_user_id` homebrew columns, and normalized `characters` / `character_bio` / `character_live_state` / `character_ability_scores` / `character_choices` / `character_creatures`, rolled out incrementally by Epic)

**Testing**:
- **Vitest** (domain rules unit tests, frontend ViewModel unit tests, backend service unit tests)
- **Vitest + Supertest** (backend REST API integration & ownership-isolation tests against PostgreSQL)
- **Playwright** (E2E user-flow & visual verification tests at `1280×840` viewport)
- **Static QA**: `tsc --noEmit`, ESLint (incl. MVVM layer-boundary lint rules), Prettier, GitHub Actions CI

**Target Platform**: Desktop web browsers (`1280×840` reference viewport) + Dockerized Linux containers (`linux/amd64`, `linux/arm64`)

**Project Type**: Full-stack web application (3-layer MVVM SPA + 3-layer REST API + PostgreSQL + shared domain package)

**Performance Goals**: Instantaneous UI interactions (<200ms tab switches and Point Buy recalculations); REST API p95 <150ms for local/standard deployments

**Constraints**:
- Zero digital dice rollers anywhere in UI or API (Constitution Principle I)
- Exact Figma V8 (`Si0A5J6cAEl21sHdXAPCYc`, page `39:2`) Hoard Dark Gold tokens & UX rules
- Strict 3-layer MVVM separation (Views never import Models or call `fetch` directly)
- Independent-subagent Red-Green TDD required before implementing any vertical slice

**Scale/Scope**: 26 core V8 screens/flows, full free-to-use D&D 5e (2024 SRD) catalog, Levels 1–20, 7-tab octagonal rail (4 core tabs + 3 navigable placeholder tabs), multi-user accounts with strict per-user character isolation

## Constitution Check

*GATE: Evaluated before Phase 0 research and re-verified after Phase 1 design.*

| Principle | Status | Verification |
|---|---|---|
| **I. Physical Dice First (NON-NEGOTIABLE)** | PASS | Zero roll endpoints in `contracts/openapi.yaml`; Playwright visual/E2E tests explicitly assert absence of any dice roller UI; Short Rest Hit Dice accepts player-entered physical die total only. |
| **II. D&D 5e (2024) Rules Fidelity & Extensible Domain Engine** | PASS | Single shared `packages/domain` pure TypeScript module computes all derived stats; every rules table in `data-model.md` carries `source` (`srd-2024` / `homebrew`) + nullable `owner_user_id` for future homebrew without building homebrew UI in v1. |
| **III. Visual Fidelity & Beginner-First UX (Hoard Dark Gold)** | PASS | Dedicated CSS token file mapped 1:1 to V8 hex palette + `DM Sans`/serif typography; seamless borderless collapsible component; `Level 1 ▾` restricted to Class Detail & Live Sheet; gold hover tooltip component; Playwright tests verify rules at `1280×840`. |
| **IV. 3-Layer MVVM, OOP & SOLID, Contract-First REST API** | PASS | OOP classes + SOLID (SRP, OCP, LSP, ISP, DIP) with constructor dependency injection across ViewModels, Services, Repositories, and Domain Calculators; ESLint enforces `views/` never imports `models/`; Swagger UI at `/api/docs`; server-side Zod validation & per-user `WHERE id = $1 AND user_id = $2` ownership guards for both Characters and Homebrew. |
| **V. Independent-Subagent Red-Green TDD, Containerization & YAGNI** | PASS | Every vertical slice in `tasks.md` begins with an explicit `[TEST-SUBAGENT RED]` task before implementation `[GREEN]` tasks; `docker-compose.yml` boots full stack; GitHub Actions CI enforces typecheck, lint, Vitest, and Playwright gates. |

## Project Structure

### Documentation (this feature)

```text
specs/001-magpies-hoard/
├── spec.md                  # Feature specification (technology-agnostic)
├── plan.md                  # This file (/speckit-plan output)
├── research.md              # Phase 0 architectural & tooling decisions
├── data-model.md            # Phase 1 PostgreSQL schema, domain math & state transitions
├── quickstart.md            # Phase 1 Docker & QA validation guide
├── contracts/
│   └── openapi.yaml         # Phase 1 OpenAPI 3.0.3 contract (mounted in Swagger UI)
├── checklists/
│   └── requirements.md      # Spec quality validation checklist (16/16 passed)
├── epics-and-stories.md     # Hierarchical Epics → User Stories → Vertical-Slice Tickets
└── tasks.md                 # Dependency-ordered vertical-slice task execution plan
```

### Source Code (repository root)

```text
.github/
└── workflows/
    └── ci.yml                       # GitHub Actions QA gate (typecheck, lint, Vitest, Playwright, Docker)

docker-compose.yml                   # Orchestrates db (PostgreSQL 16), backend (REST + Swagger), frontend
package.json                         # npm workspaces root + unified QA scripts

packages/
└── domain/                          # Shared pure D&D 5e (2024) Rules Engine (framework-agnostic)
    ├── src/
    │   ├── types/                   # Species, Class, Background, Item, Spell, Character, LiveState
    │   ├── schemas/                 # Zod validation contracts shared by backend & frontend
    │   ├── rules/                   # pointBuy.ts, abilities.ts, combat.ts, skills.ts, spells.ts, rest.ts
    │   └── index.ts
    └── tests/                       # Vitest unit tests (written by independent test subagent)

apps/
├── backend/                         # 3-Layer Node.js + TypeScript REST API
│   ├── Dockerfile
│   ├── src/
│   │   ├── controllers/             # Layer 1 (Presentation/API): Express route handlers + DTO parsing
│   │   ├── middleware/              # authMiddleware.ts, errorHandler.ts, validateRequest.ts
│   │   ├── swagger/                 # Loads contracts/openapi.yaml → mounts /api/docs
│   │   ├── services/                # Layer 2 (Business/Service): AuthService, RulesService, CharacterService
│   │   ├── repositories/            # Layer 3 (Data Access): UserRepo, RulesRepo, CharacterRepo (Drizzle)
│   │   ├── db/                      # schema.ts, migrations/, seed/ (D&D 5e 2024 SRD JSON fixtures)
│   │   ├── app.ts
│   │   └── server.ts
│   └── tests/
│       ├── unit/                    # Service unit tests (mocked repositories)
│       └── integration/             # Supertest REST API + ownership isolation + Swagger contract tests
│
└── frontend/                        # 3-Layer MVVM React + Vite + TypeScript SPA
    ├── Dockerfile
    ├── public/
    │   └── assets/                  # Exported Figma V8 illustrations (logo, hero_magpie, species/class art)
    ├── src/
    │   ├── styles/                  # tokens.css (Hoard Dark Gold), typography.css, global.css
    │   ├── models/                  # Layer 3 (Model): apiClient.ts, authModel.ts, rulesModel.ts,
    │   │                            #   characterModel.ts, draftStorageModel.ts
    │   ├── viewmodels/              # Layer 2 (ViewModel): authViewModel.ts, rosterViewModel.ts,
    │   │                            #   builderViewModel.ts, characterSheetViewModel.ts + thin React hooks
    │   ├── views/                   # Layer 1 (View): thin declarative React components (NO fetch/rules math)
    │   │   ├── components/          # GlobalNav, SeamlessCollapsible, GoldHoverTip, AbilityStepper, OctagonalRail
    │   │   ├── modals/              # AuthModal, StoryModal, OriginLoreModal, RestModal
    │   │   └── pages/               # HomePage, MyCharactersPage, BuilderPage (Steps I–VI), LiveSheetPage (Tabs 1–7)
    │   ├── App.tsx
    │   └── main.tsx
    └── tests/
        ├── viewmodels/              # Vitest unit tests for every ViewModel (injected mock models)
        └── e2e/                     # Playwright user-flow & visual verification tests (1280×840)
```

**Structure Decision**: Selected a 3-workspace monorepo (`packages/domain`, `apps/backend`, `apps/frontend`) to enforce strict 3-layer MVVM on the frontend, strict 3-layer REST architecture on the backend, and single-source-of-truth D&D 5e (2024) rules in `packages/domain`.

## Figma V8 26-Screen Visual Reference Manifest (`Si0A5J6cAEl21sHdXAPCYc`, page `39:2`)

All Playwright visual checks (`T052`) map directly to these 26 V8 screens (plus Story & Rest modals):
1. `00 — Home` (`56:2`)
2. `00b — My Characters` empty (`56:3`)
3. `00c — My Characters (Saved)` (`60:2`)
4. `01 — Species Grid` (`39:3`)
5–10. 6 Featured Species Detail views (`39:85` Human, `66:281` Elf, `66:423` Orc, `66:553` Dwarf, `66:683` Tiefling, `66:817` Dragonborn; plus 3 additional SRD 5.2 species with fallback art: Gnome, Goliath, Halfling)
11. `03 — Class Grid` (`39:167`)
12–17. 6 Featured Class Detail views (`39:255` Paladin, `66:955` Fighter, `66:1093` Wizard, `66:1231` Rogue, `66:1371` Cleric, `66:1507` Ranger; plus 6 additional SRD 5.2 classes with fallback art: Barbarian, Bard, Druid, Monk, Sorcerer, Warlock)
18. `05 — Background (Soldier)` (`39:337` + `StoryModal` `160:543` + `Toggle/UseAlignment` `160:572`)
19. `06 — Abilities` (`39:415`)
20. `07 — Equipment` (`39:515`)
21. `08 — Summary (Final Review)` (`39:578`)
22–25. 4 Core Live Character Sheet Tabs: `09 — Abilities, Senses & Saves` (`39:662`), `09b — Inventory` (`60:82`), `09c — Spells` (`60:312`), `09d — Actions` (`60:537`)
26. `Rest Modal` (`60:68`) + 7-tab octagonal rail (Tabs 5–7 labeled `Features`, `Bio & Story`, `Notes` as clean deferred placeholders until clarified)

## Complexity Tracking

No Constitution violations — every layer and package directly serves Constitution Principles I–V (3-Layer MVVM, 3-Layer REST + Swagger UI, shared pure domain rules, Docker reproducibility, and independent-subagent Red-Green TDD).
