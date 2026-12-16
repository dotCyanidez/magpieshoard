import { test, expect } from '@playwright/test';
import { seedAcceptedCookieConsent } from './helpers/cookieConsent.js';

const FORBIDDEN_DICE_CONTROL_PATTERN = /roll\s*d\d+|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;

test.use({ viewport: { width: 1280, height: 840 } });

test.beforeEach(async ({ page }) => {
  await seedAcceptedCookieConsent(page);
});

test.describe('HB-00 — My Homebrew (Empty State)', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/homebrew*', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([]),
        });
        return;
      }
      await route.continue();
    });
  });

  test('renders Hoard Dark Gold empty state with header, toolbar, d20 emblem card, and info banner', async ({
    page,
  }) => {
    await page.goto('/homebrew');

    // Hoard Dark Gold canvas background (#12151A -> rgb(18, 21, 26))
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bodyBg).toBe('rgb(18, 21, 26)');

    // Header section
    await expect(page.getByText('YOUR HOMEBREW FORGE')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: /^My homebrew$/i })).toBeVisible();
    await expect(
      page.getByText('Every custom lineage, class, relic, and feat. Keep your creations close.'),
    ).toBeVisible();

    const headerCreateCta = page
      .getByRole('link', { name: /\+\s*Create homebrew/i })
      .or(page.getByRole('button', { name: /\+\s*Create homebrew/i }))
      .first();
    await expect(headerCreateCta).toBeVisible();

    // Toolbar: active filter button and interactive search input
    const allCreationsFilter = page.getByRole('button', { name: /All creations.*0/i }).first();
    await expect(allCreationsFilter).toBeVisible();

    const searchInput = page.getByPlaceholder('Find homebrew by name or type');
    await expect(searchInput).toBeVisible();
    await searchInput.fill('Magpie');
    await expect(searchInput).toHaveValue('Magpie');
    await searchInput.fill('');

    // Section counter label
    await expect(page.getByText(/YOUR CREATIONS\s*\/\s*0/i)).toBeVisible();

    // Empty state card: golden d20 emblem, heading, body, and CTA
    const d20Emblem = page.locator('img[src*="golden-d20-emblem.svg"]').first();
    await expect(d20Emblem).toBeVisible();
    const emblemBox = await d20Emblem.boundingBox();
    expect(emblemBox).not.toBeNull();
    expect(emblemBox!.width).toBeGreaterThan(0);
    expect(emblemBox!.height).toBeGreaterThan(0);

    await expect(
      page.getByRole('heading', { level: 2, name: /What will you forge next\?/i }),
    ).toBeVisible();
    await expect(
      page.getByText(
        'Oh no! Your homebrew vault is empty — forge your first species, class, subclass, item, or feat step by step.',
      ),
    ).toBeVisible();

    const emptyStateCta = page
      .getByRole('link', { name: /Start a new homebrew\s*→/i })
      .or(page.getByRole('button', { name: /Start a new homebrew\s*→/i }))
      .first();
    await expect(emptyStateCta).toBeVisible();

    // Bottom info banner
    await expect(page.getByText('An idea is all you need.')).toBeVisible();
    await expect(
      page.getByText(
        'Start from scratch or copy an official SRD 5.2 template — every homebrew creation plugs cleanly into your character sheets without digital dice.',
      ),
    ).toBeVisible();
  });

  test('navigates to /homebrew/new from both header and empty state CTAs', async ({ page }) => {
    await page.goto('/homebrew');

    const headerCreateCta = page
      .getByRole('link', { name: /\+\s*Create homebrew/i })
      .or(page.getByRole('button', { name: /\+\s*Create homebrew/i }))
      .first();
    await headerCreateCta.click();
    await expect(page).toHaveURL(/\/homebrew\/new$/);

    await page.goto('/homebrew');

    const emptyStateCta = page
      .getByRole('link', { name: /Start a new homebrew\s*→/i })
      .or(page.getByRole('button', { name: /Start a new homebrew\s*→/i }))
      .first();
    await emptyStateCta.click();
    await expect(page).toHaveURL(/\/homebrew\/new$/);
  });

  test('enforces Physical Dice First rule — zero digital dice roller controls in the DOM', async ({
    page,
  }) => {
    await page.goto('/homebrew');

    const interactiveTexts = await page
      .locator('button, a, [role="button"], input[type="button"], input[type="submit"]')
      .allTextContents();

    const offendingControls = interactiveTexts.filter((text) =>
      FORBIDDEN_DICE_CONTROL_PATTERN.test(text),
    );
    expect(offendingControls).toEqual([]);
  });
});
