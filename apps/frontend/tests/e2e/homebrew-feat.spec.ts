import { test, expect, type Page } from '@playwright/test';
import { seedAcceptedCookieConsent } from './helpers/cookieConsent.js';

const FORBIDDEN_DICE_CONTROL_PATTERN = /roll\s*d\d+|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;

const ATTACHMENT_CATEGORIES = [
  'Prerequisites',
  'Options',
  'Modifiers',
  'Spells',
  'Actions',
  'Creatures',
] as const;

async function assertNoDigitalDiceControls(page: Page): Promise<void> {
  const interactiveTexts = await page
    .locator('button, a, [role="button"], input[type="button"], input[type="submit"]')
    .allTextContents();

  const offendingControls = interactiveTexts.filter((text) =>
    FORBIDDEN_DICE_CONTROL_PATTERN.test(text),
  );
  expect(offendingControls).toEqual([]);
}

test.use({ viewport: { width: 1280, height: 840 } });

test.beforeEach(async ({ page }) => {
  await seedAcceptedCookieConsent(page);
});

test.describe('Homebrew Feat Creator Flow — 10 → 10b', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/homebrew*', async (route) => {
      const method = route.request().method();
      if (method === 'GET') {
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

  test('10 renders Hoard Dark Gold canvas, 2-step stepper, FEAT BASICS, all 6 attachment rows, and back navigation', async ({
    page,
  }) => {
    await page.goto('/homebrew/new/feat');

    // Hoard Dark Gold canvas background (#12151A -> rgb(18, 21, 26))
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bodyBg).toBe('rgb(18, 21, 26)');

    // 2-step stepper
    await expect(page.getByText(/1\.\s*Feat Creator/i)).toBeVisible();
    await expect(page.getByText(/2\.\s*Overview/i)).toBeVisible();

    // Header & primary CTA
    await expect(
      page.getByRole('heading', { level: 1, name: /^Create Homebrew Feat$/i }),
    ).toBeVisible();
    const nextOverviewBtn = page.getByRole('button', { name: /Continue to Overview/i }).first();
    await expect(nextOverviewBtn).toBeVisible();
    await expect(nextOverviewBtn).toBeDisabled();

    // Left card: FEAT BASICS with required Name & Description
    await expect(page.getByText(/FEAT BASICS/i)).toBeVisible();
    const nameField = page.getByLabel(/^Name/i);
    const descriptionField = page.getByLabel(/^Description/i);
    await expect(nameField).toBeVisible();
    await expect(descriptionField).toBeVisible();

    // Required stars present for both Name and Description
    const featBasicsSection = page
      .locator('section, div')
      .filter({ has: page.getByText(/FEAT BASICS/i) })
      .last();
    await expect(
      featBasicsSection.locator('.mh-required-star, [aria-hidden="true"]').filter({ hasText: '*' }),
    ).toHaveCount(2);

    // Right card: MECHANICS & ATTACHMENTS with all 6 rows
    await expect(page.getByText(/MECHANICS\s*&\s*ATTACHMENTS/i)).toBeVisible();
    for (const category of ATTACHMENT_CATEGORIES) {
      await expect(page.getByText(category, { exact: true }).first()).toBeVisible();
    }

    // Physical Dice Only rule on 10
    await assertNoDigitalDiceControls(page);

    // ← Back navigates to /homebrew/new
    const backControl = page
      .getByRole('link', { name: /←\s*Back/i })
      .or(page.getByRole('button', { name: /←\s*Back/i }))
      .first();
    await expect(backControl).toBeVisible();
    await backControl.click();
    await expect(page).toHaveURL(/\/homebrew\/new$/);
  });

  test('completes full flow: 10 feat basics + prerequisite attachment → 10b overview → POST /api/homebrew 201 → /homebrew', async ({
    page,
  }) => {
    let capturedPostPayload: Record<string, unknown> | null = null;

    await page.route('**/api/homebrew*', async (route) => {
      const method = route.request().method();
      if (method === 'POST') {
        capturedPostPayload = route.request().postDataJSON() as Record<string, unknown>;
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'hb-feat-sentinel-of-the-hoard',
            ownerUserId: 'user-1',
            source: 'homebrew',
            createdAt: '2026-12-14T00:00:00.000Z',
            updatedAt: '2026-12-14T00:00:00.000Z',
            ...capturedPostPayload,
          }),
        });
        return;
      }

      if (method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([]),
        });
        return;
      }

      await route.continue();
    });

    // Step 1: 10 — Fill Feat Basics and verify Next: Overview gating
    await page.goto('/homebrew/new/feat');

    const nextOverviewBtn = page.getByRole('button', { name: /Continue to Overview/i }).first();
    await expect(nextOverviewBtn).toBeDisabled();

    // Filling only Name keeps Next: Overview disabled
    await page.getByLabel(/^Name/i).fill('Sentinel of the Hoard');
    await expect(nextOverviewBtn).toBeDisabled();

    // Filling Description enables Next: Overview
    const featDescription =
      'You stand resolute over your companions, interposing your shield whenever danger strikes.';
    await page.getByLabel(/^Description/i).fill(featDescription);
    await expect(nextOverviewBtn).toBeEnabled();

    // Add a Prerequisite attachment and verify count increments to "1 added"
    const prereqRow = page
      .locator('.mh-hb-attach-row')
      .filter({ has: page.getByText('Prerequisites', { exact: true }) })
      .filter({ has: page.getByRole('button', { name: /\+\s*Add/i }) })
      .last();

    await prereqRow.getByRole('button', { name: /\+\s*Add/i }).click();

    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();

    const modalInputs = modal.locator('input[type="text"], input:not([type]), textarea');
    await modalInputs.nth(0).fill('Level 4+ Character');
    if ((await modalInputs.count()) > 1) {
      await modalInputs.nth(1).fill('Requires Strength 13 or higher');
    }

    const modalSubmit = modal.getByRole('button', { name: /Add|Save|Attach/i }).last();
    await modalSubmit.click();

    await expect(modal).toBeHidden();
    await expect(prereqRow.getByText(/1\s+added/i)).toBeVisible();

    // Expand Prerequisites row (if not already expanded) and verify Edit + Remove controls
    const togglePrereqBtn = prereqRow.getByRole('button', { name: /Toggle Prerequisites/i });
    if ((await togglePrereqBtn.count()) > 0) {
      const expanded = await togglePrereqBtn.getAttribute('aria-expanded');
      if (expanded !== 'true') {
        await togglePrereqBtn.click();
      }
    }
    await expect(prereqRow.getByText('Level 4+ Character')).toBeVisible();
    await expect(prereqRow.getByRole('button', { name: /^Edit$/i })).toBeVisible();
    await expect(prereqRow.getByRole('button', { name: /^Remove$/i })).toBeVisible();

    // Physical Dice Only rule on 10
    await assertNoDigitalDiceControls(page);

    // Step 2: Continue to Overview → 10b
    await nextOverviewBtn.click();
    await expect(page).toHaveURL(/\/homebrew\/new\/feat\/overview$/);

    // Verify 10b Overview header, eyebrow, feat identity, actions, and all 6 summary cards
    await expect(page.getByRole('heading', { level: 1, name: /^Feat Overview$/i })).toBeVisible();
    await expect(page.getByText(/HOMEBREW FEAT\s*·\s*READY TO SAVE/i)).toBeVisible();
    await expect(page.getByText('Sentinel of the Hoard').first()).toBeVisible();
    await expect(page.getByText(featDescription).first()).toBeVisible();

    await expect(
      page
        .getByRole('link', { name: /←\s*Edit Feat/i })
        .or(page.getByRole('button', { name: /←\s*Edit Feat/i }))
        .first(),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /Save Feat to Hoard\s*→/i })).toBeVisible();

    await expect(page.getByText(/PREREQUISITES/i).first()).toBeVisible();
    await expect(page.getByText(/OPTIONS/i).first()).toBeVisible();
    await expect(page.getByText(/MODIFIERS/i).first()).toBeVisible();
    await expect(page.getByText(/SPELLS/i).first()).toBeVisible();
    await expect(page.getByText(/ACTIONS/i).first()).toBeVisible();
    await expect(page.getByText(/CREATURES/i).first()).toBeVisible();
    await expect(page.getByText('Level 4+ Character').first()).toBeVisible();

    // Physical Dice Only rule on 10b
    await assertNoDigitalDiceControls(page);

    // Click "Save Feat to Hoard →" → POST /api/homebrew (201) → /homebrew
    await page.getByRole('button', { name: /Save Feat to Hoard\s*→/i }).click();
    await expect(page).toHaveURL(/\/homebrew$/);

    expect(capturedPostPayload).not.toBeNull();
    expect(capturedPostPayload!.type).toBe('feat');
    expect(capturedPostPayload!.name).toBe('Sentinel of the Hoard');
  });
});
