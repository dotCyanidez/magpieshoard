# Interface Contracts: Cookie Consent Popup & Login Persistence Gate

## 1. Frontend Model Contract (`apps/frontend/src/models/cookieConsentModel.ts`)

```ts
export const COOKIE_CONSENT_LOCAL_KEY = 'magpies_hoard_cookie_consent_v1';
export const COOKIE_CONSENT_SESSION_KEY = 'magpies_hoard_cookie_consent_session_v1';

export type CookieConsentStatus = 'pending' | 'accepted' | 'declined';

export interface CookieConsentRecord {
  status: 'accepted' | 'declined';
  updatedAt: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Narrow read-only interface injected into AuthViewModel & ApiClient (SOLID ISP/DIP). */
export interface ICookieConsentReader {
  getStatus(): CookieConsentStatus;
  hasAcceptedCookies(): boolean;
}

export interface ICookieConsentStorageModel {
  load(): CookieConsentRecord | null;
  saveAccepted(updatedAt?: string): CookieConsentRecord;
  saveDeclined(updatedAt?: string): CookieConsentRecord;
  clear(): void;
}

export class CookieConsentStorageModel implements ICookieConsentStorageModel {
  public constructor(
    persistentStorage?: StorageLike | null,
    sessionStorage?: StorageLike | null,
  );
  public load(): CookieConsentRecord | null;
  public saveAccepted(updatedAt?: string): CookieConsentRecord;
  public saveDeclined(updatedAt?: string): CookieConsentRecord;
  public clear(): void;
}
```

## 2. Frontend ViewModel Contract (`apps/frontend/src/viewmodels/cookieConsentViewModel.ts`)

```ts
export interface CookieConsentSnapshot {
  status: CookieConsentStatus;
  hasAcceptedCookies: boolean;
  hasDecided: boolean;
  isModalOpen: boolean;
  canDismiss: boolean;
  updatedAt: string | null;
}

export class CookieConsentViewModel implements ICookieConsentReader {
  public constructor(storage?: ICookieConsentStorageModel);
  public subscribe(listener: () => void): () => void;
  public getSnapshot(): CookieConsentSnapshot;
  public getStatus(): CookieConsentStatus;
  public hasAcceptedCookies(): boolean;
  public accept(): void;
  public decline(): void;
  public openSettings(): void;
  public closeSettings(): void;
  public syncFromStorage(): CookieConsentStatus;
}

export const sharedCookieConsentViewModel: CookieConsentViewModel;
export function useCookieConsentViewModel(): {
  vm: CookieConsentViewModel;
  state: CookieConsentSnapshot;
};
```

### Behavioral Guarantees

- Initial construction loads from `ICookieConsentStorageModel.load()`:
  - If `null` → `status: 'pending'`, `isModalOpen: true`, `canDismiss: false`, `hasAcceptedCookies: false`, `hasDecided: false`.
  - If `{ status: 'accepted', updatedAt }` → `status: 'accepted'`, `isModalOpen: false`, `canDismiss: false`, `hasAcceptedCookies: true`, `hasDecided: true`.
  - If `{ status: 'declined', updatedAt }` → `status: 'declined'`, `isModalOpen: false`, `canDismiss: false`, `hasAcceptedCookies: false`, `hasDecided: true`.
- `closeSettings()` MUST be a no-op while `status === 'pending'` (blocking entry modal cannot be dismissed).
- `openSettings()` sets `isModalOpen: true` (and `canDismiss: true` when `status !== 'pending'`).
- `accept()` persists Accepted in `persistentStorage`, removes any session decline key, closes modal, notifies listeners.
- `decline()` removes any persistent accept key, persists Declined in `sessionStorage`, closes modal, notifies listeners.

## 3. Frontend Auth & API Client Integration Contract

### `ApiClient` (`apps/frontend/src/models/apiClient.ts`)

- Constructor: `public constructor(baseUrl?: string, consentReader?: ICookieConsentReader)`
- When `consentReader` is provided and `!consentReader.hasAcceptedCookies()`:
  - For all paths **except** `POST /api/auth/logout`:
    - Sends `credentials: 'omit'`
    - Attaches header `X-Cookie-Consent: declined`
  - For `POST /api/auth/logout`:
    - Sends `credentials: 'include'` (allowing the browser to clear any existing `HttpOnly` `mh_session` cookie) without `X-Cookie-Consent: declined`.

### `AuthViewModel` (`apps/frontend/src/viewmodels/authViewModel.ts`)

- Constructor: `public constructor(authModel: IAuthModel, consentReader?: ICookieConsentReader)`
- When `consentReader` is omitted, defaults to cookies accepted (preserves standalone unit tests).
- When `consentReader` is provided and `!consentReader.hasAcceptedCookies()`:
  - `initialize()` does NOT call `authModel.getMe()`, sets `user = null`, `isLoading = false`.
  - `login()` does NOT call `authModel.login()`, sets `error = 'Please accept cookies to sign in.'`.
  - `register()` does NOT call `authModel.register()`, sets `error = 'Please accept cookies to create an account.'`.
- New methods:
  - `clearLocalSession(): void` — invalidates in-flight auth requests, clears `user`, `error`, and `isLoading` locally without issuing a network request.
  - `revokeSessionForDeclinedCookies(): Promise<void>` — invalidates in-flight auth requests, immediately clears `user` and `error`, and calls `authModel.logout()` (swallowing network/HTTP errors so revocation always completes locally).

## 4. Frontend View Contracts

### `CookieConsentModal` (`apps/frontend/src/views/modals/CookieConsentModal.tsx`)

- Props:
  ```ts
  export interface CookieConsentModalProps {
    state: CookieConsentSnapshot;
    onAccept: () => void;
    onDecline: () => void;
    onClose: () => void;
  }
  ```
- Renders `null` when `!state.isModalOpen`.
- When open:
  - Dialog container has `role="dialog"`, `aria-modal="true"`, `aria-labelledby="cookie-consent-title"`, `data-testid="cookie-consent-modal"`.
  - Heading `#cookie-consent-title`: `Cookie preferences`.
  - Action buttons: `Accept cookies` (primary gold) and `Decline cookies` (secondary).
  - When `state.canDismiss` is `false`: no close button rendered; Escape key and backdrop clicks do NOT call `onClose`.
  - When `state.canDismiss` is `true`: renders close button (`aria-label="Close cookie settings"`), displays current preference status (`Accepted` or `Declined`), and Escape key / backdrop click call `onClose`.

### `AuthModal` (`apps/frontend/src/views/modals/AuthModal.tsx`)

- Additional optional props:
  - `cookiesAccepted?: boolean` (defaults to `true`)
  - `onAcceptCookies?: () => void`
- When `cookiesAccepted === false`:
  - Renders cookie-required notice (`data-testid="auth-cookie-gate"`) explaining that cookies are required to sign in, create an account, or continue with Google.
  - Renders an `Accept cookies` button that calls `onAcceptCookies?.()`.
  - Does NOT render an active Google OAuth link or interactive email/password login/register submission form until `cookiesAccepted` is `true`.

### `Footer` (`apps/frontend/src/views/components/Footer.tsx`)

- Optional prop: `onOpenCookieSettings?: () => void`
- Renders a `Cookie settings` button that calls `onOpenCookieSettings?.()`.

## 5. Backend REST Contract (`apps/backend/src/controllers/authController.ts` & `openapi.yaml`)

- Header: `X-Cookie-Consent` (optional; value `'declined'` or `'false'`, case-insensitive) or query parameter `cookieConsent=declined` on OAuth initiation.
- Endpoints enforcing consent:
  - `POST /api/auth/register`
  - `POST /api/auth/login`
  - `GET /api/auth/me`
  - `GET /api/auth/oauth/:provider`
  - `GET /api/auth/oauth/:provider/callback`
- When declined consent is signaled:
  - Response status: `403 Forbidden`
  - Body: `{ "error": "Cookie consent is required to sign in, register, or use Google OAuth.", "message": "Cookie consent is required to sign in, register, or use Google OAuth." }`
  - `Set-Cookie` header MUST NOT be present.
- `POST /api/auth/logout`:
  - Always succeeds with `204 No Content`, clears both `mh_session` and `mh_oauth_state` cookies regardless of `X-Cookie-Consent` header.
