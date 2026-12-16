# Feature Specification: Cookie Consent Popup & Login Persistence Gate

**Feature Branch**: `feature/003-cookie-consent`

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "Create a cookie pop-up, that runs as soon as a user joins the website. The popup should remember the choice made, so it doesn't pop up multible times per session. We should not remember any cookies or log-in information if the user has not said yes to cookies."

## Clarifications

### Session 2026-12-14

- Q: When a user declines cookies (or has not accepted yet), how should sign-in and account features behave? → A: Block all sign-in, registration, and Google sign-in until cookies are accepted, displaying a clear message with an option to accept cookies.
- Q: How should the user's cookie popup choice be remembered? → A: Remember "Accept" across browser sessions, and remember "Decline" for the current browser session only (with zero cookies set).
- Q: What should happen to unsaved character drafts and Guided Tour progress when cookies are declined? → A: Only block cookies and login persistence — keep unsaved character drafts and Guided Tour progress working normally.
- Q: How should the cookie pop-up be displayed, and should users be able to change their choice later? → A: Blocking centered modal on entry (must choose before using the site) plus a "Cookie settings" link in the footer to reopen and change or revoke the choice later.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Choose Cookie Preferences on First Entry (Priority: P1)

As soon as a visitor lands on any page of Magpies Hoard without a recorded cookie preference, a blocking centered modal appears immediately explaining how Magpies Hoard uses cookies (specifically for account sign-in and keeping users logged in) and offering clear **Accept cookies** and **Decline cookies** choices. The visitor must select one of these options before interacting with the rest of the website. Once a choice is made, the dialog closes and does not appear again during that session.

**Why this priority**: This is the foundational entry experience and privacy gate that enforces informed user consent before any cookies are used.

**Independent Test**: Open the website in a fresh browser session, verify the blocking centered modal appears immediately on entry, verify clicking outside or pressing Escape does not dismiss it, then test both accepting (persists across reloads and new sessions) and declining (persists across route navigation and reloads within the same session without setting any cookies, and reappears in a brand-new session).

**Acceptance Scenarios**:

1. **Given** a visitor arrives on any route (`/`, `/builder/species`, `/rules`, `/characters`) with no saved cookie preference, **When** the page loads, **Then** a blocking centered cookie consent modal is displayed immediately over the page and prevents interaction with underlying page content until a choice is made.
2. **Given** the initial blocking cookie consent modal is open, **When** the visitor clicks the backdrop or presses Escape, **Then** the modal remains open until the visitor explicitly chooses Accept or Decline.
3. **Given** the cookie consent modal is open, **When** the visitor selects **Accept cookies**, **Then** the modal closes immediately, the website becomes interactive, and the modal does not reappear on navigation, page reload, or subsequent browser sessions.
4. **Given** the cookie consent modal is open, **When** the visitor selects **Decline cookies**, **Then** the modal closes immediately, zero cookies are stored in the browser, and the modal does not reappear during page navigation or page reloads within the same browser session.
5. **Given** a visitor previously selected **Decline cookies**, **When** they close the browser session and open a fresh session, **Then** the cookie consent modal appears again on entry.
6. **Given** a visitor has selected **Decline cookies**, **When** they use the Character Builder or the Beginner Guided Tour, **Then** unsaved character drafts and Guided Tour progress continue to work normally without interruption.

---

### User Story 2 - Block Login, Account Creation, and Remembered Sessions Without Cookie Consent (Priority: P1)

When a visitor has not accepted cookies (either before making a choice or after declining cookies), Magpies Hoard must not store any cookies and must not remember or restore any login session. Attempting to sign in, create an account, or continue with Google is blocked and displays a clear explanation alongside a direct action to accept cookies and unlock account features.

**Why this priority**: Enforces the core privacy promise that no cookies or login information are remembered or created unless the user explicitly consents to cookies.

**Independent Test**: Decline cookies on entry, verify zero cookies exist and the visitor is signed out, click **Sign in** in the navigation bar (or try saving a character from the builder summary), verify sign-in/account creation/Google sign-in are blocked with an explanation and an **Accept cookies** action, then click **Accept cookies** and verify account authentication unlocks immediately.

**Acceptance Scenarios**:

1. **Given** a visitor has not accepted cookies (choice pending or declined), **When** the website loads, **Then** no previously authenticated session is restored and the visitor is treated as signed out.
2. **Given** a visitor has declined cookies, **When** they open the Sign In dialog (from the navigation bar, My Characters, Live Character Sheet, or Character Builder save gate), **Then** email/password sign-in, account creation, and Google sign-in are blocked, and the dialog displays a clear message explaining that accepting cookies is required along with an **Accept cookies** button.
3. **Given** the visitor is viewing the cookie-required message inside the Sign In dialog, **When** they click **Accept cookies**, **Then** cookie consent is updated to Accepted, the preference is persisted across sessions, and the Sign In, Create Account, and Continue with Google controls become immediately usable.
4. **Given** an authentication request is submitted to the system while cookie consent is explicitly declined, **When** the system processes the request, **Then** the request is rejected with a clear error message and zero cookies are issued.

---

### User Story 3 - Review, Change, or Revoke Cookie Preferences via Footer Settings (Priority: P2)

A visitor can revisit their cookie choice at any time by clicking a **Cookie settings** link in the website footer. Reopening the modal shows the visitor's current status and lets them switch between Accepted and Declined — or close the dialog without changing their existing choice. Revoking consent while signed in immediately signs the user out and clears all authentication cookies and account state.

**Why this priority**: Gives users ongoing control over their privacy preference after the initial entry prompt, including the ability to opt in later or revoke consent at any time.

**Independent Test**: Accept cookies and sign in, click **Cookie settings** in the footer, verify the modal opens with a close option and shows current status, select **Decline cookies**, and verify the user is immediately signed out, all session cookies are cleared, and reloading the page keeps them signed out without re-prompting during the same session.

**Acceptance Scenarios**:

1. **Given** any visitor has already made a cookie choice, **When** they click **Cookie settings** in the footer, **Then** the cookie consent modal reopens showing their current preference and offering Accept, Decline, and a way to close without changing their existing choice.
2. **Given** a signed-in user reopens **Cookie settings** from the footer, **When** they select **Decline cookies**, **Then** the user is immediately signed out, all authentication cookies are cleared, private account views (such as My Characters and Live Character Sheet) return to their signed-out state, and no login information remains remembered on reload.
3. **Given** a visitor who previously declined cookies reopens **Cookie settings** from the footer, **When** they select **Accept cookies**, **Then** the modal closes, consent is remembered across sessions, and sign-in, account creation, and Google sign-in become available.
4. **Given** a visitor who already made a choice reopens **Cookie settings**, **When** they close the modal via the close button or Escape without clicking Accept or Decline, **Then** their existing cookie preference remains unchanged.

---

### Edge Cases

- **Unresolved choice on initial visit**: Reloading the page without clicking Accept or Decline still presents the blocking cookie consent modal.
- **Pre-existing session cookie before consent**: If a browser already holds an old session cookie when the user visits without an Accepted consent record, the website does not restore the signed-in session; if the user clicks Decline, any existing session cookie is explicitly cleared.
- **Guided Tour and Resume Draft modal coexistence**: While the initial blocking cookie consent modal is open on `/builder/species`, neither the Guided Tour welcome prompt nor other competing prompts interfere with the visitor completing their cookie choice first.
- **Builder save gate while cookies are declined**: If a visitor builds a character while cookies are declined and clicks "Finish & Open Sheet", their unsaved character draft is still preserved locally and the Sign In dialog opens showing the cookie-required notice with an **Accept cookies** button so they do not lose their character work if they choose to opt in.
- **Storage unavailable / private browsing errors**: If browser storage throws an error or is restricted, the app degrades safely in memory for the current page visit without crashing, and defaults to not allowing cookies until accepted.
- **Physical Dice First compliance**: Neither the cookie consent modal nor the footer link introduces any digital dice roller or randomizer control.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST present a blocking centered cookie consent modal immediately upon loading any website route whenever the visitor has no recorded cookie preference.
- **FR-002**: On initial entry (when no preference has been recorded yet), the cookie consent modal MUST prevent interaction with the underlying website and MUST NOT be dismissible via backdrop click or Escape until the visitor explicitly selects either **Accept cookies** or **Decline cookies**.
- **FR-003**: When a visitor selects **Accept cookies**, the system MUST close the modal and remember the Accepted preference across page navigations, page reloads, and future browser sessions.
- **FR-004**: When a visitor selects **Decline cookies**, the system MUST close the modal, store zero cookies, and remember the Declined preference for the current browser session only (across route changes and page reloads in that session) so the modal does not reappear multiple times per session.
- **FR-005**: When a visitor has not accepted cookies (status is pending or declined), the system MUST NOT restore any remembered login session on page load and MUST NOT create or persist any authentication cookies.
- **FR-006**: When a visitor has not accepted cookies, the system MUST block email/password sign-in, account registration, and Google sign-in, displaying a clear explanation inside the sign-in dialog along with a direct **Accept cookies** action that grants consent and immediately unlocks authentication.
- **FR-007**: When an authentication request (sign-in, registration, or OAuth initiation) explicitly indicates declined cookie consent, the server MUST reject the request with an appropriate forbidden status and MUST NOT issue any session or OAuth state cookies.
- **FR-008**: Declining or revoking cookie consent MUST NOT disable or clear unsaved character builder drafts or beginner Guided Tour progress.
- **FR-009**: The website footer MUST include a **Cookie settings** button/link visible on all pages that reopens the cookie consent modal so the visitor can review or change their preference at any time.
- **FR-010**: When reopened via **Cookie settings** after an initial choice has already been made, the modal MUST indicate the visitor's current choice and allow closing (via close button, backdrop click, or Escape) without altering the existing choice.
- **FR-011**: When a visitor changes their preference from Accepted to Declined (revoking consent), the system MUST remove the cross-session acceptance record, record the Declined choice for the current session only, immediately sign the user out if authenticated, clear all authentication cookies, and reset signed-in views to their signed-out state.
- **FR-012**: The cookie consent modal and all related controls MUST conform to the Hoard Dark Gold visual design system, support keyboard accessibility and clear screen-reader labels, and contain zero digital dice controls.

### Key Entities

- **Cookie Consent Decision**: Represents the visitor's current privacy choice.
  - Status values: `pending` (no choice recorded yet), `accepted` (user consented to cookies), `declined` (user declined cookies for the current session).
  - Persistence rules: `accepted` persists across browser sessions; `declined` persists only for the active browser session with zero cookies created; `pending` triggers the blocking entry modal.
  - Metadata: optional timestamp of when the choice was recorded and whether the settings modal was opened manually by the user.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of first-time visitors (no saved preference) see the blocking cookie consent modal immediately on entry across all public and protected routes before interacting with page controls.
- **SC-002**: Visitors who select Accept or Decline never see the cookie consent modal automatically reappear during the same browser session across navigation or page reloads (0 duplicate prompts per session).
- **SC-003**: Visitors who select Decline or have not yet chosen produce 0 browser cookies and 0 restored login sessions across all navigation, reload, and sign-in attempts.
- **SC-004**: 100% of sign-in, account creation, and Google sign-in attempts while cookies are declined are blocked with a clear recovery path that unlocks authentication in 1 click upon accepting cookies.
- **SC-005**: Revoking cookie consent via Footer **Cookie settings** clears the authenticated session and all authentication cookies within 1 user action, leaving 0 remembered login state after reload.
- **SC-006**: 100% of unsaved Character Builder draft persistence and Beginner Guided Tour workflows remain functional when cookies are declined.

## Assumptions

- Magpies Hoard currently uses cookies exclusively for authentication (keeping a signed-in session active and protecting third-party sign-in redirects) and uses no third-party advertising or analytics trackers; therefore a binary Accept / Decline cookie choice is clear and sufficient.
- Unsaved character drafts and Guided Tour state are explicitly kept outside the cookie-decline block per user confirmation.
- Direct API tools and automated backend integration tests that do not signal declined cookie consent continue to function normally; explicit consent rejection is enforced both in the web application and on the server when declined consent is signaled.
- Pre-existing automated user-flow tests that verify unrelated features (Home, Character Builder, Rules, Live Character Sheet, Sign In) simulate a visitor who has already accepted cookies so they continue verifying their target features cleanly, while a dedicated cookie-consent test suite validates the fresh-entry blocking modal and every consent path.
