# Quickstart Validation Guide: Cookie Consent Popup & Login Persistence Gate

## Prerequisites

- Node.js 20+ and npm installed
- Dependencies installed (`npm install` at repo root)
- Branch checked out: `feature/003-cookie-consent`

## Automated Validation Commands

Run from repository root:

```powershell
npm run typecheck
npm run lint
npm run format:check
npm run test:unit
npm run test:integration
npm run test:e2e
```

## End-to-End Manual Validation Scenarios

Start the stack locally (`npm run dev:backend` and `npm run dev:frontend`, or `docker compose up --build`), then open `http://localhost:5173` in a fresh private/incognito browser window:

1. **US1 — Blocking Entry Modal & Decline Session Persistence**:
   - Navigate to `/` — verify the centered Hoard Dark Gold **Cookie preferences** modal appears immediately.
   - Click outside the modal and press `Escape` — verify the modal stays open.
   - Click **Decline cookies** — verify the modal closes, `document.cookie` is empty, DevTools Application → Cookies has zero cookies, and `sessionStorage` has `magpies_hoard_cookie_consent_session_v1` while `localStorage` does NOT have `magpies_hoard_cookie_consent_v1`.
   - Navigate to `/rules` and `/builder/species` and refresh the page — verify the modal does NOT reappear during the same session.
   - Make a selection in the Character Builder and verify `magpies_hoard_builder_draft_v1` is still saved in `localStorage`.
   - Open a brand-new private window — verify the modal appears again.

2. **US2 — Auth Blocked Without Consent & 1-Click Unlock**:
   - After clicking **Decline cookies**, click **Sign in ↗** in the top navigation bar.
   - Verify email/password sign-in, account creation, and Google sign-in are blocked and the dialog displays the cookie-required message with an **Accept cookies** button.
   - Click **Accept cookies** inside the Sign In dialog — verify the auth form and Google sign-in immediately unlock and `localStorage` now records `magpies_hoard_cookie_consent_v1`.

3. **US3 — Footer Cookie Settings & Revoking Consent**:
   - Sign in with an account (or register), confirm `mh_session` cookie is present and user display name appears in the top bar.
   - Scroll to the footer and click **Cookie settings** — verify the modal reopens displaying current status (`Accepted`) and a close button (`✕`).
   - Click **Decline cookies** — verify you are immediately signed out, `mh_session` cookie is cleared, `magpies_hoard_cookie_consent_v1` is removed from `localStorage`, and reloading the page keeps you signed out with zero cookies and without re-prompting in the same session.
