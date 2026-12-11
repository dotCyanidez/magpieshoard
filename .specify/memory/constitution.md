<!--
Sync Impact Report
- Version change: 1.4.0 → 1.5.0 (MINOR: added OOP & SOLID principles, updated team size to 3 developers, promoted Homebrew Forge into v1)
- Modified principles:
  - II. D&D 5e (2024) Rules Fidelity & Extensible Domain Engine → includes v1 Homebrew Forge alongside SRD 5.2
  - IV. 3-Layer MVVM Architecture & Contract-First REST API → explicitly mandates OOP & SOLID principles across Domain, Backend, and Frontend ViewModels/Models
- Added sections: None (updated Git Flow team size 5 → 3 developers and v1 Homebrew scope)
- Removed sections: None
- Follow-up TODOs: None
-->

# Magpies Hoard Constitution

## Core Principles

### I. Physical Dice First (NON-NEGOTIABLE)
Magpies Hoard is built exclusively for tabletop players rolling real physical dice at the table.
No digital dice roller, randomizer button, click-to-roll trigger, or automated roll log may exist
anywhere in the user interface. Every numerical display (modifiers, saving throws, skill bonuses,
attack bonuses, spell save DCs) MUST present clear, glanceable tabletop reference numbers that help
players add their physical die results effortlessly.

*Rationale*: Preserves the tactile tabletop experience and keeps the interface focused, calm, and
beginner-friendly rather than competing with virtual tabletop (VTT) simulators.

### II. D&D 5e (2024) Rules Fidelity & Extensible Domain Engine
All D&D 5e (2024 rules) character calculations — including Point Buy costs, ability score totals
and modifiers, background/origin bonuses, proficiency bonus, saving throws, skills, passive senses,
hit points, armor class, spellcasting progression, and rest recovery — MUST live in a
deterministic, framework-agnostic domain rules module.
- v1 rules content MUST cover all free-to-use D&D 5e (2024 SRD / CC-BY-4.0) content.
- Rules definitions (species, classes, subclasses, backgrounds, feats, equipment, spells, creatures)
  MUST be data-driven and source-tagged (`srd-2024` or `homebrew` with `owner_user_id`) so both
  official SRD 5.2 content and user-created **Homebrew Forge** content run through the exact same
  pure domain engine without branching/hardcoded switch statements.
- UI components MUST render derived state from the domain engine and MUST NOT duplicate rules math.

*Rationale*: Centralizing data-driven rules logic prevents calculation drift across builder,
summary, sheet, and backend validation while keeping the architecture ready for future homebrew.

### III. Visual Fidelity & Beginner-First UX (Hoard Dark Gold)
The Figma prototype `V8 — V1 Enhanced (Hoard Dark Gold)` (`Si0A5J6cAEl21sHdXAPCYc`, page `39:2`)
is the authoritative visual and interaction reference. Pages V1–V7 are archived and MUST NOT be
referenced or edited. Implementations MUST uphold these non-negotiable UX rules:
- Use the Hoard Dark Gold palette (`#12151A` canvas, `#1B2026` card surface, `#171B20` recessed
  input, `#D6AB61` gold accent, `#28241A`/`#24221C` gold wash, `#829B8A` sage, `#34393D`/`#464D54`
  borders, `#F0E9DB` primary text, `#ADB0AC` muted text) with `DM Sans` UI typography and serif
  display titles.
- Reserve gold (`#D6AB61` and gold washes) strictly for hover info, active focus, stat headers and
  large modifiers, and `★ Key Stat` badges — NEVER for static expanded accordion containers.
- Collapsible feature rows (Species, Class, Background) MUST expand seamlessly inline inside the
  list with no surrounding box or border (revealing description text and a bottom divider flush
  with collapsed rows).
- The `Level 1 ▾` selector MUST appear ONLY next to the class title on Class Detail screens and on
  the Live Character Sheet — never in the top-right header of other builder steps.
- Choice dropdowns and compact sheet stats MUST provide beginner-friendly gold hover tooltips
  explaining options and mechanics without cluttering the base layout.

*Rationale*: Ensures visual consistency across all 26 screens and lowers cognitive load for new
D&D players.

### IV. 3-Layer MVVM, OOP & SOLID Principles, and Contract-First REST API
The application MUST be structured using **Object-Oriented Programming (OOP)** and **SOLID
principles** across a strict **3-Layer MVVM** frontend paired with a clean **3-Layer** backend
REST API:
- **OOP & SOLID (NON-NEGOTIABLE)**:
  - **Single Responsibility (SRP)**: Every class (ViewModel, Service, Repository, Domain
    Calculator) and vertical-slice ticket MUST have one clear responsibility and one reason to
    change.
  - **Open/Closed (OCP)**: Domain calculators, OAuth providers (`IOAuthProviderClient`), and
    Homebrew content types MUST be extensible through interfaces and polymorphism without modifying
    core engine logic.
  - **Liskov Substitution (LSP)**: Concrete implementations (PostgreSQL Drizzle repositories vs.
    in-memory test doubles; Google OAuth vs. CI test stub) MUST be cleanly substitutable behind
    their interfaces.
  - **Interface Segregation (ISP)**: Prefer focused, role-specific interfaces (e.g.,
    `IReadRulesRepository` vs. `IWriteHomebrewRepository`) over large catch-all interfaces.
  - **Dependency Inversion (DIP)**: High-level ViewModels and Services MUST depend on abstractions
    injected via constructors — NEVER instantiating concrete HTTP clients or database repositories
    directly.
- **Frontend (3-Layer MVVM)**:
  1. **View Layer**: Thin, declarative React components responsible solely for rendering and
     forwarding user actions to the ViewModel. Views MUST NOT contain D&D rules math, direct HTTP
     calls, or persistence logic.
  2. **ViewModel Layer**: Encapsulated OOP TypeScript ViewModel classes (wrapped by thin React
     binding hooks) that expose observable UI state and commands to Views, orchestrate drafts and
     validation, and depend on injected Model interfaces. ViewModels MUST be independently
     unit-testable.
  3. **Model Layer**: Domain entities, the pure D&D 5e (2024) rules engine, and typed API/data
     client classes implementing Model interfaces.
- **Backend (3-Layer REST API)**:
  1. **Presentation / API Layer**: REST controllers, request/response DTO validation, and OpenAPI
     3 specification exposed via **Swagger UI**.
  2. **Business / Service Layer**: OOP use-case service classes (`AuthService`, `RulesService`,
     `CharacterService`, `HomebrewService`), authentication/ownership enforcement, and shared
     D&D 5e (2024) domain rules validation.
  3. **Data Access Layer**: Repository classes implementing repository interfaces over PostgreSQL
     (strict 3NF via Drizzle ORM).
- Every client–server boundary MUST be governed by explicit OpenAPI-documented REST contracts
  validated server-side. Authentication and per-user resource ownership MUST be enforced on the
  server for every saved character and homebrew read, create, update, and delete operation.

*Rationale*: Enforces textbook OOP & SOLID software architecture across 3 explicit layers, makes
every ViewModel and Service trivially unit-testable via dependency injection, and provides
self-documenting API contracts via Swagger UI.

### V. Independent-Subagent Red-Green TDD, Containerization & Simplicity (YAGNI)
All feature development MUST follow strict **Red-Green-Refactor Test-Driven Development** with
independent test authoring (NON-NEGOTIABLE):
- **RED (Independent Test Author Subagent)**: Before any feature, domain rule, ViewModel, or API
  endpoint is implemented, a separate subagent MUST author the automated tests solely from the
  specification, acceptance criteria, and contracts — without writing or tailoring tests to an
  existing implementation. The test suite MUST be executed and observed to **FAIL (Red)** before
  production code is written.
- **GREEN (Implementation)**: Production code MUST then be written to satisfy those tests until
  they **PASS (Green)**. The implementer MUST NOT weaken, delete, or alter test assertions to force
  a passing result; if a test genuinely contradicts the specification, the discrepancy MUST be
  surfaced and resolved explicitly before changing the test.
- **REFACTOR**: Clean up implementation and structure while keeping all tests green.
- **Containerized Reproducibility**: The full application stack (frontend, backend REST API with
  Swagger UI, and PostgreSQL database) MUST run reproducibly via Docker Compose.
- **Simplicity (YAGNI)**: Build the simplest solution that satisfies documented requirements;
  every abstraction or dependency MUST justify its complexity.

*Rationale*: Delegating test authoring to an independent subagent before implementation eliminates
confirmation bias and "cheating" tests, guaranteeing that tests genuinely verify the intended
behavior and D&D 5e (2024) rules.

## Technical & Architectural Constraints

- **Frontend**: React + Vite + TypeScript single-page application structured in strict 3-layer
  MVVM (`views/`, `viewmodels/`, `models/`), adhering to the Hoard Dark Gold design token system
  (`1280×840` desktop-first reference viewport).
- **Backend**: Node.js + TypeScript 3-layer REST API (Controllers/Routes + OpenAPI **Swagger UI**
  → Services/Domain → Repositories) using Express or Fastify.
- **Database**: PostgreSQL storing user accounts (with securely hashed credentials), structured
  SRD rules reference data (extensible for future homebrew), and saved characters scoped to their
  owning user.
- **Containerization**: Dockerfiles and `docker-compose.yml` orchestrating the frontend, backend
  API, and PostgreSQL database with one-command local startup.
- **Authentication & Access Flow**: Public access to Home and the Character Builder; **OAuth 2.0
  / OIDC (starting with Google, extensible to additional providers)** and email + password
  registration/login required when saving a character or viewing "My Characters", with in-progress
  builder state preserved across both modal login and OAuth redirects.
- **Security & User Data Protection**: Passwords (when used) MUST be hashed with a modern slow
  salted hashing algorithm (`scrypt`/`argon2`) and never stored or logged in plaintext; OAuth 2.0
  flows MUST use PKCE and CSRF `state` validation; OAuth tokens/secrets MUST be encrypted at rest
  or discarded after identity verification (preferring minimal PII retention); authenticated
  sessions MUST use signed `HttpOnly` cookies (or Bearer JWT in Swagger UI) validated server-side;
  users MUST only access or mutate characters they own.
- **Content & Scope Boundary (v1)**: Official Wizards of the Coast D&D 5e (2024) SRD 5.2
  (CC-BY-4.0) content + **Homebrew Forge** (private user-owned homebrew Species, Classes,
  Subclasses, Backgrounds, Items, and Feats); full 7-tab octagonal rail on the Live Character Sheet
  (`Abilities/Senses/Saves`, `Inventory`, `Spells`, `Actions`, `Feats/Traits/Proficiencies`,
  `Background`, and `Extra` inline-collapsible Creatures).

## Development Workflow & Quality Gates

- **Git Flow Branching Strategy (3-Developer Team — NON-NEGOTIABLE)**:
  All human developers and AI coding assistants MUST follow **Git Flow**:
  - `main`: Production / release-ready branch ONLY. NEVER commit directly to `main`. Receives
    merges ONLY from `release/*` or `hotfix/*` via Pull Request with passing CI and peer review,
    and is tagged with SemVer (`vX.Y.Z`).
  - `develop`: Shared integration branch for the 3-developer team (Dev 1: Character Creation,
    Dev 2: Live Sheet, Dev 3: Homebrew). NEVER commit feature work directly to `develop`. All
    vertical-slice tickets merge into `develop` via Pull Request.
  - `feature/<ticket-id>-<short-name>` (e.g., `feature/MH-101-species-selection`): Branched from
    `develop` for every single-responsibility vertical-slice ticket; merged back into `develop`
    via PR once all QA gates pass and deleted after merge.
  - `release/<version>` (e.g., `release/v1.0.0`): Branched from `develop` for release
    stabilization and QA bugfixes only (no new features); merged into BOTH `main` (tagged) and
    `develop`.
  - `hotfix/<short-name>` (e.g., `hotfix/oauth-callback`): Branched from `main` for urgent
    production fixes; merged into BOTH `main` (patch-tagged) and `develop`.
  - **AI Agent Branch Guardrail**: Before editing files or making commits, every AI assistant MUST
    verify the active branch (`git branch --show-current`). If on `main` or `develop`, it MUST
    create or switch to the proper `feature/*`, `release/*`, or `hotfix/*` branch first.
  - **Pull Request Gate**: Every PR into `develop` or `main` MUST pass all GitHub Actions CI QA
    checks and receive at least 1 peer review approval from another developer on the team.
- **Spec-Driven & Vertical-Slice Delivery**: Every feature MUST progress through Spec Kit
  (`spec.md` → `plan.md` → `epics-and-stories.md` → `tasks.md`) and be decomposed into **Epics →
  User Stories → small, single-responsibility vertical-slice tickets** spanning Backend
  (Repository → Service → REST/Swagger) through Frontend (Model → ViewModel → View).
- **Constitution Check**: Every `plan.md` MUST verify compliance with Principles I–V before
  task generation.
- **Independent-Subagent Red-Green TDD Gate**: For every vertical slice, an independent subagent
  MUST write spec-driven tests first (Vitest unit/domain/ViewModel/API integration tests and
  Playwright user-flow/visual tests) and verify the **Red** failure state before production code
  is implemented to reach **Green**.
- **Strong Quality Assurance (QA) Gate**: Every vertical slice and pull request MUST pass all
  automated QA checks locally and in **GitHub Actions CI**:
  - Strict TypeScript type-checking (`tsc --noEmit`) with zero errors.
  - ESLint + Prettier lint and formatting checks with zero warnings/errors.
  - Vitest unit tests (domain rules + ViewModels) and REST API integration tests.
  - Playwright E2E user-flow and visual verification tests (verifying Figma V8 Hoard Dark Gold
    fidelity, seamless collapsibles, hover tooltips, and strict absence of digital dice rollers).
- **API & Container Gate**: Swagger UI MUST accurately reflect all implemented REST endpoints,
  and the full stack MUST boot cleanly via Docker Compose.

## Governance

- This Constitution supersedes ad-hoc conventions and design shortcuts across the repository.
- **Amendments**: Any change to a Core Principle or Constraint requires updating this document,
  recording the rationale in a Sync Impact Report, and reviewing active specs/plans for alignment.
- **Versioning Policy**: Semantic versioning applies to this document:
  - `MAJOR`: Removal or backward-incompatible redefinition of a Core Principle.
  - `MINOR`: Addition of a new principle, constraint, or materially expanded governance section.
  - `PATCH`: Clarifications, wording improvements, or non-semantic refinements.
- **Compliance**: All implementation plans, pull requests, and exam deliverables MUST verify
  adherence to these principles; any deliberate exception MUST be documented with explicit
  justification.

**Version**: 1.5.0 | **Ratified**: 2026-12-10 | **Last Amended**: 2026-12-11
