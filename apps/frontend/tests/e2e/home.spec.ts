import { test, expect } from '@playwright/test';
import { seedAcceptedCookieConsent } from './helpers/cookieConsent.js';

const FORBIDDEN_DICE_CONTROL_PATTERN = /roll\s*d\d+|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;

test.use({ viewport: { width: 1280, height: 840 } });

test.beforeEach(async ({ page }) => {
  await seedAcceptedCookieConsent(page);
});

test.describe('00 — Home (Hoard Dark Gold Foundation)', () => {
  test('renders Hoard Dark Gold canvas, GlobalNav, hero CTAs, and 01–03 feature cards', async ({
    page,
  }) => {
    await page.goto('/');

    // Hoard Dark Gold canvas background (#12151A -> rgb(18, 21, 26))
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bodyBg).toBe('rgb(18, 21, 26)');

    // GlobalNav brand and primary navigation links
    const globalChrome = page.locator('header, nav');
    await expect(globalChrome.getByText(/Magpies Hoard/i).first()).toBeVisible();

    const nav = page.getByRole('navigation').first();
    await expect(nav.getByRole('link', { name: /^Home$/i })).toBeVisible();
    await expect(nav.getByRole('link', { name: /My Characters/i })).toBeVisible();
    await expect(nav.getByRole('link', { name: /Homebrew/i })).toBeVisible();

    // Hero heading and primary/secondary CTAs
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    const createCta = page
      .getByRole('link', { name: /Create a character/i })
      .or(page.getByRole('button', { name: /Create a character/i }))
      .first();
    await expect(createCta).toBeVisible();

    const exploreCta = page
      .getByRole('link', { name: /Explore your hoard/i })
      .or(page.getByRole('button', { name: /Explore your hoard/i }))
      .first();
    await expect(exploreCta).toBeVisible();

    // 01, 02, 03 feature cards
    await expect(page.getByText('01', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('02', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('03', { exact: true }).first()).toBeVisible();
  });

  test('enforces Physical Dice First rule — zero digital dice roller controls in the DOM', async ({
    page,
  }) => {
    await page.goto('/');

    const interactiveTexts = await page
      .locator('button, a, [role="button"], input[type="button"], input[type="submit"]')
      .allTextContents();

    const offendingControls = interactiveTexts.filter((text) =>
      FORBIDDEN_DICE_CONTROL_PATTERN.test(text),
    );
    expect(offendingControls).toEqual([]);
  });
});
