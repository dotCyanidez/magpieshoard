import { test, expect, type Page } from '@playwright/test';
import { seedAcceptedCookieConsent } from './helpers/cookieConsent.js';

const FORBIDDEN_DICE_CONTROL_PATTERN = /roll\s*d\d+|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;

async function assertNoDigitalDiceControls(page: Page): Promise<void> {
  const interactiveTexts = await page
    .locator('button, a, [role="button"], input[type="button"], input[type="submit"]')
    .allTextContents();

  const offendingControls = interactiveTexts.filter((text) =>
    FORBIDDEN_DICE_CONTROL_PATTERN.test(text),
  );
  expect(offendingControls).toEqual([]);
}

async function selectCustomDropdownOption(
  page: Page,
  triggerName: RegExp,
  optionName: RegExp,
): Promise<void> {
  const trigger = page.getByRole('button', { name: triggerName }).first();
  await trigger.click();
  await page.getByRole('option', { name: optionName }).first().click();
}

test.use({ viewport: { width: 1280, height: 840 } });

test.beforeEach(async ({ page }) => {
  await seedAcceptedCookieConsent(page);
});

test.describe('Homebrew Full Class Creator Flow — HB-03 → HB-03f → HB-03b', () => {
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

  test('HB-03 renders Hoard Dark Gold canvas, 2-step stepper, class chassis & progression table, and back navigation', async ({
    page,
  }) => {
    await page.goto('/homebrew/new/class');

    // Hoard Dark Gold canvas background (#12151A -> rgb(18, 21, 26))
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bodyBg).toBe('rgb(18, 21, 26)');

    // 2-step stepper
    await expect(page.getByText(/HOMEBREW FORGE/i)).toBeVisible();
    await expect(page.getByText(/I\.\s*Class Chassis/i)).toBeVisible();
    await expect(page.getByText(/II\.\s*Overview/i)).toBeVisible();

    // Header & primary CTA
    await expect(
      page.getByRole('heading', { level: 1, name: /^Create Homebrew Class$/i }),
    ).toBeVisible();
    await expect(
      page
        .getByRole('button', { name: /Continue to Overview\s*→/i })
        .or(page.getByRole('link', { name: /Continue to Overview\s*→/i }))
        .first(),
    ).toBeVisible();

    // Core Class Chassis & L1–20 Progression Table sections
    await expect(page.getByText(/CORE CLASS CHASSIS \(L1[–-]20\)/i)).toBeVisible();
    await expect(page.getByText(/LEVEL 1[–-]20 PROGRESSION TABLE/i)).toBeVisible();
    await expect(
      page
        .getByRole('button', { name: /\+\s*Add Class Feature/i })
        .or(page.getByRole('link', { name: /\+\s*Add Class Feature/i }))
        .first(),
    ).toBeVisible();

    // Physical Dice First rule on HB-03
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

  test('completes full flow: HB-03 chassis → HB-03f add feature with prerequisite → HB-03b overview → POST /api/homebrew 201 → /homebrew', async ({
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
            id: 'hb-class-runesmith',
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

    // Step 1: HB-03 — Fill class chassis identity
    await page.goto('/homebrew/new/class');

    const continueBtn = page.getByRole('button', { name: /Continue to Overview\s*→/i }).first();
    await expect(continueBtn).toBeDisabled();

    await page.getByLabel(/Class Name/i).fill('Runesmith');
    await selectCustomDropdownOption(page, /Hit Die/i, /d8/i);
    await selectCustomDropdownOption(page, /Subclass Level/i, /3/i);
    await selectCustomDropdownOption(page, /Spellcasting/i, /Full Caster/i);
    await selectCustomDropdownOption(page, /Armour Proficiency/i, /Light Armour/i);
    await selectCustomDropdownOption(page, /Weapon Proficiency/i, /Simple Weapons/i);
    await page
      .getByLabel(/Class Lore\s*&\s*Role/i)
      .fill('Arcane artisans who inscribe primordial runes into living steel.');

    await expect(continueBtn).toBeEnabled();

    // Navigate to HB-03f via "+ Add Class Feature"
    const addFeatureBtn = page
      .getByRole('button', { name: /\+\s*Add Class Feature/i })
      .or(page.getByRole('link', { name: /\+\s*Add Class Feature/i }))
      .first();
    await addFeatureBtn.click();
    await expect(page).toHaveURL(/\/homebrew\/new\/class\/features\/new$/);

    // Physical Dice First rule on HB-03f
    await assertNoDigitalDiceControls(page);

    // Fill feature basics
    await page.getByLabel(/^Name\s*\*?$/i).fill('Runic Infusion');

    const levelDropdown = page.getByRole('button', { name: /Level Available/i });
    if ((await levelDropdown.count()) > 0) {
      await levelDropdown.first().click();
      await page
        .getByRole('option', { name: /^(Level\s*)?1$/i })
        .first()
        .click();
    } else {
      await page.getByLabel(/Level Available/i).fill('1');
    }

    await page
      .getByLabel(/^Description$/i)
      .fill('You inscribe a glowing rune onto a weapon or suit of armor during a long rest.');

    // Attach a Prerequisite via modal
    const prerequisitesRow = page
      .locator('div, section, li')
      .filter({ has: page.getByText('Prerequisites', { exact: true }) })
      .filter({ has: page.getByRole('button', { name: /\+\s*Add/i }) })
      .last();

    await prerequisitesRow.getByRole('button', { name: /\+\s*Add/i }).click();

    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();

    const modalInputs = modal.locator('input[type="text"], input:not([type]), textarea');
    await modalInputs.nth(0).fill('Intelligence 13+');
    if ((await modalInputs.count()) > 1) {
      await modalInputs.nth(1).fill('Requires an Intelligence score of 13 or higher.');
    }

    const modalSubmit = modal.getByRole('button', { name: /Add|Save|Attach/i }).last();
    await modalSubmit.click();

    await expect(modal).toBeHidden();
    await expect(prerequisitesRow.getByText(/1\s+added/i)).toBeVisible();

    // Save Feature → returns to HB-03 showing saved feature row with its Lv badge
    await page.getByRole('button', { name: /Save Feature\s*→/i }).click();
    await expect(page).toHaveURL(/\/homebrew\/new\/class$/);
    await expect(page.getByText('Runic Infusion')).toBeVisible();
    await expect(page.getByText(/Lv\.?\s*1\b/i).first()).toBeVisible();

    // Step 2: Continue to Overview → HB-03b
    await continueBtn.click();
    await expect(page).toHaveURL(/\/homebrew\/new\/class\/overview$/);

    // Verify HB-03b Overview & L1–20 Progression Table
    await expect(
      page.getByRole('heading', { level: 1, name: /^Class Overview & Table$/i }),
    ).toBeVisible();
    await expect(page.getByText('Runesmith').first()).toBeVisible();
    await expect(page.getByText('Runic Infusion').first()).toBeVisible();

    await expect(page.getByText(/^LEVEL$/i).first()).toBeVisible();
    await expect(page.getByText(/^PROF$/i).first()).toBeVisible();
    await expect(page.getByText(/^CLASS FEATURES$/i).first()).toBeVisible();
    await expect(page.getByText(/SPELL SLOTS \(LV 1[–-]5\)/i).first()).toBeVisible();
    await expect(page.getByText(/SCALING DIE/i).first()).toBeVisible();

    // Physical Dice First rule on HB-03b
    await assertNoDigitalDiceControls(page);

    // Click "Save Class to Hoard →" → POST /api/homebrew (201) → /homebrew
    await page.getByRole('button', { name: /Save Class to Hoard\s*→/i }).click();
    await expect(page).toHaveURL(/\/homebrew$/);

    expect(capturedPostPayload).not.toBeNull();
    expect(capturedPostPayload!.type).toBe('class');
    expect(capturedPostPayload!.name).toBe('Runesmith');
  });
});
