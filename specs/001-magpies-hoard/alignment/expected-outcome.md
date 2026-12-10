# Expected Project Outcome — Magpies Hoard (Our Baseline)

**Created**: 2026-12-10
**Purpose**: Captures what we (the user + main agent) expect the finished Magpies Hoard project to be, used as a baseline to compare against an independent subagent reading only the Spec Kit artifacts.

---

## 1. Product & Core Philosophy
- **Magpies Hoard** is a desktop-first (`1280×840`) **D&D 5e (2024 rules) Character Creator + Live Character Sheet** web application.
- **Physical Dice Only (Non-Negotiable)**: Built strictly for tabletop players rolling real physical dice at the table. **Zero digital dice rollers**, click-to-roll buttons, randomizers, or roll logs anywhere in the UI or API.
- **Target Audience**: Beginner-friendly tabletop players — clear derived reference numbers, gold hover tooltips explaining choices/stats, and calm visual hierarchy.

## 2. Visual & UX Fidelity (Figma V8 Source of Truth)
- Strictly follows Figma file `Si0A5J6cAEl21sHdXAPCYc`, page **`V8 — V1 Enhanced (Hoard Dark Gold)`** (`39:2`) across 26 core screens (V1–V7 archived and untouched).
- **Hoard Dark Gold Palette & Typography**: `#12151A` canvas, `#1B2026` card surface, `#171B20` recessed input, `#D6AB61` gold accent, `#28241A`/`#24221C` gold wash, `#829B8A` sage, `#34393D`/`#464D54` borders, `#F0E9DB` primary text, `#ADB0AC` muted text; `DM Sans` + serif display titles.
- **Specific UX Rules**:
  - Gold reserved for hover info, active focus, stat headers & large modifiers, and `★ Key Stat` badges — NEVER static expanded accordion boxes.
  - Collapsible feature rows (Species, Class, Background) expand **seamlessly inline** with no surrounding box/border.
  - `Level 1 ▾` appears **ONLY** next to the class name on Class Detail screens and on the Live Character Sheet.
  - Step III Background includes `Do you use alignment?` (`Yes / No`, defaulting to `No` with alignment hidden until `Yes`), 6 appearance fields (`Hair`, `Skin`, `Eyes`, `Height`, `Age`, `Gender`), Origin lore popup, and `Tell us your story ↗` modal.
  - Step IV Abilities has 6 `+ / −` Point Buy steppers (Base `8..15`, 27-point budget), beginner ability keywords, `★ Key Stat` badges, neutral `Score *` pills, and 6-row breakdown with hoverable `Bonus ⓘ`.
  - Live Character Sheet has top Global Nav, compact left ability cards with in-place hover tooltips, interactive Saving Throw proficiency toggles, Skills table, HP bar (`current / max`) with clickable Death Saves (`○○○ / ○○○`), Short/Long Rest modal (manual physical-die healing input for Short Rest), and far-right **7-tab octagonal rail**:
    - Tabs 1–4 fully implemented (`Abilities, Senses & Saves`, `Inventory`, `Spells`, `Actions`).
    - Tabs 5–7 navigable with clean placeholder views noting their exact content will be clarified later.

## 3. D&D 5e (2024) Rules Scope & Homebrew Readiness
- Includes **all free-to-use D&D 5e (2024 SRD / CC-BY-4.0)** species, classes, backgrounds, equipment, and spells across **Levels 1–20** (single-class in v1).
- **Homebrew authoring is omitted in v1**, but all rules data is structured and source-tagged (`srd-2024` + nullable `owner_user_id`) so homebrew can be added later without redesigning the core domain engine or database.

## 4. Authentication, Privacy & Multi-User Isolation
- **Public Home & Character Builder**: Anyone can browse `00 — Home` and build a complete character without logging in first.
- **OAuth 2.0 (Google, extensible) + Email/Password**: Users sign in via Google OAuth (+ PKCE & CSRF state) or email/password when saving (`Finish & Open Sheet →`) or viewing `My Characters`, with **in-progress builder drafts preserved across both modal login and OAuth redirects**.
- **Security & Encryption Compliance**: Salted slow password hashing (`scrypt`), timing-safe comparison, raw OAuth tokens discarded after identity verification (minimal PII), signed `HttpOnly` session cookies (plus Bearer JWT for Swagger UI), and strict per-user character ownership (`404` on cross-user access).

## 5. Architecture & Tech Stack
- **Frontend**: React + Vite + TypeScript in strict **3-Layer MVVM** (`views/` → `viewmodels/` → `models/`), enforced by ESLint boundary rules.
- **Backend**: Node.js + TypeScript (Express + Zod) in strict **3-Layer REST API** (`controllers/` + OpenAPI 3 **Swagger UI** at `/api/docs` → `services/` → `repositories/`).
- **Shared Domain Engine**: Pure, framework-agnostic TypeScript `packages/domain` so frontend and backend share identical D&D 5e (2024) calculations.
- **Database & Containers**: PostgreSQL 16 + Drizzle ORM, orchestrated with frontend and backend via **Docker Compose** (`docker compose up --build`).

## 6. Delivery & Strong Quality Assurance (QA)
- **Vertical Slices**: Organized into **Epics → User Stories → small single-responsibility vertical-slice tickets** spanning Backend → Frontend MVVM.
- **Independent-Subagent Red-Green TDD**: Before implementing every vertical slice, a separate subagent writes spec-driven tests (Vitest unit/domain/ViewModel/API integration + Playwright E2E/visual tests) and verifies they **FAIL (Red)** first; production code is then written to make them **PASS (Green)** without weakening assertions.
- **Automated QA Gate**: Strict TypeScript (`tsc --noEmit`), ESLint + Prettier, Vitest, Supertest, Playwright (`1280×840` visual & user-flow tests + zero-dice-roller DOM audit), Swagger contract check, Docker smoke test, and **GitHub Actions CI**.
