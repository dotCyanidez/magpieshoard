# Quickstart & QA Validation Guide: Magpies Hoard

**Feature**: `001-magpies-hoard` | **Date**: 2026-12-10

Use this guide to boot the full containerized stack, inspect Swagger UI, and run the complete Quality Assurance suite once implementation begins.

---

## 1. Git Flow Workflow (5-Developer Team & AI Agents)

- **Permanent branches**: `main` (releases only, tagged `vX.Y.Z`) and `develop` (shared team integration). Never commit directly to `main` or `develop`.
- **Start a ticket (`MH-xxx`)**:
  ```bash
  git checkout develop
  git pull origin develop
  git checkout -b feature/MH-101-species-selection
  ```
- **Finish a ticket**: Push your feature branch and open a Pull Request into `develop` (must pass GitHub Actions CI + 1 peer review).
- **Releases & Hotfixes**: Cut `release/vX.Y.Z` from `develop` → merge into `main` (tag) + `develop`; cut `hotfix/<name>` from `main` → merge into `main` (patch tag) + `develop`.

---

## 2. Prerequisites & Environment Variables

- **Docker Desktop** (with Docker Compose v2)
- **Node.js 22 LTS** & **npm 10+** (for local unit/E2E test execution)
- Copy `.env.example` to `.env`:
  - `DATABASE_URL` (PostgreSQL connection string)
  - `JWT_SECRET` (signing secret for `HttpOnly` session cookies)
  - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` (optional for local/CI; when `OAUTH_MOCK_ENABLED=true`, deterministic stub OAuth provider is used)

---

## 2. One-Command Containerized Startup

```bash
docker compose up --build
```

Verify running services:
- **Frontend SPA (Hoard Dark Gold):** `http://localhost:5173`
- **Backend REST API Health:** `http://localhost:3001/api/health` → `{ "status": "ok" }`
- **Interactive Swagger UI:** `http://localhost:3001/api/docs` (contract defined in `specs/001-magpies-hoard/contracts/openapi.yaml`)
- **PostgreSQL 16:** `localhost:5432` (auto-migrated & seeded with D&D 5e 2024 SRD catalog)

---

## 3. Quality Assurance Commands (Local & CI)

```bash
# 1. Strict TypeScript check across domain, backend, and frontend
npm run typecheck

# 2. Lint (incl. MVVM layer boundary rules) & Prettier formatting check
npm run lint
npm run format:check

# 3. Unit tests (Domain rules engine + Frontend ViewModels)
npm run test:unit

# 4. Backend REST API integration tests (against test PostgreSQL)
npm run test:integration

# 5. Playwright E2E user-flow & visual tests (1280x840 Figma V8 reference viewport)
npm run test:e2e
```

---

## 4. End-to-End Validation Scenarios

1. **Swagger Contract Check**: Open `http://localhost:3001/api/docs`, inspect Health, Auth, Rules, and Character endpoints, register a test user, authorize with Bearer token, and confirm `/api/rules/species` returns source-tagged `srd-2024` entries.
2. **Public Builder → Auth Gate → Saved Sheet**: Open `http://localhost:5173`, click `Create a character →`, complete Steps I–VI (verify seamless collapsibles, gold hover tooltips, `Level 1 ▾` only on Class Detail, alignment toggle default `No`, Point Buy 8–15 + `★ Key Stat` badges), click `Finish & Open Sheet →`, register via the auth prompt, and verify the character saves intact and opens on the Live Character Sheet.
3. **Live Tabletop Play & Rests**: Adjust HP and Death Saves (`○○○ / ○○○`), toggle Saving Throw proficiency, switch across all 7 octagonal rail tabs (4 full tabs + 3 clean placeholder tabs), trigger Short and Long Rest from the Rest modal, reload the page, and confirm all state persisted.
4. **Physical Dice Only Check**: Confirm zero digital dice roller buttons or automated roll triggers exist across every screen.
5. **Ownership Isolation Check**: Log in as a second user and confirm User A's characters cannot be viewed, modified, or deleted (`404`).
