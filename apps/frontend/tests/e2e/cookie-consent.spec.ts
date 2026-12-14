import { expect, test, type Page } from '@playwright/test';

const COOKIE_CONSENT_LOCAL_KEY = 'magpies_hoard_cookie_consent_v1';
const COOKIE_CONSENT_SESSION_KEY = 'magpies_hoard_cookie_consent_session_v1';
const BUILDER_DRAFT_KEY = 'magpies_hoard_builder_draft_v1';
const TOUR_STATE_KEY = 'magpies_hoard_tour_state_v1';
const FORBIDDEN_DICE_CONTROL_PATTERN = /roll\s*d\d+|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;

const MOCK_USER = {
  id: '11111111-2222-3333-4444-555555555555',
  email: 'kestrel@magpies-hoard.test',
  displayName: 'Kestrel',
  linkedProviders: [] as string[],
  createdAt: '2026-12-14T12:00:00.000Z',
};

const MOCK_SPECIES = [
  {
    id: 'human',
    name: 'Human',
    source: 'srd-2024',
    speedFt: 30,
    size: 'Medium or Small',
    lore: 'Found throughout the multiverse, humans are as varied as they are numerous.',
    artworkKey: 'species-human',
    features: [
      {
        id: 'human-resourceful',
        name: 'Resourceful',
        summary: 'Gain Heroic Inspiration after finishing a Long Rest.',
        description: 'You gain Heroic Inspiration whenever you finish a Long Rest.',
      },
    ],
    choices: [
      {
        id: 'human-skill',
        label: 'Skillful Proficiency',
        count: 1,
        options: [
          {
            id: 'perception',
            label: 'Perception',
            tooltip: 'Notice hidden creatures, traps, and subtle clues in your surroundings.',
          },
        ],
      },
    ],
  },
];

const MOCK_RULES_REFERENCE = {
  source: 'srd-2024',
  chapters: [
    { id: 'conditions', name: 'Conditions' },
    { id: 'actions', name: 'Actions' },
    { id: 'combat', name: 'Combat' },
    { id: 'resting', name: 'Resting' },
    { id: 'spellcasting', name: 'Spellcasting' },
    { id: 'basics', name: 'The basics' },
  ],
  topics: [
    {
      id: 'advantage',
      chapterId: 'basics',
      name: 'Advantage',
      keyValue: '2d20',
      summary: 'Use two d20s and keep the higher result.',
      details: ['If you have both Advantage and Disadvantage, they cancel out.'],
    },
  ],
  conditions: [
    {
      id: 'blinded',
      name: 'Blinded',
      summary: "You can't see.",
      effects: [
        { label: 'Sight', text: 'You automatically fail any ability check that requires sight.' },
      ],
      howItEnds: 'When the effect that blinded you ends.',
    },
  ],
  actions: [
    {
      id: 'attack',
      name: 'Attack',
      summary: 'Make one attack with a weapon or an Unarmed Strike.',
    },
  ],
};

async function mockBasePublicRoutes(page: Page): Promise<void> {
  await page.route('**/api/rules/species', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_SPECIES),
    });
  });

  await page.route('**/api/rules/reference', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_RULES_REFERENCE),
    });
  });

  await page.route('**/api/auth/logout', async (route) => {
    await route.fulfill({ status: 204, body: '' });
  });
}

test.use({ viewport: { width: 1280, height: 840 } });

test.describe('Spec 003 — Cookie Consent Popup & Login Persistence Gate (1280×840)', () => {
  test('US1: fresh visit shows blocking centered CookieConsentModal that cannot be dismissed via backdrop or Escape and contains zero dice controls', async ({
    page,
  }) => {
    await mockBasePublicRoutes(page);
    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'UNAUTHORIZED', message: 'Not signed in' }),
      });
    });

    await page.goto('/');

    const modal = page.getByTestId('cookie-consent-modal');
    await expect(modal).toBeVisible();
    await expect(modal).toHaveAttribute('role', 'dialog');
    await expect(modal).toHaveAttribute('aria-modal', 'true');
    await expect(modal.getByRole('heading', { name: /Cookie preferences/i })).toBeVisible();
    await expect(modal.getByRole('button', { name: /Accept cookies/i })).toBeVisible();
    await expect(modal.getByRole('button', { name: /Decline cookies/i })).toBeVisible();
    await expect(modal.getByRole('button', { name: /Close cookie settings/i })).toHaveCount(0);

    // Pressing Escape MUST NOT dismiss the initial blocking modal
    await page.keyboard.press('Escape');
    await expect(modal).toBeVisible();

    // Clicking outside on the backdrop MUST NOT dismiss the initial blocking modal
    await page.mouse.click(12, 12);
    await expect(modal).toBeVisible();

    // Underlying page shell is marked inert and keyboard Tab stays trapped inside the modal
    await expect(page.locator('.mh-app-shell')).toHaveAttribute('inert', '');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const focusInsideModal = await page.evaluate(() => {
      const dialog = document.querySelector('[data-testid="cookie-consent-modal"]');
      return Boolean(dialog && dialog.contains(document.activeElement));
    });
    expect(focusInsideModal).toBe(true);

    // Physical Dice First rule — zero digital dice controls inside the modal
    const interactiveTexts = await modal
      .locator('button, a, [role="button"], input[type="button"], input[type="submit"]')
      .allTextContents();
    expect(interactiveTexts.filter((text) => FORBIDDEN_DICE_CONTROL_PATTERN.test(text))).toEqual(
      [],
    );
    await expect(modal.getByRole('button', { name: /roll/i })).toHaveCount(0);
  });

  test('US1: accepting cookies closes modal, persists in localStorage only, and does not reappear on reload or navigation to /rules', async ({
    page,
  }) => {
    await mockBasePublicRoutes(page);
    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'UNAUTHORIZED', message: 'Not signed in' }),
      });
    });

    await page.goto('/');

    const modal = page.getByTestId('cookie-consent-modal');
    await expect(modal).toBeVisible();
    await modal.getByRole('button', { name: /Accept cookies/i }).click();
    await expect(modal).toHaveCount(0);

    const storageState = await page.evaluate(
      ({ localKey, sessionKey }) => ({
        local: window.localStorage.getItem(localKey),
        session: window.sessionStorage.getItem(sessionKey),
      }),
      { localKey: COOKIE_CONSENT_LOCAL_KEY, sessionKey: COOKIE_CONSENT_SESSION_KEY },
    );

    expect(storageState.local).not.toBeNull();
    expect(JSON.parse(storageState.local!)).toMatchObject({ status: 'accepted' });
    expect(storageState.session).toBeNull();

    // Reloading MUST NOT reopen the modal
    await page.reload();
    await expect(page.getByTestId('cookie-consent-modal')).toHaveCount(0);

    // Navigating to /rules MUST NOT reopen the modal
    await page.goto('/rules');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Rules Archive', exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId('cookie-consent-modal')).toHaveCount(0);
  });

  test('US1: declining cookies stores session-only choice with zero cookies, does not reappear in same session, and reappears in a brand-new browser context', async ({
    page,
    context,
    browser,
    baseURL,
  }) => {
    await mockBasePublicRoutes(page);
    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'UNAUTHORIZED', message: 'Not signed in' }),
      });
    });

    await page.goto('/');

    const modal = page.getByTestId('cookie-consent-modal');
    await expect(modal).toBeVisible();
    await modal.getByRole('button', { name: /Decline cookies/i }).click();
    await expect(modal).toHaveCount(0);

    const storageState = await page.evaluate(
      ({ localKey, sessionKey }) => ({
        local: window.localStorage.getItem(localKey),
        session: window.sessionStorage.getItem(sessionKey),
      }),
      { localKey: COOKIE_CONSENT_LOCAL_KEY, sessionKey: COOKIE_CONSENT_SESSION_KEY },
    );

    expect(storageState.local).toBeNull();
    expect(storageState.session).not.toBeNull();
    expect(JSON.parse(storageState.session!)).toMatchObject({ status: 'declined' });
    expect(await context.cookies()).toEqual([]);

    // Does not reappear on route change or reload in the same session
    await page.goto('/rules');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Rules Archive', exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId('cookie-consent-modal')).toHaveCount(0);

    await page.reload();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Rules Archive', exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId('cookie-consent-modal')).toHaveCount(0);
    expect(await context.cookies()).toEqual([]);

    // Brand-new browser context (new session) MUST show the blocking modal again
    const freshContext = await browser.newContext({
      baseURL,
      viewport: { width: 1280, height: 840 },
    });
    try {
      const freshPage = await freshContext.newPage();
      await freshPage.route('**/api/auth/me', async (route) => {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'UNAUTHORIZED', message: 'Not signed in' }),
        });
      });

      await freshPage.goto('/');
      await expect(freshPage.getByTestId('cookie-consent-modal')).toBeVisible();
    } finally {
      await freshContext.close();
    }
  });

  test('US1: declining cookies keeps Character Builder drafts and Guided Tour persistence working normally', async ({
    page,
  }) => {
    await mockBasePublicRoutes(page);
    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'UNAUTHORIZED', message: 'Not signed in' }),
      });
    });

    await page.goto('/builder/species');

    const consentModal = page.getByTestId('cookie-consent-modal');
    await expect(consentModal).toBeVisible();
    await consentModal.getByRole('button', { name: /Decline cookies/i }).click();
    await expect(consentModal).toHaveCount(0);

    // Guided Tour welcome card works and persists magpies_hoard_tour_state_v1 in localStorage
    const tourWelcome = page.getByTestId('guided-tour-welcome');
    await expect(tourWelcome).toBeVisible();
    await tourWelcome.getByRole('button', { name: /Skip/i }).click();
    await expect(tourWelcome).toHaveCount(0);

    await expect
      .poll(() => page.evaluate((key) => window.localStorage.getItem(key), TOUR_STATE_KEY))
      .not.toBeNull();

    // Selecting a species persists magpies_hoard_builder_draft_v1 in localStorage
    await page
      .getByRole('link', { name: /Human/i })
      .or(page.getByRole('button', { name: /Human/i }))
      .first()
      .click();

    await expect
      .poll(() => page.evaluate((key) => window.localStorage.getItem(key), BUILDER_DRAFT_KEY))
      .not.toBeNull();

    const storedDraft = await page.evaluate(
      (key) => window.localStorage.getItem(key),
      BUILDER_DRAFT_KEY,
    );
    expect(storedDraft).toContain('human');
  });

  test('US2: declining cookies skips /api/auth/me, shows cookie-required gate in AuthModal, and unlocks auth immediately upon clicking Accept cookies', async ({
    page,
  }) => {
    let authMeCallCount = 0;

    await mockBasePublicRoutes(page);
    await page.route('**/api/auth/me', async (route) => {
      authMeCallCount += 1;
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'UNAUTHORIZED', message: 'Not signed in' }),
      });
    });

    await page.goto('/');

    const consentModal = page.getByTestId('cookie-consent-modal');
    await expect(consentModal).toBeVisible();
    await consentModal.getByRole('button', { name: /Decline cookies/i }).click();
    await expect(consentModal).toHaveCount(0);

    // /api/auth/me must NOT have been called while cookies were pending or declined
    expect(authMeCallCount).toBe(0);

    // Open Sign In modal from GlobalNav
    const signInTrigger = page
      .locator('header, nav')
      .getByRole('button', { name: /Sign in/i })
      .first();
    await expect(signInTrigger).toBeVisible();
    await signInTrigger.click();

    const authDialog = page.getByRole('dialog');
    await expect(authDialog).toBeVisible();

    const cookieGate = authDialog.getByTestId('auth-cookie-gate');
    await expect(cookieGate).toBeVisible();

    // No active Google OAuth link or interactive email/password submit while cookies are declined
    await expect(authDialog.getByRole('link', { name: /Continue with Google/i })).toHaveCount(0);
    await expect(authDialog.locator('button[type="submit"]')).toHaveCount(0);
    await expect(authDialog.getByLabel(/^Email/i)).toHaveCount(0);
    await expect(authDialog.getByLabel(/^Password/i)).toHaveCount(0);

    // Clicking Accept cookies inside the gate unlocks Sign In, Create Account, and Google OAuth
    await cookieGate.getByRole('button', { name: /Accept cookies/i }).click();

    await expect(authDialog.getByTestId('auth-cookie-gate')).toHaveCount(0);
    await expect(authDialog.getByRole('link', { name: /Continue with Google/i })).toBeVisible();
    await expect(authDialog.getByRole('tab', { name: /Sign In/i })).toBeVisible();
    await expect(authDialog.getByRole('tab', { name: /Create Account/i })).toBeVisible();
    await expect(authDialog.getByLabel(/^Email/i)).toBeVisible();
    await expect(authDialog.getByLabel(/^Password/i)).toBeVisible();
    await expect(authDialog.locator('button[type="submit"]')).toBeEnabled();

    const persistedConsent = await page.evaluate(
      (key) => window.localStorage.getItem(key),
      COOKIE_CONSENT_LOCAL_KEY,
    );
    expect(persistedConsent).not.toBeNull();
    expect(JSON.parse(persistedConsent!)).toMatchObject({ status: 'accepted' });
  });

  test('US3: footer Cookie settings reopens dismissible modal showing current status and revoking while signed in logs out and clears acceptance', async ({
    page,
  }) => {
    let isAuthenticated = false;
    let logoutCallCount = 0;

    await mockBasePublicRoutes(page);
    await page.route('**/api/auth/me', async (route) => {
      if (!isAuthenticated) {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'UNAUTHORIZED', message: 'Not signed in' }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_USER),
      });
    });

    await page.route('**/api/auth/login', async (route) => {
      isAuthenticated = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ user: MOCK_USER, token: 'mock-jwt-token' }),
      });
    });

    await page.route('**/api/auth/logout', async (route) => {
      logoutCallCount += 1;
      isAuthenticated = false;
      await route.fulfill({ status: 204, body: '' });
    });

    await page.goto('/');

    // Accept cookies on entry
    const entryModal = page.getByTestId('cookie-consent-modal');
    await expect(entryModal).toBeVisible();
    await entryModal.getByRole('button', { name: /Accept cookies/i }).click();
    await expect(entryModal).toHaveCount(0);

    // Sign in via AuthModal
    await page
      .locator('header, nav')
      .getByRole('button', { name: /Sign in/i })
      .first()
      .click();
    const authDialog = page.getByRole('dialog');
    await authDialog.getByLabel(/^Email/i).fill(MOCK_USER.email);
    await authDialog.getByLabel(/^Password/i).fill('HoardPassword123!');
    await authDialog.locator('button[type="submit"]').click();

    const navSignIn = page.locator('header, nav').getByRole('button', { name: /Sign in/i });
    const navSignOut = page.locator('header, nav').getByRole('button', { name: /Sign out/i });
    await expect(navSignOut).toBeVisible();

    // Open Cookie settings from Footer — verify status and dismissible controls
    const footerSettingsButton = page
      .locator('footer')
      .getByRole('button', { name: /Cookie settings/i });
    await expect(footerSettingsButton).toBeVisible();
    await footerSettingsButton.click();

    const settingsModal = page.getByTestId('cookie-consent-modal');
    await expect(settingsModal).toBeVisible();
    await expect(settingsModal).toContainText(/Accepted/i);
    const closeButton = settingsModal.getByRole('button', { name: /Close cookie settings/i });
    await expect(closeButton).toBeVisible();

    // Dismiss via Escape without changing choice
    await page.keyboard.press('Escape');
    await expect(settingsModal).toHaveCount(0);
    expect(logoutCallCount).toBe(0);
    await expect(navSignOut).toBeVisible();

    // Reopen and dismiss via Close button without changing choice
    await footerSettingsButton.click();
    await expect(settingsModal).toBeVisible();
    await settingsModal.getByRole('button', { name: /Close cookie settings/i }).click();
    await expect(settingsModal).toHaveCount(0);
    expect(logoutCallCount).toBe(0);

    // Reopen and revoke consent by clicking Decline cookies
    await footerSettingsButton.click();
    await expect(settingsModal).toBeVisible();
    await settingsModal.getByRole('button', { name: /Decline cookies/i }).click();
    await expect(settingsModal).toHaveCount(0);

    // Verify logout called, user signed out immediately, and localStorage acceptance cleared
    await expect.poll(() => logoutCallCount).toBe(1);
    await expect(navSignIn).toBeVisible();
    await expect(navSignOut).toHaveCount(0);

    const postRevokeStorage = await page.evaluate(
      ({ localKey, sessionKey }) => ({
        local: window.localStorage.getItem(localKey),
        session: window.sessionStorage.getItem(sessionKey),
      }),
      { localKey: COOKIE_CONSENT_LOCAL_KEY, sessionKey: COOKIE_CONSENT_SESSION_KEY },
    );
    expect(postRevokeStorage.local).toBeNull();
    expect(postRevokeStorage.session).not.toBeNull();
    expect(JSON.parse(postRevokeStorage.session!)).toMatchObject({ status: 'declined' });

    // Reload keeps user signed out and does not re-prompt in the same session
    await page.reload();
    await expect(page.getByTestId('cookie-consent-modal')).toHaveCount(0);
    await expect(navSignIn).toBeVisible();
    await expect(navSignOut).toHaveCount(0);

    // Reopening Sign In and accepting cookies clears previously typed email (no remembered login info)
    await navSignIn.click();
    const reopenedAuth = page.getByRole('dialog');
    await reopenedAuth
      .getByTestId('auth-cookie-gate')
      .getByRole('button', { name: /Accept cookies/i })
      .click();
    await expect(reopenedAuth.getByLabel(/^Email/i)).toHaveValue('');
    await expect(reopenedAuth.getByLabel(/^Password/i)).toHaveValue('');
  });
});
