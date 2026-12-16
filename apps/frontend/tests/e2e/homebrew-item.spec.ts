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

async function selectDropdownOption(
  page: Page,
  fieldLabel: RegExp,
  optionLabel: RegExp,
  nativeOptionValue?: string,
): Promise<void> {
  const trigger = page.getByRole('button', { name: fieldLabel });
  if ((await trigger.count()) > 0) {
    await trigger.first().click();
    await page.getByRole('option', { name: optionLabel }).first().click();
    return;
  }

  const nativeSelect = page.getByLabel(fieldLabel).first();
  if (nativeOptionValue !== undefined) {
    await nativeSelect.selectOption({ label: nativeOptionValue });
  } else {
    const matchedValue = await nativeSelect
      .locator('option')
      .evaluateAll((options, patternSource) => {
        const regex = new RegExp(patternSource, 'i');
        const found = options.find((opt) => regex.test(opt.textContent ?? ''));
        return found ? (found as HTMLOptionElement).value : '';
      }, optionLabel.source);
    await nativeSelect.selectOption(matchedValue);
  }
}

test.use({ viewport: { width: 1280, height: 840 } });

test.beforeEach(async ({ page }) => {
  await seedAcceptedCookieConsent(page);
});

test.describe('Homebrew Magic Item Creator Flow — HB-05 → HB-05b', () => {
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

  test('HB-05 renders Hoard Dark Gold canvas, 2-step stepper, item sections, and back navigation', async ({
    page,
  }) => {
    await page.goto('/homebrew/new/item');

    // Hoard Dark Gold canvas background (#12151A -> rgb(18, 21, 26))
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bodyBg).toBe('rgb(18, 21, 26)');

    // 2-step stepper
    await expect(page.getByText(/HOMEBREW FORGE/i)).toBeVisible();
    await expect(page.getByText(/I\.\s*Item Basics/i)).toBeVisible();
    await expect(page.getByText(/II\.\s*Overview/i)).toBeVisible();

    // Header & primary CTA
    await expect(
      page.getByRole('heading', { level: 1, name: /^Create Homebrew Item$/i }),
    ).toBeVisible();
    await expect(
      page
        .getByRole('button', { name: /Continue to Overview\s*→/i })
        .or(page.getByRole('link', { name: /Continue to Overview\s*→/i }))
        .first(),
    ).toBeVisible();

    // Section headers
    await expect(page.getByText(/ITEM IDENTITY\s*&\s*BASE STATS/i)).toBeVisible();
    await expect(page.getByText(/CHARGES,\s*MODIFIERS\s*&\s*ACTIVATIONS/i)).toBeVisible();
    await expect(page.getByText(/LIMITED USE\s*\/\s*CHARGES/i)).toBeVisible();

    // Physical Dice First rule on HB-05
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

  test('completes full flow: HB-05 item basics → HB-05b overview → POST /api/homebrew 201 → /homebrew', async ({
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
            id: 'hb-item-sunforged-longsword',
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

    // Step 1: HB-05 — Fill required item identity fields
    await page.goto('/homebrew/new/item');

    const continueBtn = page.getByRole('button', { name: /Continue to Overview\s*→/i }).first();
    await expect(continueBtn).toBeDisabled();

    await page.getByLabel(/Item Name/i).fill('Sunforged Longsword');
    await selectDropdownOption(page, /Item Category/i, /^Weapon$/i, 'Weapon');
    await selectDropdownOption(page, /Rarity/i, /^Rare$/i, 'Rare');
    await page
      .getByLabel(/Description\s*&\s*Tabletop Lore/i)
      .fill('A radiant longsword quenched in solar fire, shedding warm golden light.');

    // Continue button becomes enabled once required fields are filled
    await expect(continueBtn).toBeEnabled();

    // Physical Dice First rule on HB-05
    await assertNoDigitalDiceControls(page);

    // Step 2: Continue to Overview → HB-05b
    await continueBtn.click();
    await expect(page).toHaveURL(/\/homebrew\/new\/item\/overview$/);

    // Verify HB-05b Overview & summary cards
    await expect(page.getByRole('heading', { level: 1, name: /^Item Overview$/i })).toBeVisible();
    await expect(page.getByText('Sunforged Longsword').first()).toBeVisible();
    await expect(page.getByText(/LIMITED USE\s*\/\s*CHARGES/i).first()).toBeVisible();
    await expect(page.getByText(/MODIFIERS/i).first()).toBeVisible();
    await expect(page.getByText(/SPELLS/i).first()).toBeVisible();
    await expect(page.getByText(/ACTIONS/i).first()).toBeVisible();

    // Physical Dice First rule on HB-05b
    await assertNoDigitalDiceControls(page);

    // Click "Save Item to Hoard →" → POST /api/homebrew (201) → /homebrew
    await page.getByRole('button', { name: /Save Item to Hoard\s*→/i }).click();
    await expect(page).toHaveURL(/\/homebrew$/);

    expect(capturedPostPayload).not.toBeNull();
    expect(capturedPostPayload!.type).toBe('item');
    expect(capturedPostPayload!.name).toBe('Sunforged Longsword');
  });
});
