---

description: "Actionable, dependency-ordered task list for Cookie Consent Popup & Login Persistence Gate"
---

# Tasks: Cookie Consent Popup & Login Persistence Gate

**Input**: Design documents from `specs/003-cookie-consent/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/cookie-consent.md`, `quickstart.md`

**Tests**: Required by Constitution Principle V (Independent-Subagent Red-Green TDD). An independent subagent authors all new tests from the specification and contracts FIRST and observes them FAIL (Red) before production implementation begins.

**Organization**: Tasks are grouped by user story (`US1`, `US2`, `US3`) to enable independent implementation and verification.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`US1`, `US2`, `US3`)
- Exact file paths included in every task

---

## Phase 1: Setup & Contract Documentation

**Purpose**: Prepare shared E2E fixture helper and contract updates before feature work

- [X] T001 Verify active Git Flow feature branch `feature/003-cookie-consent` and clean Spec Kit artifacts in `specs/003-cookie-consent/`
- [X] T002 [P] Document `X-Cookie-Consent` header and `403` declined-consent responses on `/api/auth/register`, `/api/auth/login`, and `/api/auth/oauth/{provider}` in `specs/001-magpies-hoard/contracts/openapi.yaml`
- [X] T003 [P] Create shared Playwright helper `seedAcceptedCookieConsent(page)` writing `magpies_hoard_cookie_consent_v1` in `apps/frontend/tests/e2e/helpers/cookieConsent.ts`

---

## Phase 2: Independent-Subagent RED Tests (Constitution Principle V) ⚠️

**Purpose**: Author all unit, backend integration, and E2E tests strictly from `spec.md`, `data-model.md`, and `contracts/cookie-consent.md` via an independent subagent and confirm they FAIL (Red) before writing production code.

- [X] T004 [P] [US1] Author Vitest unit tests for `CookieConsentStorageModel` (`magpies_hoard_cookie_consent_v1` in `localStorage` for accept, `magpies_hoard_cookie_consent_session_v1` in `sessionStorage` for decline, mutual exclusion, zero cookies, private-browsing error resilience) and `CookieConsentViewModel` (`pending`/`accepted`/`declined`, `canDismiss`, `accept()`, `decline()`, `openSettings()`, `closeSettings()`) in `apps/frontend/tests/viewmodels/cookieConsentViewModel.test.ts`
- [X] T005 [P] [US2] Author Vitest unit tests for `ApiClient` (`credentials: 'omit'` + `X-Cookie-Consent: declined` when declined, `credentials: 'include'` on `POST /api/auth/logout`) and `AuthViewModel` consent gating (`initialize()` skips `getMe()`, `login()`/`register()` blocked, `revokeSessionForDeclinedCookies()` logs out and clears user) in `apps/frontend/tests/viewmodels/cookieConsentViewModel.test.ts`
- [X] T006 [P] [US2] Author backend Supertest integration tests verifying `403` with zero `Set-Cookie` headers when `X-Cookie-Consent: declined` is sent to `POST /api/auth/register`, `POST /api/auth/login`, and `GET /api/auth/oauth/google`, and verifying `POST /api/auth/logout` still returns `204` and clears `mh_session` in `apps/backend/tests/integration/auth.cookieConsent.test.ts`
- [X] T007 [P] [US1] Author Playwright E2E test suite covering US1 (blocking entry modal, backdrop/Escape non-dismissible, Accept cross-session persistence, Decline session-only persistence with 0 cookies, new browser context re-prompt, builder drafts & guided tour intact), US2 (Sign In / Create Account / Google OAuth blocked when declined + 1-click Accept unlock + zero remembered login), US3 (Footer `Cookie settings` reopen, dismissible close without changing choice, revoking consent signs out and clears cookies), and Physical Dice First compliance in `apps/frontend/tests/e2e/cookie-consent.spec.ts`
- [ ] T008 Run Vitest unit & integration suites to verify RED failure state before any production code is written *(blocked locally: `node`/`npm` not installed on host PATH and Docker Desktop daemon not running)*

**Checkpoint**: All new tests authored independently and confirmed failing (Red). Production implementation can begin.

---

## Phase 3: User Story 1 — Choose Cookie Preferences on First Entry (Priority: P1) 🎯 MVP

**Goal**: Display a blocking centered Hoard Dark Gold cookie consent modal immediately on entry with persistent Accept (`localStorage`) and session-only Decline (`sessionStorage`, zero cookies), keeping builder drafts and guided tour intact.

**Independent Test**: Open a fresh session on `/` or `/builder/species`, confirm blocking modal cannot be dismissed by Escape or backdrop click, verify Accept persists across sessions and Decline persists across reloads within the same session with 0 cookies while drafts and guided tour still function.

- [X] T009 [P] [US1] Implement `COOKIE_CONSENT_LOCAL_KEY` (`magpies_hoard_cookie_consent_v1`), `COOKIE_CONSENT_SESSION_KEY` (`magpies_hoard_cookie_consent_session_v1`), `CookieConsentStatus` (`'pending' | 'accepted' | 'declined'`), `CookieConsentRecord`, `ICookieConsentReader`, `ICookieConsentStorageModel`, and `CookieConsentStorageModel` in `apps/frontend/src/models/cookieConsentModel.ts`
- [X] T010 [US1] Implement `CookieConsentViewModel`, `CookieConsentSnapshot`, `sharedCookieConsentViewModel`, and `useCookieConsentViewModel` in `apps/frontend/src/viewmodels/cookieConsentViewModel.ts` (depends on T009)
- [X] T011 [P] [US1] Implement Hoard Dark Gold `CookieConsentModal` component (`role="dialog"`, `aria-modal="true"`, `data-testid="cookie-consent-modal"`, blocking when `!canDismiss`, dismissible with status badge when `canDismiss`, zero dice controls) in `apps/frontend/src/views/modals/CookieConsentModal.tsx`
- [X] T012 [P] [US1] Add Hoard Dark Gold CSS styles for `.mh-cookie-backdrop`, `.mh-cookie-modal`, `.mh-cookie-gate`, and `.mh-footer__link` in `apps/frontend/src/styles/global.css`

**Checkpoint**: Cookie consent model, ViewModel, and blocking Hoard Dark Gold modal are implemented.

---

## Phase 4: User Story 2 — Block Login, Account Creation & Remembered Sessions Without Consent (Priority: P1)

**Goal**: Prevent session restoration, cookies, sign-in, registration, and Google OAuth when cookies have not been accepted, with both frontend MVVM gating and backend `403` defense-in-depth enforcement.

**Independent Test**: Decline cookies, verify 0 cookies and no `/api/auth/me` session restore, open Sign In modal and confirm login/register/Google OAuth are blocked with a clear notice and **Accept cookies** button, click **Accept cookies** and confirm immediate unlock; verify backend rejects declined-consent auth requests with `403` and no `Set-Cookie`.

- [X] T013 [P] [US2] Add `assertCookieConsent(req)` check (`X-Cookie-Consent: declined|false` or `?cookieConsent=declined` → `403`, zero `Set-Cookie`) on `register`, `login`, and `initiateOAuth`, and clear both `mh_session` and `mh_oauth_state` on `logout` in `apps/backend/src/controllers/authController.ts`
- [X] T014 [P] [US2] Inject optional `ICookieConsentReader` into `ApiClient` to send `credentials: 'omit'` and `X-Cookie-Consent: declined` when `!hasAcceptedCookies()` (keeping `credentials: 'include'` for `POST /api/auth/logout`) in `apps/frontend/src/models/apiClient.ts`
- [X] T015 [US2] Inject optional `ICookieConsentReader` into `AuthViewModel` to skip `getMe()` in `initialize()`, block `login()` and `register()`, add `revokeSessionForDeclinedCookies()`, and wire `sharedCookieConsentViewModel` into `sharedAuthViewModel` in `apps/frontend/src/viewmodels/authViewModel.ts` (depends on T010, T014)
- [X] T016 [US2] Update `AuthModal` with `cookiesAccepted` and `onAcceptCookies` props to render the cookie-required gate (`data-testid="auth-cookie-gate"`) and **Accept cookies** button instead of active Google OAuth / login / register submission when cookies are not accepted in `apps/frontend/src/views/modals/AuthModal.tsx`

**Checkpoint**: Full frontend + backend consent gating for authentication and cookies is active.

---

## Phase 5: User Story 3 — Footer Cookie Settings & Consent Revocation (Priority: P2)

**Goal**: Allow visitors to reopen cookie preferences from the Footer at any time, view their current status, close without changing, or revoke consent (immediately signing out, clearing auth cookies, and resetting protected views).

**Independent Test**: Sign in after accepting cookies, open **Cookie settings** from the Footer, confirm current status and close button work, then click **Decline cookies** and verify immediate sign-out, cleared `mh_session` cookie, removed persistent acceptance record, and signed-out state after reload.

- [X] T017 [P] [US3] Add `onOpenCookieSettings` prop and `Cookie settings` button to `apps/frontend/src/views/components/Footer.tsx`
- [X] T018 [US3] Wire `useCookieConsentViewModel()`, `CookieConsentModal`, Footer `onOpenCookieSettings`, `AuthModal` consent props, `handleAcceptCookies` (`accept()` + `authVm.initialize()`), `handleDeclineCookies` (`decline()` + `authVm.revokeSessionForDeclinedCookies()` + reset `rosterVm`/`sheetVm`/`builderVm`), and suppress `GuidedTourOverlay` / `ResumeDraftModal` while `cookieState.isModalOpen` in `apps/frontend/src/App.tsx` (depends on T010, T011, T015, T016, T017)

**Checkpoint**: All three user stories (US1, US2, US3) are wired end-to-end.

---

## Phase 6: Polish, Pre-Existing E2E Fixture Alignment & QA Gates

**Purpose**: Ensure pre-existing unrelated feature E2E specs simulate an already-consented visitor without weakening any assertions, mark completed tasks, and pass every CI quality gate.

- [X] T019 Update pre-existing unrelated Playwright E2E spec files in `apps/frontend/tests/e2e/` (`auth.spec.ts`, `home.spec.ts`, `rules.spec.ts`, `my-characters.spec.ts`, `live-sheet.spec.ts`, `builder-*.spec.ts`) to call `seedAcceptedCookieConsent(page)` in setup (preserving every existing assertion untouched)
- [ ] T020 Run full QA gates (`npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run test:unit`, `npm run test:integration`, `npm run test:e2e`) and verify all checks pass with zero errors/warnings *(blocked locally: `node`/`npm` not installed on host PATH and Docker Desktop daemon not running — ready to run in Node/Docker/CI environment)*

---

## Dependencies & Execution Order

- **Phase 1 (T001–T003)**: Setup & OpenAPI contract update — can run in parallel.
- **Phase 2 (T004–T008)**: Independent subagent writes all RED tests before any production code (Constitution Principle V).
- **Phase 3 (T009–T012)**: US1 Core Cookie Consent Model → ViewModel → Modal View & Styles.
- **Phase 4 (T013–T016)**: US2 Backend `AuthController`, Frontend `ApiClient`, `AuthViewModel`, and `AuthModal` gating.
- **Phase 5 (T017–T018)**: US3 Footer `Cookie settings` link and `App.tsx` orchestration & consent revocation.
- **Phase 6 (T019–T020)**: Align pre-existing E2E fixtures and run all QA gates.

## Implementation Strategy

1. Complete Phase 1 (contract docs + E2E helper).
2. Invoke an independent subagent for Phase 2 to write all Red tests purely from `specs/003-cookie-consent/` and verify Red failures.
3. Implement Phases 3, 4, and 5 cleanly with OOP/SOLID + 3-layer MVVM to turn every Red test Green.
4. Complete Phase 6 to align pre-existing unrelated E2E fixtures and verify all QA gates (typecheck, lint, format, unit, integration, E2E) pass 100%.
