# Implementation Plan: Cookie Consent Popup & Login Persistence Gate

**Branch**: `feature/003-cookie-consent` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-cookie-consent/spec.md`

## Summary

Implement a blocking Hoard Dark Gold cookie consent modal on initial website entry paired with a Footer **Cookie settings** reopen link, session-scoped Decline persistence (`sessionStorage`, zero cookies), cross-session Accept persistence (`localStorage`), full authentication gating (blocking sign-in, registration, Google OAuth, and remembered login sessions until cookies are accepted, with backend defense-in-depth enforcement), and immediate session/cookie revocation when consent is withdrawn — while keeping unsaved Character Builder drafts and Beginner Guided Tour progress working normally.

## Technical Context

**Language/Version**: TypeScript 5.7 (strict mode, ESM) on Node.js 20+  
**Primary Dependencies**: React 19, Vite 6, React Router 7 (frontend); Express 4, `cookie-parser`, Zod (backend); `@magpies-hoard/domain` (shared types/schemas)  
**Storage**: Browser `localStorage` (cross-session `accepted` consent only; existing builder draft & tour keys untouched), browser `sessionStorage` (current-session `declined` consent only, zero cookies), backend `HttpOnly` `mh_session` / `mh_oauth_state` cookies (issued ONLY when consent is not declined)  
**Testing**: Vitest (frontend ViewModel/Model unit tests, backend integration tests) and Playwright (Chromium `1280×840` E2E tests)  
**Target Platform**: Web browsers (desktop-first `1280×840`, responsive down to mobile) + Node.js Express backend  
**Project Type**: Full-stack TypeScript monorepo (`apps/frontend`, `apps/backend`, `packages/domain`)  
**Performance Goals**: Cookie consent state resolves synchronously from browser storage before first paint/effect so the blocking modal renders immediately with zero flash of authenticated UI  
**Constraints**: Zero cookies set or restored when declined/pending; zero digital dice rollers; Hoard Dark Gold tokens only; strict 3-layer MVVM + SOLID DIP/ISP; no disruption to `DraftStorageModel` or `TourStorageModel`  
**Scale/Scope**: Cross-cutting frontend shell (`App.tsx`, `Footer.tsx`, `AuthModal.tsx`, new `CookieConsentModal.tsx`, `CookieConsentViewModel`, `CookieConsentStorageModel`, `ApiClient`, `AuthViewModel`) + backend `AuthController` consent header enforcement + OpenAPI contract update

## Constitution Check

*GATE: Evaluated before Phase 0 research and re-checked after Phase 1 design.*

| Principle | Compliance Check | Status |
|-----------|------------------|--------|
| **I. Physical Dice First** | CookieConsentModal, AuthModal cookie gate, and Footer link contain zero digital dice rollers or randomizers; verified by Playwright E2E assertions. | PASS |
| **II. D&D 5e (2024) Rules Fidelity** | No D&D rules math added or touched; domain engine remains pure and unchanged. | PASS |
| **III. Visual Fidelity (Hoard Dark Gold)** | Modal uses `--mh-bg-card` (`#1B2026`), `--mh-bg-recessed` (`#171B20`), `--mh-gold` (`#D6AB61`), `--mh-border` (`#34393D`), `--mh-text-primary` (`#F0E9DB`), `--mh-text-muted` (`#ADB0AC`), `EB Garamond` display title, `DM Sans` UI font. No gold washes on static accordions. | PASS |
| **IV. 3-Layer MVVM, OOP & SOLID, Contract-First REST** | Frontend split strictly into Model (`CookieConsentStorageModel` implementing `ICookieConsentStorageModel`), ViewModel (`CookieConsentViewModel` implementing `ICookieConsentReader`, injected into `AuthViewModel` and `ApiClient` via constructor DIP), and thin View (`CookieConsentModal`, `Footer`, `AuthModal`). Backend enforces `X-Cookie-Consent: declined` in `AuthController` and documents it in `openapi.yaml`. | PASS |
| **V. Independent-Subagent Red-Green TDD, Containerization & YAGNI** | Independent test-author subagent will author failing (Red) Vitest unit, backend integration, and Playwright E2E tests from spec + contracts before any production code is written; implementation will turn all tests Green without weakening assertions; zero extra npm dependencies added. | PASS |
| **Git Flow Branching** | Active branch is `feature/003-cookie-consent`, branched from `develop`. | PASS |

**Post-Design Re-Check**: All Phase 1 artifacts (`data-model.md`, `contracts/cookie-consent.md`, `quickstart.md`) satisfy Principles I–V with zero violations.

## Project Structure

### Documentation (this feature)

```text
specs/003-cookie-consent/
├── spec.md                     # Feature specification & clarifications
├── plan.md                     # This file
├── research.md                 # Architectural & storage decisions
├── data-model.md               # CookieConsentRecord, snapshot & state machine
├── quickstart.md               # End-to-end validation guide
├── checklists/
│   └── requirements.md         # Spec quality checklist
├── contracts/
│   └── cookie-consent.md       # Frontend MVVM & Backend HTTP consent contracts
└── tasks.md                    # Generated by /speckit-tasks
```

### Source Code (repository root)

```text
apps/backend/
├── src/
│   └── controllers/
│       └── authController.ts           # Reject login/register/OAuth with 403 when X-Cookie-Consent: declined; always allow logout cookie clearing
└── tests/
    └── integration/
        └── auth.cookieConsent.test.ts  # New Red-Green backend integration tests

apps/frontend/
├── src/
│   ├── App.tsx                         # Wire CookieConsentViewModel, blocking modal, Footer link, AuthModal gate, consent revocation & tour/resume suppression
│   ├── models/
│   │   ├── apiClient.ts                # Inject optional ICookieConsentReader; omit credentials & send X-Cookie-Consent: declined when not accepted (except logout)
│   │   └── cookieConsentModel.ts       # New: ICookieConsentStorageModel, ICookieConsentReader, CookieConsentStorageModel (localStorage for accept, sessionStorage for decline)
│   ├── viewmodels/
│   │   ├── authViewModel.ts            # Inject optional ICookieConsentReader; skip getMe() and block login/register when not accepted; add revokeSessionForDeclinedCookies()
│   │   └── cookieConsentViewModel.ts   # New: CookieConsentViewModel + useCookieConsentViewModel hook
│   ├── views/
│   │   ├── components/
│   │   │   └── Footer.tsx              # Add "Cookie settings" button
│   │   └── modals/
│   │       ├── AuthModal.tsx           # Show cookie-required gate + "Accept cookies" CTA when cookies are not accepted
│   │       └── CookieConsentModal.tsx  # New: Blocking Hoard Dark Gold entry modal + dismissible settings mode
│   └── styles/
│       └── global.css                  # Hoard Dark Gold styles for CookieConsentModal, AuthModal cookie gate, and Footer Cookie settings link
└── tests/
    ├── viewmodels/
    │   └── cookieConsentViewModel.test.ts  # New Red-Green unit tests for model, ViewModel, ApiClient & AuthViewModel consent gating
    └── e2e/
        ├── cookie-consent.spec.ts          # New Red-Green Playwright E2E suite covering US1, US2, US3 & edge cases
        └── helpers/
            └── cookieConsent.ts            # Shared helper to pre-accept cookies for pre-existing unrelated feature E2E suites

specs/001-magpies-hoard/
└── contracts/
    └── openapi.yaml                        # Document X-Cookie-Consent header and 403 response on auth endpoints
```

**Structure Decision**: Reuse the existing monorepo 3-layer architecture (`apps/frontend` MVVM + `apps/backend` REST API) without introducing any new packages or third-party dependencies. Keep `DraftStorageModel` and `TourStorageModel` untouched per user specification.

## Complexity Tracking

No Constitution violations — zero complexity exceptions needed.
