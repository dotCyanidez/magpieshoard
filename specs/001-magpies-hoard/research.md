# Research & Architectural Decisions: Magpies Hoard

**Feature**: `001-magpies-hoard` | **Date**: 2026-12-10

## 1. Monorepo & Shared Domain Rules Package

- **Decision**: Use a lightweight TypeScript monorepo (`npm workspaces`) with three packages:
  - `packages/domain` — pure, zero-dependency D&D 5e (2024 SRD) rules engine, domain types, and Zod schemas shared by both backend and frontend.
  - `apps/backend` — 3-layer Node.js + TypeScript REST API (`controllers` → `services` → `repositories`) with OpenAPI / Swagger UI and PostgreSQL.
  - `apps/frontend` — 3-layer MVVM React + Vite + TypeScript SPA (`views` → `viewmodels` → `models`).
- **Rationale**: Sharing `packages/domain` guarantees 100% identical D&D 5e (2024) calculations between instant frontend previews and authoritative backend validation (Constitution Principle II), while keeping the domain completely framework-agnostic and trivially unit-testable.
- **Alternatives considered**:
  - Separate frontend/backend repos with duplicated rules math — rejected because calculation drift violates Principle II.
  - Turborepo/Nx — rejected under YAGNI (Principle V); native `npm workspaces` is sufficient and zero-config.

## 2. Backend Framework, Validation & Swagger UI

- **Decision**: Use **Express 5 + TypeScript** (native async error propagation) with **Zod** for request/response DTO validation and **`swagger-ui-express`** serving the authoritative OpenAPI 3.0.3 contract (`contracts/openapi.yaml`, mounted at `/api/docs` and `/api/openapi.json`).
- **Rationale**: Express has universal ecosystem support, straightforward middleware for JWT/cookie auth and error handling, clean controller-service-repository separation, and first-class Swagger UI integration with minimal boilerplate.
- **Alternatives considered**:
  - NestJS — rejected as overly heavyweight for a 3-layer exam project (YAGNI).
  - Fastify — viable alternative, but Express + `supertest` has simpler integration testing ergonomics with Vitest.

## 3. Persistence & Database Access

- **Decision**: Use **PostgreSQL 16** with **Drizzle ORM** (type-safe SQL schema + versioned SQL migrations) behind explicit **Repository interfaces** in `apps/backend/src/repositories/`.
- **Rationale**: Drizzle keeps SQL transparent, enforces strict TypeScript types, runs clean migrations on container startup, and allows repositories to be cleanly mocked or tested against a dedicated test PostgreSQL schema. Storing SRD rules reference records in PostgreSQL (seeded from JSON SRD fixtures with a `source` column such as `srd-2024`) makes the schema directly ready for future user-scoped `homebrew` entries without schema rewrites.
- **Alternatives considered**:
  - Prisma — heavier binary engine inside Docker containers.
  - Raw `pg` without migrations — harder to keep schema migrations reproducible across Docker environments.

## 4. Authentication, OAuth 2.0 & User Data Encryption Strategy

- **Decision**: Support **OAuth 2.0 / OIDC (Google first, extensible via provider registry)** alongside **Email + Password** authentication:
  - **OAuth 2.0 Authorization Code + PKCE**: Backend initiates `/api/auth/oauth/:provider` with cryptographic `state` (CSRF protection) and PKCE `code_verifier` stored in a short-lived signed `HttpOnly` cookie, exchanges the code on `/api/auth/oauth/:provider/callback`, verifies the Google ID token/userinfo, upserts `users` + `oauth_accounts`, discards raw provider access tokens (minimal PII retention — no unnecessary third-party token storage), and issues an `HttpOnly` signed JWT session cookie.
  - **OAuth Account Linking & Draft Handshake**: If Google returns `email_verified = true` matching an existing email/password account, the Google identity is automatically linked in `oauth_accounts`. If an OAuth-only user (`password_hash = null`) tries email/password login, the API returns `401` with code `OAUTH_ONLY_ACCOUNT` guiding them to sign in with Google. Builder drafts are stored in `localStorage` with a `pendingAutoSave` flag so completing an external Google OAuth redirect automatically saves the draft and navigates to the Live Character Sheet.
  - **Session Cookies & Token TTL**: Signed JWTs expire after `7d`. The frontend SPA relies exclusively on the `HttpOnly` `mh_session` cookie (ignoring `AuthResponse.token` to prevent XSS token theft); `AuthResponse.token` exists strictly for Swagger UI Bearer authorization and integration tests.
  - **Password Hashing & Data Protection**: For email/password accounts, passwords are hashed with Node's built-in `crypto.scrypt` using a unique 16-byte random salt per user and timing-safe comparison (`crypto.timingSafeEqual`). Sensitive tokens/secrets are never logged or returned in DTOs; sessions use `HttpOnly`, `SameSite=Lax` (and `Secure` in production) signed JWT cookies plus Bearer token support in Swagger UI.
- **Rationale**: Delegating login to Google OAuth improves UX and reduces password custody risk, while `scrypt` salted hashing + PKCE + minimal PII retention satisfy strict user data encryption and security compliance rules.
- **Alternatives considered**:
  - Email/password only — misses convenient 1-click Google sign-in and increases password custody surface.
  - Storing unencrypted third-party OAuth access/refresh tokens — rejected; discarding tokens after identity verification minimizes breach impact.

## 5. Frontend 3-Layer MVVM Pattern in React + TypeScript

- **Decision**: Enforce a clean, explicit 3-layer MVVM structure inside `apps/frontend/src/`:
  - **`models/`**: Typed API clients (`authModel.ts`, `rulesModel.ts`, `characterModel.ts`), local draft persistence (`draftStorageModel.ts`), and re-exported `packages/domain` calculators.
  - **`viewmodels/`**: Pure TypeScript ViewModel classes/stores wrapped by thin React hooks (`useBuilderViewModel`, `useCharacterSheetViewModel`, `useAuthViewModel`, `useRosterViewModel`). Each ViewModel encapsulates observable UI state, derived domain calculations, validation, and user commands, and accepts injected Model interfaces so it can be unit-tested in Vitest without mounting React or hitting the network.
  - **`views/`**: Thin, declarative React components (`pages/`, `components/`, `modals/`) that only bind to ViewModel state and invoke ViewModel commands, styled with CSS custom properties matching Figma V8 Hoard Dark Gold tokens.
- **Rationale**: Making ViewModels injectable TypeScript classes/hooks provides textbook 3-layer MVVM separation, keeps Views completely free of rules math and `fetch` calls, and allows independent subagent unit tests to test every ViewModel command directly.
- **Alternatives considered**:
  - Redux Toolkit — excessive boilerplate for our state shape.
  - Mixing `fetch` and rules math inside React components — violates Constitution Principle IV.

## 6. Strong Quality Assurance & Independent-Subagent Red-Green TDD

- **Decision**: Standardize the QA pipeline across all vertical slices and GitHub Actions CI:
  - **Unit & Integration Tests**: **Vitest** (+ `supertest` for REST API integration tests, `@testing-library/react` only where lightweight View binding tests are helpful).
  - **E2E & Visual User-Flow Tests**: **Playwright** running against the real frontend + backend at the `1280×840` reference viewport, testing full user journeys, visual tokens/layout (no dice rollers, seamless collapsibles, hover tooltips, alignment toggle default `No`), and capturing screenshots for visual regression / human review.
  - **Static Analysis**: Strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), **ESLint** (with architectural boundary rules preventing `views/` from importing `models/` directly), and **Prettier**.
  - **CI**: `.github/workflows/ci.yml` running type-check, lint, format check, Vitest suites, Docker build check, and Playwright E2E suite on every push and PR.
- **Rationale**: Directly enforces Constitution Principle V and gives strong, demonstrable QA evidence for the Software Architecture exam.

## 7. Containerization

- **Decision**: Multi-service `docker-compose.yml` running:
  - `db`: `postgres:16-alpine` with healthcheck and persistent volume.
  - `backend`: Node 22 Alpine container running migrations, SRD seed, and the REST API + Swagger UI on port `3001`.
  - `frontend`: Vite container serving the React SPA on port **`5173`** (unified across local dev and Docker Compose) with `/api` proxied to `backend:3001`.
- **Rationale**: One-command `docker compose up --build` boots the entire application, database, and Swagger UI reproducibly on any machine.
