# Independent Blind Subagent Interpretation — Magpies Hoard Spec Kit

**Created**: 2026-12-10
**Reviewer**: Independent `research` subagent (`5e295dee-4c08-4a85-84bc-2040b02e90be`) — read ONLY the Spec Kit files (no chat history, no `expected-outcome.md`).

---

## Section 1: What the Subagent Understood This Spec Kit Will Build

### 1. Product, Target Users, and Non-Negotiable Constraints
- **Product**: **Magpies Hoard**, a desktop-first (`1280×840`) D&D 5e (2024 rules) Character Creator and Live Character Sheet web application.
- **Target Users**: New and returning tabletop D&D players (beginner-first UX) rolling **real physical dice** at the table.
- **Non-Negotiable Constraints**:
  - **Physical Dice First**: Zero digital dice rollers, click-to-roll buttons, randomizer triggers, or roll logs anywhere in the UI or API. Short Rest Hit Dice healing accepts only a player-entered physical die roll total.
  - **Deterministic, Centralized Rules Engine**: All D&D 5e (2024) math lives in `packages/domain` — never duplicated in React Views.
  - **Single-Class, Desktop-First v1**: Levels 1–20 single class (no multiclassing); desktop-first (`1280×840`).
  - **Strict Per-User Ownership**: Saved characters strictly isolated to owning user (`404` on cross-user access).

### 2. UI/UX Design System & User Flows (v1 vs. Deferred)
- **Visual Reference**: Figma `V8 — V1 Enhanced (Hoard Dark Gold)` (`Si0A5J6cAEl21sHdXAPCYc`, page `39:2`); V1–V7 archived/forbidden.
- **Tokens & Rules**: Hoard Dark Gold palette + `DM Sans` / serif display titles; gold strictly for hover info, active focus, stat headers/large modifiers, and `★ Key Stat` badges (never static expanded accordions); seamless borderless inline collapsible features; `Level 1 ▾` only next to class title on Class Detail and on Live Sheet; gold hover tooltips.
- **Flows**: Public Home (`00 — Home`) → 6-step guided Builder (Species, Class, Background + Origin lore + alignment toggle default `No` + 6 appearance fields + Story modal, Point Buy Abilities 8–15 + 6-row breakdown + `Bonus ⓘ`, Equipment, Summary) → Auth Gate preserving draft across both inline login and Google OAuth redirects → `My Characters` (`00b` empty / `00c` saved) → Live Character Sheet (HP, Death Saves, Saving Throw toggles, `Level 1 ▾`, Short/Long Rest modal, 7-tab octagonal rail with 4 core tabs + 3 navigable placeholder tabs).
- **Explicitly Deferred**: Octagonal rail Tabs 5–7 content, homebrew authoring UI, multiclassing, mobile/tablet layouts, email verification, password-reset emails.

### 3. D&D Rules Content Scope & Future Extensibility
- All free-to-use D&D 5e (2024 SRD / CC-BY-4.0) content across Species, Classes (L1–20), Backgrounds/Origins, Features, Equipment/Items, and Spells; data-driven PostgreSQL tables with `source` (`'srd-2024' | 'homebrew'`) and nullable `owner_user_id` for future homebrew.

### 4. Authentication, Security & Data Protection
- **Google OAuth 2.0 / OIDC + PKCE & CSRF `state`** (injectable `OAuthProviderClient` for deterministic CI stubbing; raw provider tokens discarded after identity verification) + **Email/Password** (`crypto.scrypt` with random 16-byte salt + `crypto.timingSafeEqual`).
- Signed `HttpOnly`, `SameSite=Lax` JWT session cookie (`mh_session`) + Bearer JWT for Swagger UI; server-side `WHERE id = $1 AND user_id = $2` ownership guards.

### 5. Software Architecture, Tech Stack, Database, API/Swagger & Containerization
- `npm workspaces` monorepo: `packages/domain`, `apps/frontend` (**3-Layer MVVM**: `views/` → `viewmodels/` → `models/`, ESLint-enforced), `apps/backend` (**3-Layer REST API**: `controllers/` + Swagger UI `/api/docs` → `services/` → `repositories/` + Drizzle + PostgreSQL 16), orchestrated via `docker-compose.yml`.

### 6. Delivery Methodology & QA/TDD Workflow
- Vertical-slice delivery (Epics 0–5 → User Stories US1–US5 → single-responsibility tickets `MH-001`–`MH-502`, tasks `T001`–`T053`).
- Mandatory **Independent-Subagent Red-Green TDD** (`[TEST-SUBAGENT RED]` → `[GREEN]` → QA Gate: `tsc --noEmit`, ESLint/Prettier, Vitest, Supertest, Playwright `1280×840`, Swagger audit, Docker Compose smoke, GitHub Actions CI).

---

## Section 2: Ambiguities, Gaps, Contradictions & Clarifications Flagged

### High Severity
1. **Untyped Schemas in `contracts/openapi.yaml`**: `/api/rules/*` endpoints lack response schemas; `CharacterDetailDto.derived` and `CreateCharacterRequest.choices` are untyped objects — blocks independent `[TEST-SUBAGENT RED]` contract assertions.
2. **D&D 5e (2024) L1–20 Rules Gaps**:
   - Subclasses (Level 3) and ASIs/Feats (Levels 4, 8, 12, 16, 19) are not modeled.
   - `ability_scores[stat].bonus` allows `0..4` while 2024 background bonuses cap at `+2` per stat.
   - Origin Feats are text-only (no structured hooks for *Tough*, *Alert*, *Skilled*, *Magic Initiate*).
   - `live_state` lacks `expendedHitDice` despite Short Rest Hit Dice healing.
   - Warlock Short Rest Pact Magic recovery and Barbarian/Monk Unarmored Defense not specified.
3. **Task Ordering Dependency Bug**: `rules_spells` is seeded in Phase 5 (`T041`) but needed in Phase 3 (Class Detail starting spells) and Phase 4 (`CreateCharacterRequest`).
4. **OAuth Account Linking / Email Collision Policy**: Unspecified what happens if a Google OAuth login matches an existing email/password account, or if an OAuth-only user tries email/password login.
5. **SRD 2024 Catalog Scope Exactness**: Clarify whether `T049` seeds all ~339 SRD 5.2 spells and full L1–20 class trees or a defined complete SRD subset so `T048` tests have exact expectations.
6. **`PATCH /api/characters/{id}/live-state` Requires Full `LiveStateDto`**: Currently all 6 fields are `required`; should use a `PartialLiveStateDto`.

### Medium Severity
7. **Stale Cross-Document References**: `plan.md` & `tasks.md` still cite `Constitution v1.2.0`; a few lines in `spec.md`/`openapi.yaml`/`tasks.md` still say "email/password" only; `quickstart.md` missing OAuth env vars.
8. **Character Name Input Location in Builder**: Required (`1..80` chars) but not assigned to a specific builder step/header.
9. **Character Edit Flow (`PUT /api/characters/{id}`)**: Clarify whether Edit reopens the 6-step builder isolated from `draftStorageModel` and whether `PUT` preserves `live_state` (clamping `currentHp` to new `maxHp`).
10. **"All 26 Core V8 Screens" Not Enumerated**: No explicit 26-screen manifest in the Spec Kit docs.
11. **OAuth Redirect Auto-Save Handshake**: Clarify `localStorage` + `pendingAutoSave` flag after Google OAuth callback redirect.
12. **Equipment Currency & Weight Tracking**: `spec.md` FR-015 mentions weight tracking, but `data-model.md`/`openapi.yaml` omit currency (`gp`/`sp`/`cp`) and weight fields.
13. **Deferred Rail Tabs 5–7 Labels/Icons**: Not explicitly named.

### Low Severity
14. Dual JWT exposure (`token` in body + `HttpOnly` cookie) & token TTL — clarify frontend uses cookie only.
15. Frontend Docker port mismatch (`5173` vs `8080`).
16. Pin Express major version (Express 5 vs 4).
17. Minor schema cleanups (`speed_ft` as `int`, separate `LoginRequest` vs `RegisterRequest`, constrain `savingThrowProficiencyOverrides` keys to `STR..CHA`, document `/api/openapi.json`, clarify optimistic vs pessimistic live-sheet updates).
