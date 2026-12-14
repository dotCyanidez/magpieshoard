import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClient } from '../../src/models/apiClient.js';
import type { IAuthModel } from '../../src/models/authModel.js';
import {
  COOKIE_CONSENT_LOCAL_KEY,
  COOKIE_CONSENT_SESSION_KEY,
  CookieConsentStorageModel,
  type CookieConsentStatus,
  type ICookieConsentReader,
  type StorageLike,
} from '../../src/models/cookieConsentModel.js';
import { AuthViewModel } from '../../src/viewmodels/authViewModel.js';
import { CookieConsentViewModel } from '../../src/viewmodels/cookieConsentViewModel.js';

const BUILDER_DRAFT_KEY = 'magpies_hoard_builder_draft_v1';
const TOUR_STATE_KEY = 'magpies_hoard_tour_state_v1';

const MOCK_USER = {
  id: '11111111-2222-3333-4444-555555555555',
  email: 'adventurer@magpies-hoard.test',
  displayName: 'Kestrel',
  linkedProviders: [] as string[],
  createdAt: '2026-12-14T12:00:00.000Z',
};

function createMemoryStorage(initialEntries: Record<string, string> = {}): StorageLike & {
  store: Map<string, string>;
} {
  const store = new Map<string, string>(Object.entries(initialEntries));
  return {
    store,
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      store.delete(key);
    }),
  };
}

function createConsentReader(status: CookieConsentStatus): ICookieConsentReader {
  return {
    getStatus: () => status,
    hasAcceptedCookies: () => status === 'accepted',
  };
}

function createMockAuthModel(overrides: Partial<IAuthModel> = {}): IAuthModel {
  return {
    getMe: vi.fn().mockResolvedValue(null),
    register: vi.fn().mockResolvedValue({ user: MOCK_USER, token: 'mock-jwt-token' }),
    login: vi.fn().mockResolvedValue({ user: MOCK_USER, token: 'mock-jwt-token' }),
    logout: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function getHeaderValue(headers: RequestInit['headers'], headerName: string): string | null {
  if (!headers) return null;
  const target = headerName.toLowerCase();
  if (headers instanceof Headers) {
    return headers.get(headerName);
  }
  if (Array.isArray(headers)) {
    const match = headers.find(([key]) => key?.toLowerCase() === target);
    return match?.[1] ?? null;
  }
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === target) {
      return value;
    }
  }
  return null;
}

describe('Spec 003 — CookieConsentStorageModel', () => {
  it('uses the contracted storage keys and returns null when both storages are empty', () => {
    const persistent = createMemoryStorage();
    const session = createMemoryStorage();
    const model = new CookieConsentStorageModel(persistent, session);

    expect(COOKIE_CONSENT_LOCAL_KEY).toBe('magpies_hoard_cookie_consent_v1');
    expect(COOKIE_CONSENT_SESSION_KEY).toBe('magpies_hoard_cookie_consent_session_v1');
    expect(model.load()).toBeNull();
  });

  it('saveAccepted() writes COOKIE_CONSENT_LOCAL_KEY to persistent storage and removes COOKIE_CONSENT_SESSION_KEY from session storage', () => {
    const persistent = createMemoryStorage();
    const session = createMemoryStorage({
      [COOKIE_CONSENT_SESSION_KEY]: JSON.stringify({
        status: 'declined',
        updatedAt: '2026-12-14T10:00:00.000Z',
      }),
    });
    const model = new CookieConsentStorageModel(persistent, session);
    const timestamp = '2026-12-14T12:30:00.000Z';

    const record = model.saveAccepted(timestamp);

    expect(record).toEqual({ status: 'accepted', updatedAt: timestamp });
    expect(session.removeItem).toHaveBeenCalledWith(COOKIE_CONSENT_SESSION_KEY);
    expect(session.store.has(COOKIE_CONSENT_SESSION_KEY)).toBe(false);
    expect(persistent.setItem).toHaveBeenCalledWith(COOKIE_CONSENT_LOCAL_KEY, expect.any(String));
    expect(JSON.parse(persistent.store.get(COOKIE_CONSENT_LOCAL_KEY)!)).toEqual({
      status: 'accepted',
      updatedAt: timestamp,
    });
    expect(model.load()).toEqual({ status: 'accepted', updatedAt: timestamp });
  });

  it('saveDeclined() writes COOKIE_CONSENT_SESSION_KEY to session storage, removes COOKIE_CONSENT_LOCAL_KEY, and leaves builder draft & tour state untouched', () => {
    const draftValue = JSON.stringify({ payload: { name: 'Rowan' }, pendingAutoSave: false });
    const tourValue = JSON.stringify({ hasSeenWelcome: true, completed: false, dismissed: false });
    const persistent = createMemoryStorage({
      [COOKIE_CONSENT_LOCAL_KEY]: JSON.stringify({
        status: 'accepted',
        updatedAt: '2026-12-14T10:00:00.000Z',
      }),
      [BUILDER_DRAFT_KEY]: draftValue,
      [TOUR_STATE_KEY]: tourValue,
    });
    const session = createMemoryStorage();
    const model = new CookieConsentStorageModel(persistent, session);
    const timestamp = '2026-12-14T13:00:00.000Z';

    const record = model.saveDeclined(timestamp);

    expect(record).toEqual({ status: 'declined', updatedAt: timestamp });
    expect(persistent.removeItem).toHaveBeenCalledWith(COOKIE_CONSENT_LOCAL_KEY);
    expect(persistent.store.has(COOKIE_CONSENT_LOCAL_KEY)).toBe(false);
    expect(persistent.store.get(BUILDER_DRAFT_KEY)).toBe(draftValue);
    expect(persistent.store.get(TOUR_STATE_KEY)).toBe(tourValue);

    expect(session.setItem).toHaveBeenCalledWith(COOKIE_CONSENT_SESSION_KEY, expect.any(String));
    expect(JSON.parse(session.store.get(COOKIE_CONSENT_SESSION_KEY)!)).toEqual({
      status: 'declined',
      updatedAt: timestamp,
    });
    expect(model.load()).toEqual({ status: 'declined', updatedAt: timestamp });
  });

  it('clear() removes both persistent and session consent keys without touching unrelated localStorage keys', () => {
    const draftValue = JSON.stringify({ payload: { name: 'Lyra' }, pendingAutoSave: false });
    const persistent = createMemoryStorage({
      [COOKIE_CONSENT_LOCAL_KEY]: JSON.stringify({
        status: 'accepted',
        updatedAt: '2026-12-14T10:00:00.000Z',
      }),
      [BUILDER_DRAFT_KEY]: draftValue,
    });
    const session = createMemoryStorage({
      [COOKIE_CONSENT_SESSION_KEY]: JSON.stringify({
        status: 'declined',
        updatedAt: '2026-12-14T11:00:00.000Z',
      }),
    });
    const model = new CookieConsentStorageModel(persistent, session);

    model.clear();

    expect(persistent.removeItem).toHaveBeenCalledWith(COOKIE_CONSENT_LOCAL_KEY);
    expect(session.removeItem).toHaveBeenCalledWith(COOKIE_CONSENT_SESSION_KEY);
    expect(persistent.store.has(COOKIE_CONSENT_LOCAL_KEY)).toBe(false);
    expect(session.store.has(COOKIE_CONSENT_SESSION_KEY)).toBe(false);
    expect(persistent.store.get(BUILDER_DRAFT_KEY)).toBe(draftValue);
    expect(model.load()).toBeNull();
  });

  it('gracefully handles throwing or corrupted storage implementations without throwing', () => {
    const throwingStorage: StorageLike = {
      getItem: vi.fn(() => {
        throw new Error('SecurityError: Storage is disabled in private browsing');
      }),
      setItem: vi.fn(() => {
        throw new Error('QuotaExceededError');
      }),
      removeItem: vi.fn(() => {
        throw new Error('SecurityError');
      }),
    };

    const throwingModel = new CookieConsentStorageModel(throwingStorage, throwingStorage);
    expect(() => throwingModel.load()).not.toThrow();
    expect(throwingModel.load()).toBeNull();
    expect(() => throwingModel.saveAccepted('2026-12-14T14:00:00.000Z')).not.toThrow();
    expect(() => throwingModel.saveDeclined('2026-12-14T14:05:00.000Z')).not.toThrow();
    expect(() => throwingModel.clear()).not.toThrow();

    const corruptedPersistent = createMemoryStorage({
      [COOKIE_CONSENT_LOCAL_KEY]: '{not-valid-json',
    });
    const corruptedSession = createMemoryStorage({
      [COOKIE_CONSENT_SESSION_KEY]: '{"status":"unknown"}',
    });
    const corruptedModel = new CookieConsentStorageModel(corruptedPersistent, corruptedSession);
    expect(corruptedModel.load()).toBeNull();
  });
});

describe('Spec 003 — CookieConsentViewModel', () => {
  it('starts in blocking pending state when storage is empty', () => {
    const storage = new CookieConsentStorageModel(createMemoryStorage(), createMemoryStorage());
    const vm = new CookieConsentViewModel(storage);
    const snapshot = vm.getSnapshot();

    expect(snapshot).toEqual({
      status: 'pending',
      hasAcceptedCookies: false,
      hasDecided: false,
      isModalOpen: true,
      canDismiss: false,
      updatedAt: null,
    });
    expect(vm.getStatus()).toBe('pending');
    expect(vm.hasAcceptedCookies()).toBe(false);
  });

  it('closeSettings() is a no-op while status is pending', () => {
    const storage = new CookieConsentStorageModel(createMemoryStorage(), createMemoryStorage());
    const vm = new CookieConsentViewModel(storage);
    const listener = vi.fn();
    vm.subscribe(listener);

    vm.closeSettings();

    const snapshot = vm.getSnapshot();
    expect(snapshot.status).toBe('pending');
    expect(snapshot.isModalOpen).toBe(true);
    expect(snapshot.canDismiss).toBe(false);
    expect(listener).not.toHaveBeenCalled();
  });

  it('accept() transitions to accepted, closes modal, notifies subscribers, and persists via saveAccepted()', () => {
    const persistent = createMemoryStorage();
    const session = createMemoryStorage();
    const storage = new CookieConsentStorageModel(persistent, session);
    const saveAcceptedSpy = vi.spyOn(storage, 'saveAccepted');
    const vm = new CookieConsentViewModel(storage);
    const listener = vi.fn();
    vm.subscribe(listener);

    vm.accept();

    const snapshot = vm.getSnapshot();
    expect(saveAcceptedSpy).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(snapshot.status).toBe('accepted');
    expect(snapshot.hasAcceptedCookies).toBe(true);
    expect(snapshot.hasDecided).toBe(true);
    expect(snapshot.isModalOpen).toBe(false);
    expect(snapshot.canDismiss).toBe(false);
    expect(snapshot.updatedAt).toBeTruthy();
    expect(vm.getStatus()).toBe('accepted');
    expect(vm.hasAcceptedCookies()).toBe(true);
    expect(persistent.store.has(COOKIE_CONSENT_LOCAL_KEY)).toBe(true);
    expect(session.store.has(COOKIE_CONSENT_SESSION_KEY)).toBe(false);
  });

  it('decline() transitions to declined, closes modal, notifies subscribers, and persists via saveDeclined()', () => {
    const persistent = createMemoryStorage();
    const session = createMemoryStorage();
    const storage = new CookieConsentStorageModel(persistent, session);
    const saveDeclinedSpy = vi.spyOn(storage, 'saveDeclined');
    const vm = new CookieConsentViewModel(storage);
    const listener = vi.fn();
    vm.subscribe(listener);

    vm.decline();

    const snapshot = vm.getSnapshot();
    expect(saveDeclinedSpy).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(snapshot.status).toBe('declined');
    expect(snapshot.hasAcceptedCookies).toBe(false);
    expect(snapshot.hasDecided).toBe(true);
    expect(snapshot.isModalOpen).toBe(false);
    expect(snapshot.canDismiss).toBe(false);
    expect(snapshot.updatedAt).toBeTruthy();
    expect(vm.getStatus()).toBe('declined');
    expect(vm.hasAcceptedCookies()).toBe(false);
    expect(session.store.has(COOKIE_CONSENT_SESSION_KEY)).toBe(true);
    expect(persistent.store.has(COOKIE_CONSENT_LOCAL_KEY)).toBe(false);
  });

  it('openSettings() after a decision opens a dismissible modal and closeSettings() closes it without altering status', () => {
    const storage = new CookieConsentStorageModel(createMemoryStorage(), createMemoryStorage());
    const vm = new CookieConsentViewModel(storage);

    vm.accept();
    expect(vm.getSnapshot().isModalOpen).toBe(false);

    vm.openSettings();
    expect(vm.getSnapshot().isModalOpen).toBe(true);
    expect(vm.getSnapshot().canDismiss).toBe(true);
    expect(vm.getSnapshot().status).toBe('accepted');

    vm.closeSettings();
    expect(vm.getSnapshot().isModalOpen).toBe(false);
    expect(vm.getSnapshot().canDismiss).toBe(false);
    expect(vm.getSnapshot().status).toBe('accepted');

    vm.openSettings();
    vm.decline();
    expect(vm.getSnapshot().status).toBe('declined');
    expect(vm.getSnapshot().isModalOpen).toBe(false);

    vm.openSettings();
    expect(vm.getSnapshot().isModalOpen).toBe(true);
    expect(vm.getSnapshot().canDismiss).toBe(true);
    vm.closeSettings();
    expect(vm.getSnapshot().isModalOpen).toBe(false);
    expect(vm.getSnapshot().status).toBe('declined');
  });

  it('re-initializing a new CookieConsentViewModel from storage restores accepted or declined with isModalOpen false', () => {
    const persistent = createMemoryStorage();
    const session = createMemoryStorage();
    const storage = new CookieConsentStorageModel(persistent, session);

    const firstVm = new CookieConsentViewModel(storage);
    firstVm.accept();

    const restoredAcceptedVm = new CookieConsentViewModel(storage);
    expect(restoredAcceptedVm.getSnapshot()).toMatchObject({
      status: 'accepted',
      hasAcceptedCookies: true,
      hasDecided: true,
      isModalOpen: false,
      canDismiss: false,
    });

    restoredAcceptedVm.decline();

    const restoredDeclinedVm = new CookieConsentViewModel(storage);
    expect(restoredDeclinedVm.getSnapshot()).toMatchObject({
      status: 'declined',
      hasAcceptedCookies: false,
      hasDecided: true,
      isModalOpen: false,
      canDismiss: false,
    });
  });
});

describe('Spec 003 — ApiClient with injected ICookieConsentReader', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends credentials: "omit" and X-Cookie-Consent: declined on normal requests when cookies are not accepted', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const client = new ApiClient('http://localhost:3001', createConsentReader('declined'));

    await client.get('/api/auth/me');
    const [meUrl, meInit] = fetchMock.mock.calls[0]!;
    expect(meUrl).toBe('http://localhost:3001/api/auth/me');
    expect(meInit?.credentials).toBe('omit');
    expect(getHeaderValue(meInit?.headers, 'X-Cookie-Consent')).toBe('declined');

    await client.post('/api/auth/login', {
      email: MOCK_USER.email,
      password: 'HoardPassword123!',
    });
    const [loginUrl, loginInit] = fetchMock.mock.calls[1]!;
    expect(loginUrl).toBe('http://localhost:3001/api/auth/login');
    expect(loginInit?.credentials).toBe('omit');
    expect(getHeaderValue(loginInit?.headers, 'X-Cookie-Consent')).toBe('declined');
    expect(getHeaderValue(loginInit?.headers, 'Content-Type')).toBe('application/json');
  });

  it('still sends credentials: "include" and omits X-Cookie-Consent on POST /api/auth/logout when cookies are not accepted', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 204 }));

    const client = new ApiClient('http://localhost:3001', createConsentReader('declined'));

    await client.post<void>('/api/auth/logout');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [logoutUrl, logoutInit] = fetchMock.mock.calls[0]!;
    expect(logoutUrl).toBe('http://localhost:3001/api/auth/logout');
    expect(logoutInit?.credentials).toBe('include');
    expect(getHeaderValue(logoutInit?.headers, 'X-Cookie-Consent')).toBeNull();
  });

  it('sends credentials: "include" and omits X-Cookie-Consent when cookies are accepted', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const client = new ApiClient('http://localhost:3001', createConsentReader('accepted'));

    await client.get('/api/auth/me');
    const [, meInit] = fetchMock.mock.calls[0]!;
    expect(meInit?.credentials).toBe('include');
    expect(getHeaderValue(meInit?.headers, 'X-Cookie-Consent')).toBeNull();

    await client.post('/api/auth/login', {
      email: MOCK_USER.email,
      password: 'HoardPassword123!',
    });
    const [, loginInit] = fetchMock.mock.calls[1]!;
    expect(loginInit?.credentials).toBe('include');
    expect(getHeaderValue(loginInit?.headers, 'X-Cookie-Consent')).toBeNull();
  });
});

describe('Spec 003 — AuthViewModel with injected ICookieConsentReader', () => {
  it('initialize() skips authModel.getMe() and leaves user null when cookies are not accepted', async () => {
    const authModel = createMockAuthModel({
      getMe: vi.fn().mockResolvedValue(MOCK_USER),
    });
    const vm = new AuthViewModel(authModel, createConsentReader('declined'));

    await vm.initialize();

    expect(authModel.getMe).not.toHaveBeenCalled();
    expect(vm.user).toBeNull();
    expect(vm.isLoading).toBe(false);
  });

  it('login() and register() do not call authModel and set a clear error mentioning cookies when cookies are not accepted', async () => {
    const authModel = createMockAuthModel();
    const vm = new AuthViewModel(authModel, createConsentReader('declined'));

    await vm.login(MOCK_USER.email, 'HoardPassword123!');
    expect(authModel.login).not.toHaveBeenCalled();
    expect(vm.user).toBeNull();
    expect(vm.isLoading).toBe(false);
    expect(vm.error).toMatch(/cookie/i);

    await vm.register(MOCK_USER.email, 'HoardPassword123!', 'Kestrel');
    expect(authModel.register).not.toHaveBeenCalled();
    expect(vm.user).toBeNull();
    expect(vm.isLoading).toBe(false);
    expect(vm.error).toMatch(/cookie/i);
  });

  it('revokeSessionForDeclinedCookies() calls authModel.logout() and clears user and error even if logout rejects', async () => {
    const succeedingModel = createMockAuthModel({
      getMe: vi.fn().mockResolvedValue(MOCK_USER),
      logout: vi.fn().mockResolvedValue(undefined),
    });
    const okVm = new AuthViewModel(succeedingModel, createConsentReader('accepted'));
    await okVm.initialize();
    expect(okVm.user).toEqual(MOCK_USER);

    const listener = vi.fn();
    okVm.subscribe(listener);

    await okVm.revokeSessionForDeclinedCookies();
    expect(succeedingModel.logout).toHaveBeenCalledTimes(1);
    expect(okVm.user).toBeNull();
    expect(okVm.error).toBeNull();
    expect(okVm.isLoading).toBe(false);
    expect(listener).toHaveBeenCalled();

    const failingModel = createMockAuthModel({
      getMe: vi.fn().mockResolvedValue(MOCK_USER),
      login: vi.fn().mockRejectedValue(new Error('Some prior error')),
      logout: vi.fn().mockRejectedValue(new Error('Network unavailable')),
    });
    const failVm = new AuthViewModel(failingModel, createConsentReader('accepted'));
    await failVm.initialize();
    await failVm.login(MOCK_USER.email, 'wrong-password');
    expect(failVm.error).toBeTruthy();

    await expect(failVm.revokeSessionForDeclinedCookies()).resolves.toBeUndefined();
    expect(failingModel.logout).toHaveBeenCalledTimes(1);
    expect(failVm.user).toBeNull();
    expect(failVm.error).toBeNull();
    expect(failVm.isLoading).toBe(false);
  });

  it('prevents an in-flight initialize() or login() response from re-authenticating after cookies are declined', async () => {
    let resolveGetMe!: (user: typeof MOCK_USER | null) => void;
    let resolveLogin!: (res: { user: typeof MOCK_USER; token: string }) => void;
    let consentStatus: CookieConsentStatus = 'accepted';
    const dynamicConsent: ICookieConsentReader = {
      getStatus: () => consentStatus,
      hasAcceptedCookies: () => consentStatus === 'accepted',
    };

    const authModel = createMockAuthModel({
      getMe: vi.fn(
        () =>
          new Promise<typeof MOCK_USER | null>((resolve) => {
            resolveGetMe = resolve;
          }),
      ),
      login: vi.fn(
        () =>
          new Promise<{ user: typeof MOCK_USER; token: string }>((resolve) => {
            resolveLogin = resolve;
          }),
      ),
    });

    const vm = new AuthViewModel(authModel, dynamicConsent);

    const initPromise = vm.initialize();
    consentStatus = 'declined';
    const revokePromise = vm.revokeSessionForDeclinedCookies();
    expect(vm.user).toBeNull();

    resolveGetMe(MOCK_USER);
    await Promise.all([initPromise, revokePromise]);
    expect(vm.user).toBeNull();
    expect(vm.isLoading).toBe(false);

    // Re-accept, start login, then decline before login resolves
    consentStatus = 'accepted';
    const loginPromise = vm.login(MOCK_USER.email, 'HoardPassword123!');
    consentStatus = 'declined';
    vm.clearLocalSession();

    resolveLogin({ user: MOCK_USER, token: 'late-token' });
    await loginPromise;
    expect(vm.user).toBeNull();
    expect(vm.isLoading).toBe(false);
  });

  it('syncFromStorage() updates CookieConsentViewModel on cross-tab revoke and clears stale sessionStorage decline on cross-tab accept', () => {
    const persistent = createMemoryStorage();
    const session = createMemoryStorage();
    const storage = new CookieConsentStorageModel(persistent, session);
    const vm = new CookieConsentViewModel(storage);

    vm.accept();
    expect(vm.hasAcceptedCookies()).toBe(true);

    const listener = vi.fn();
    vm.subscribe(listener);

    // Simulate another tab revoking consent (removing localStorage key)
    persistent.removeItem(COOKIE_CONSENT_LOCAL_KEY);
    const nextStatus = vm.syncFromStorage();

    expect(nextStatus).toBe('pending');
    expect(vm.hasAcceptedCookies()).toBe(false);
    expect(vm.getSnapshot().isModalOpen).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    // Simulate this tab declining while another tab later accepts in localStorage
    vm.decline();
    expect(session.store.has(COOKIE_CONSENT_SESSION_KEY)).toBe(true);

    persistent.setItem(
      COOKIE_CONSENT_LOCAL_KEY,
      JSON.stringify({ status: 'accepted', updatedAt: '2026-12-14T15:00:00.000Z' }),
    );
    const syncedAccepted = vm.syncFromStorage();

    expect(syncedAccepted).toBe('accepted');
    expect(vm.hasAcceptedCookies()).toBe(true);
    expect(session.store.has(COOKIE_CONSENT_SESSION_KEY)).toBe(false);
  });
});
