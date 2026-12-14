# Data Model: Cookie Consent Popup & Login Persistence Gate

## Entities

### 1. `CookieConsentStatus` (Value Type)

```ts
export type CookieConsentStatus = 'pending' | 'accepted' | 'declined';
```

- `'pending'`: Visitor has not yet chosen Accept or Decline in this session (and has no cross-session Accept record). Blocking entry modal MUST be open and non-dismissible.
- `'accepted'`: Visitor explicitly accepted cookies. Persisted across browser sessions in `localStorage`. Authentication (Sign In, Create Account, Google OAuth) and session cookies are enabled.
- `'declined'`: Visitor explicitly declined cookies. Persisted for the current browser session only in `sessionStorage` with zero cookies. Authentication and session restoration are blocked.

### 2. `CookieConsentRecord` (Persisted Storage Payload)

```ts
export interface CookieConsentRecord {
  status: 'accepted' | 'declined';
  updatedAt: string; // ISO-8601 timestamp
}
```

#### Storage Mapping & Invariants

| Choice | `localStorage` (`magpies_hoard_cookie_consent_v1`) | `sessionStorage` (`magpies_hoard_cookie_consent_session_v1`) | Browser Cookies (`mh_session`, `mh_oauth_state`) |
|--------|-----------------------------------------------------|--------------------------------------------------------------|--------------------------------------------------|
| `pending` | Absent | Absent | Never set or restored |
| `accepted` | `{"status":"accepted","updatedAt":"..."}` | Removed / Absent | Allowed (`mh_session`, `mh_oauth_state`) |
| `declined` | Removed / Absent | `{"status":"declined","updatedAt":"..."}` | Cleared on decline; never set or sent |

- **Mutual Exclusion Invariant**: `saveAccepted()` MUST remove the session decline key before writing the persistent accept key; `saveDeclined()` MUST remove the persistent accept key before writing the session decline key.
- **Isolation Invariant**: Neither `magpies_hoard_builder_draft_v1` nor `magpies_hoard_tour_state_v1` in `localStorage` is ever modified or cleared by cookie consent operations.

### 3. `CookieConsentSnapshot` (ViewModel Observable State)

```ts
export interface CookieConsentSnapshot {
  status: CookieConsentStatus;
  hasAcceptedCookies: boolean; // status === 'accepted'
  hasDecided: boolean;         // status !== 'pending'
  isModalOpen: boolean;        // status === 'pending' || isSettingsOpen
  canDismiss: boolean;         // status !== 'pending' && isSettingsOpen
  updatedAt: string | null;
}
```

## State Transitions

```text
                ┌──────────────────────────────────────────────┐
                │                  pending                     │
                │  isModalOpen: true, canDismiss: false        │
                └──────────────┬───────────────┬───────────────┘
                               │               │
                      accept() │               │ decline()
                               ▼               ▼
    ┌──────────────────────────────────┐   ┌──────────────────────────────────┐
    │            accepted              │   │            declined              │
    │ localStorage: accepted           │   │ sessionStorage: declined         │
    │ sessionStorage: cleared          │   │ localStorage: cleared            │
    │ isModalOpen: false               │   │ auth cookies: cleared            │
    └───────┬──────────────────▲───────┘   └───────┬──────────────────▲───────┘
            │                  │                   │                  │
 openSettings()        accept() /           openSettings()     decline() /
            │          closeSettings()             │           closeSettings()
            ▼                  │                   ▼                  │
    ┌──────────────────────────────────┐   ┌──────────────────────────────────┐
    │     accepted (settings open)     │   │     declined (settings open)     │
    │ isModalOpen: true                │   │ isModalOpen: true                │
    │ canDismiss: true                 │   │ canDismiss: true                 │
    └────────────────┬─────────────────┘   └────────────────┬─────────────────┘
                     │                                      │
                     │ decline()                            │ accept()
                     │ (clears localStorage,                │ (clears sessionStorage,
                     │  writes sessionStorage,              │  writes localStorage,
                     │  logs out & clears cookies)          │  unlocks auth)
                     └──────────────────► declined          └──────────────────► accepted
```
