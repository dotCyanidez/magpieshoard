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

function getDefaultLocalStorage(): StorageLike | null {
  try {
    return typeof globalThis !== 'undefined' && 'localStorage' in globalThis
      ? globalThis.localStorage
      : null;
  } catch {
    return null;
  }
}

function getDefaultSessionStorage(): StorageLike | null {
  try {
    return typeof globalThis !== 'undefined' && 'sessionStorage' in globalThis
      ? globalThis.sessionStorage
      : null;
  } catch {
    return null;
  }
}

function parseConsentRecord(
  raw: string | null,
  expectedStatus: 'accepted' | 'declined',
): CookieConsentRecord | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CookieConsentRecord> | null;
    if (!parsed || typeof parsed !== 'object' || parsed.status !== expectedStatus) {
      return null;
    }
    return {
      status: expectedStatus,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export class CookieConsentStorageModel implements ICookieConsentStorageModel {
  private readonly persistentStorage: StorageLike | null;
  private readonly sessionStorage: StorageLike | null;

  public constructor(
    persistentStorage: StorageLike | null = getDefaultLocalStorage(),
    sessionStorage: StorageLike | null = getDefaultSessionStorage(),
  ) {
    this.persistentStorage = persistentStorage;
    this.sessionStorage = sessionStorage;
  }

  public load(): CookieConsentRecord | null {
    try {
      const acceptedRaw = this.persistentStorage?.getItem(COOKIE_CONSENT_LOCAL_KEY) ?? null;
      const accepted = parseConsentRecord(acceptedRaw, 'accepted');
      if (accepted) {
        try {
          this.sessionStorage?.removeItem(COOKIE_CONSENT_SESSION_KEY);
        } catch {
          // Ignore storage access errors
        }
        return accepted;
      }
    } catch {
      // Ignore storage access errors in private/restricted browsers
    }

    try {
      const declinedRaw = this.sessionStorage?.getItem(COOKIE_CONSENT_SESSION_KEY) ?? null;
      const declined = parseConsentRecord(declinedRaw, 'declined');
      if (declined) {
        return declined;
      }
    } catch {
      // Ignore storage access errors in private/restricted browsers
    }

    return null;
  }

  public saveAccepted(updatedAt = new Date().toISOString()): CookieConsentRecord {
    const record: CookieConsentRecord = { status: 'accepted', updatedAt };
    try {
      this.sessionStorage?.removeItem(COOKIE_CONSENT_SESSION_KEY);
    } catch {
      // Ignore storage access errors
    }
    try {
      this.persistentStorage?.setItem(COOKIE_CONSENT_LOCAL_KEY, JSON.stringify(record));
    } catch {
      // Ignore storage quota or private-browsing security errors
    }
    return record;
  }

  public saveDeclined(updatedAt = new Date().toISOString()): CookieConsentRecord {
    const record: CookieConsentRecord = { status: 'declined', updatedAt };
    try {
      this.persistentStorage?.removeItem(COOKIE_CONSENT_LOCAL_KEY);
    } catch {
      // Ignore storage access errors
    }
    try {
      this.sessionStorage?.setItem(COOKIE_CONSENT_SESSION_KEY, JSON.stringify(record));
    } catch {
      // Ignore storage quota or private-browsing security errors
    }
    return record;
  }

  public clear(): void {
    try {
      this.persistentStorage?.removeItem(COOKIE_CONSENT_LOCAL_KEY);
    } catch {
      // Ignore storage access errors
    }
    try {
      this.sessionStorage?.removeItem(COOKIE_CONSENT_SESSION_KEY);
    } catch {
      // Ignore storage access errors
    }
  }
}
