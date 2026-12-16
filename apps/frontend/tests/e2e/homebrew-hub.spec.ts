import { test, expect } from '@playwright/test';
import { seedAcceptedCookieConsent } from './helpers/cookieConsent.js';

const FORBIDDEN_DICE_CONTROL_PATTERN = /roll\s*d\d+|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;

const BLUEPRINT_CARDS = [
  {
    number: '01',
    type: 'species',
    badge: 'Lineage & Traits',
    title: 'Species',
    ctaLabel: 'Create Species →',
    creatorRoute: '/homebrew/new/species',
  },
  {
    number: '02',
    type: 'class',
    badge: 'L1–20 Chassis ★',
    title: 'Full Class',
    ctaLabel: 'Create Full Class →',
    creatorRoute: '/homebrew/new/class',
  },
  {
    number: '03',
    type: 'subclass',
    badge: 'L3+ Archetype',
    title: 'Subclass',
    ctaLabel: 'Create Subclass →',
    creatorRoute: '/homebrew/new/subclass',
  },
  {
    number: '04',
    type: 'background',
    badge: 'Origin & Story',
    title: 'Background',
    ctaLabel: 'Create Background →',
    creatorRoute: '/homebrew/new/background',
  },
  {
    number: '05',
    type: 'item',
    badge: 'Gear & Relics',
    title: 'Magic Item',
    ctaLabel: 'Create Magic Item →',
    creatorRoute: '/homebrew/new/item',
  },
  {
    number: '06',
    type: 'feat',
    badge: 'Origin & General',
    title: 'Feat',
    ctaLabel: 'Create Feat →',
    creatorRoute: '/homebrew/new/feat',
  },
] as const;

test.use({ viewport: { width: 1280, height: 840 } });

test.beforeEach(async ({ page }) => {
  await seedAcceptedCookieConsent(page);
});

test.describe('HB-01 — Choose Homebrew Type', () => {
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

  test('renders Hoard Dark Gold canvas, back navigation, header, and all 6 blueprint cards in a 3×2 grid', async ({
    page,
  }) => {
    await page.goto('/homebrew/new');

    // Hoard Dark Gold canvas background (#12151A -> rgb(18, 21, 26))
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bodyBg).toBe('rgb(18, 21, 26)');

    // Back navigation control
    const backControl = page
      .getByRole('link', { name: /←\s*Back to My Homebrew/i })
      .or(page.getByRole('button', { name: /←\s*Back to My Homebrew/i }))
      .first();
    await expect(backControl).toBeVisible();

    // Header: eyebrow, H1, subtitle
    await expect(page.getByText(/STEP 0\s*—\s*CHOOSE CREATION TYPE/i)).toBeVisible();
    await expect(
      page.getByRole('heading', { level: 1, name: /^What would you like to create\?$/i }),
    ).toBeVisible();
    await expect(
      page.getByText(
        'Pick a blueprint below. Every creator shares modular Modifiers, Actions, Spells, Options & Level Scaling.',
      ),
    ).toBeVisible();

    // Verify all 6 blueprint cards render with number, badge, title, description, and CTA
    const ctaBoxes: Array<{ x: number; y: number }> = [];

    for (const card of BLUEPRINT_CARDS) {
      await expect(page.getByText(card.number, { exact: true }).first()).toBeVisible();
      await expect(page.getByText(card.badge, { exact: true }).first()).toBeVisible();
      await expect(
        page.getByRole('heading', { name: card.title, exact: true }).first(),
      ).toBeVisible();

      const cta = page.getByText(card.ctaLabel, { exact: true }).first();
      await expect(cta).toBeVisible();

      const box = await cta.boundingBox();
      expect(box).not.toBeNull();
      ctaBoxes.push({ x: box!.x, y: box!.y });
    }

    // Verify 3×2 grid geometry: row 1 (cards 01-03) and row 2 (cards 04-06)
    expect(Math.abs(ctaBoxes[0].y - ctaBoxes[1].y)).toBeLessThan(24);
    expect(Math.abs(ctaBoxes[1].y - ctaBoxes[2].y)).toBeLessThan(24);
    expect(ctaBoxes[0].x).toBeLessThan(ctaBoxes[1].x);
    expect(ctaBoxes[1].x).toBeLessThan(ctaBoxes[2].x);

    expect(Math.abs(ctaBoxes[3].y - ctaBoxes[4].y)).toBeLessThan(24);
    expect(Math.abs(ctaBoxes[4].y - ctaBoxes[5].y)).toBeLessThan(24);
    expect(ctaBoxes[3].x).toBeLessThan(ctaBoxes[4].x);
    expect(ctaBoxes[4].x).toBeLessThan(ctaBoxes[5].x);

    // Row 2 sits cleanly below Row 1
    expect(ctaBoxes[3].y).toBeGreaterThan(ctaBoxes[0].y + 80);
  });

  test('navigates back to /homebrew when clicking "← Back to My Homebrew"', async ({ page }) => {
    await page.goto('/homebrew/new');

    const backControl = page
      .getByRole('link', { name: /←\s*Back to My Homebrew/i })
      .or(page.getByRole('button', { name: /←\s*Back to My Homebrew/i }))
      .first();
    await backControl.click();

    await expect(page).toHaveURL(/\/homebrew$/);
  });

  test('navigates to the matching creator route when clicking each blueprint card', async ({
    page,
  }) => {
    for (const card of BLUEPRINT_CARDS) {
      await page.goto('/homebrew/new');

      const cardTarget = page
        .getByRole('link', { name: new RegExp(card.ctaLabel, 'i') })
        .or(page.getByRole('button', { name: new RegExp(card.ctaLabel, 'i') }))
        .or(page.getByText(card.ctaLabel, { exact: true }))
        .first();
      await cardTarget.click();

      await expect(page).toHaveURL(new RegExp(`${card.creatorRoute}$`));
    }
  });

  test('enforces Physical Dice First rule — zero digital dice roller controls in the DOM', async ({
    page,
  }) => {
    await page.goto('/homebrew/new');

    const interactiveTexts = await page
      .locator('button, a, [role="button"], input[type="button"], input[type="submit"]')
      .allTextContents();

    const offendingControls = interactiveTexts.filter((text) =>
      FORBIDDEN_DICE_CONTROL_PATTERN.test(text),
    );
    expect(offendingControls).toEqual([]);
  });
});
