import type { Page } from '@playwright/test';

export const COOKIE_CONSENT_LOCAL_KEY = 'magpies_hoard_cookie_consent_v1';

/**
 * Simulates a returning visitor who has already accepted cookies so pre-existing
 * unrelated feature E2E suites can interact with their target pages without being
 * blocked by the first-visit Cookie Consent Modal.
 */
export async function seedAcceptedCookieConsent(page: Page): Promise<void> {
  await page.addInitScript((storageKey: string) => {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify({
        status: 'accepted',
        updatedAt: '2026-12-14T12:00:00.000Z',
      }),
    );
  }, COOKIE_CONSENT_LOCAL_KEY);
}
