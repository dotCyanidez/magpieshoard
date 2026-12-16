# Research & Architectural Decisions: Cookie Consent Popup & Login Persistence Gate

## Decision 1: Split Storage Strategy for Accept vs. Decline

- **Decision**: Persist `'accepted'` in `localStorage` (`magpies_hoard_cookie_consent_v1`) and persist `'declined'` exclusively in `sessionStorage` (`magpies_hoard_cookie_consent_session_v1`). Never write any browser cookie (`document.cookie`) to record consent.
- **Rationale**:
  - Satisfies the user's exact persistence requirements: Accept is remembered across browser sessions, while Decline is remembered across route changes and page reloads within the current browser session only — with zero cookies created and automatic reset on a new browser session.
  - Clearing `magpies_hoard_cookie_consent_v1` whenever the user switches to Decline guarantees no leftover acceptance record persists across sessions.
  - All storage calls are wrapped in `try/catch` to degrade safely in private/restricted browser modes.
- **Alternatives considered**:
  - *Storing Decline in a cookie*: Rejected because user explicitly required zero cookies when cookies are not accepted.
  - *Storing Decline only in React memory*: Rejected because a full page reload within the same session would re-trigger the popup multiple times per session.
  - *Storing both Accept and Decline in `sessionStorage`*: Rejected because user explicitly chose cross-session persistence for Accept.

## Decision 2: Preventing Cookie Restoration & Transmission While Declined

- **Decision**: Enforce consent at three defense-in-depth layers:
  1. **`AuthViewModel`**: Accepts an optional `ICookieConsentReader` (DIP/ISP). When `!hasAcceptedCookies()`, `initialize()` skips `GET /api/auth/me` and sets `user = null`, while `login()` and `register()` refuse to call the API and report a clear message.
  2. **`ApiClient`**: Accepts an optional `ICookieConsentReader`. When `!hasAcceptedCookies()`, requests use `credentials: 'omit'` and attach header `X-Cookie-Consent: declined`, **except** `POST /api/auth/logout`, which always sends `credentials: 'include'` so the browser can receive `Set-Cookie` expiry headers to clear any pre-existing `HttpOnly` `mh_session` cookie.
  3. **`AuthController` (Backend)**: Rejects `POST /api/auth/login`, `POST /api/auth/register`, and `GET /api/auth/oauth/:provider` with HTTP `403` and zero `Set-Cookie` headers whenever `X-Cookie-Consent: declined` header (or `?cookieConsent=declined` query parameter) is present. `POST /api/auth/logout` always clears both `mh_session` and `mh_oauth_state` cookies and returns `204`.
- **Rationale**:
  - Guarantees zero cookies are sent, accepted, or issued when the user has not consented, even if a stale `mh_session` cookie existed from before consent was revoked.
  - Leaving `consentReader` optional in `AuthViewModel` and `ApiClient` (defaulting to permitted when omitted in isolated tests) and requiring explicit `X-Cookie-Consent: declined` on the backend preserves 100% compatibility with Swagger UI and existing backend integration / unit tests without weakening a single assertion.
- **Alternatives considered**:
  - *Requiring `X-Cookie-Consent: accepted` on every backend auth call*: Rejected because Swagger UI and direct API consumers do not operate inside the SPA cookie modal flow and existing backend integration tests expect direct `/api/auth/*` calls to work.
  - *Frontend-only enforcement*: Rejected because backend defense-in-depth ensures no `Set-Cookie` header can be emitted for a declined client.

## Decision 3: Blocking Entry Modal & Overlay Coordination

- **Decision**:
  - Render `CookieConsentModal` above all other modals (`z-index` higher than `AuthModal`, `ResumeDraftModal`, and `GuidedTourOverlay`).
  - While `cookieState.isModalOpen` is `true`, suppress `GuidedTourOverlay`'s welcome prompt and defer `ResumeDraftModal` so the visitor never sees stacked competing modals on `/builder/species`.
  - When `status === 'pending'` (initial entry), `canDismiss` is `false`: no close button is rendered, backdrop clicks do nothing, and `Escape` does nothing.
  - When reopened via Footer **Cookie settings** after a decision (`status !== 'pending'`), `canDismiss` is `true`: close button (`✕`), backdrop click, and `Escape` close the settings modal without changing the current preference.
- **Rationale**: Directly matches user requirement A4 (blocking centered modal on entry + Footer Cookie settings to change/revoke later) while avoiding overlay collisions on Builder entry.
- **Alternatives considered**:
  - *Non-blocking bottom banner*: Rejected per user clarification A4.

## Decision 4: Compatibility with Pre-Existing Unrelated Playwright E2E Suites

- **Decision**: Add a lightweight Playwright helper `apps/frontend/tests/e2e/helpers/cookieConsent.ts` (`seedAcceptedCookieConsent(page)`) that uses `page.addInitScript` to pre-populate `magpies_hoard_cookie_consent_v1` in `localStorage` before navigation for the 12 pre-existing feature E2E suites (`home.spec.ts`, `auth.spec.ts`, `rules.spec.ts`, `builder-*.spec.ts`, `my-characters.spec.ts`, `live-sheet.spec.ts`), while keeping every existing assertion completely unchanged. Add a brand-new `apps/frontend/tests/e2e/cookie-consent.spec.ts` that starts with empty storage (no helper) to thoroughly verify the fresh-entry blocking modal and every consent/decline/revoke scenario.
- **Rationale**: A blocking entry modal intentionally blocks interaction on fresh browser sessions. Pre-seeding accepted consent in unrelated feature E2E fixtures models a returning consented user without altering or weakening any existing feature assertions.
