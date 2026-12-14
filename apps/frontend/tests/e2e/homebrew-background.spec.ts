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

async function selectMultiOption(
  page: Page,
  fieldLabel: RegExp,
  optionLabel: RegExp,
  nativeOptionValue: string,
): Promise<void> {
  const chipButton = page.getByRole('button', { name: optionLabel });
  if ((await chipButton.count()) > 0) {
    await chipButton.first().click();
    return;
  }

  const checkbox = page.getByRole('checkbox', { name: optionLabel });
  if ((await checkbox.count()) > 0) {
    await checkbox.first().check();
    return;
  }

  await selectDropdownOption(page, fieldLabel, optionLabel, nativeOptionValue);
}

test.use({ viewport: { width: 1280, height: 840 } });

test.beforeEach(async ({ page }) => {
  await seedAcceptedCookieConsent(page);
});

test.describe('Homebrew Background Creator Flow — HB-07 → HB-07f → HB-07b', () => {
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

  test('HB-07 renders Hoard Dark Gold canvas, 3-step stepper, background sections, and back navigation', async ({
    page,
  }) => {
    await page.goto('/homebrew/new/background');

    // Hoard Dark Gold canvas background (#12151A -> rgb(18, 21, 26))
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bodyBg).toBe('rgb(18, 21, 26)');

    // 3-step stepper
    await expect(page.getByText(/HOMEBREW FORGE/i)).toBeVisible();
    await expect(page.getByText(/I\.\s*Origin\s*&\s*Proficiencies/i)).toBeVisible();
    await expect(page.getByText(/II\.\s*Features\s*&\s*Gear/i)).toBeVisible();
    await expect(page.getByText(/III\.\s*Overview/i)).toBeVisible();

    // Header & primary CTA
    await expect(
      page.getByRole('heading', { level: 1, name: /^Create Homebrew Background$/i }),
    ).toBeVisible();
    await expect(
      page
        .getByRole('button', { name: /Continue to Overview\s*→/i })
        .or(page.getByRole('link', { name: /Continue to Overview\s*→/i }))
        .first(),
    ).toBeVisible();

    // Section headers & Add Feature button
    await expect(page.getByText(/BACKGROUND\s*&\s*2024\s*ORIGIN/i)).toBeVisible();
    await expect(page.getByText(/STARTING EQUIPMENT\s*&\s*FEATURES/i)).toBeVisible();
    await expect(
      page
        .getByRole('button', { name: /\+\s*Add Feature/i })
        .or(page.getByRole('link', { name: /\+\s*Add Feature/i }))
        .first(),
    ).toBeVisible();

    // Physical Dice First rule on HB-07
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

  test('completes full flow: HB-07 origin & proficiencies → HB-07f add feature → HB-07b overview → POST /api/homebrew 201 → /homebrew', async ({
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
            id: 'hb-background-guild-archivist',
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

    // Step 1: HB-07 — Fill background origin & proficiencies
    await page.goto('/homebrew/new/background');

    const continueBtn = page.getByRole('button', { name: /Continue to Overview\s*→/i }).first();
    await expect(continueBtn).toBeDisabled();

    await page.getByLabel(/Background Name/i).fill('Guild Archivist');
    await selectDropdownOption(page, /Origin Feat/i, /^Skilled\b/i, 'Skilled');
    await selectMultiOption(
      page,
      /Allowed Ability Score Bonuses/i,
      /^Intelligence$/i,
      'Intelligence',
    );
    await selectMultiOption(page, /Skill Proficiencies/i, /^History$/i, 'History');
    await page
      .getByLabel(/Origin Lore\s*&\s*Narrative Hook/i)
      .fill('Trained in the grand vaults of the Merchant Guild, you catalog treaties and relics.');

    // Continue button becomes enabled once required origin fields are filled
    await expect(continueBtn).toBeEnabled();

    // Navigate to HB-07f via "+ Add Feature"
    const addFeatureBtn = page
      .getByRole('button', { name: /\+\s*Add Feature/i })
      .or(page.getByRole('link', { name: /\+\s*Add Feature/i }))
      .first();
    await addFeatureBtn.click();
    await expect(page).toHaveURL(/\/homebrew\/new\/background\/features\/new$/);

    // Physical Dice First rule on HB-07f
    await assertNoDigitalDiceControls(page);

    // Verify 3 background attachment rows
    await expect(page.getByText('Modifiers', { exact: true })).toBeVisible();
    await expect(page.getByText('Options', { exact: true })).toBeVisible();
    await expect(page.getByText('Spells', { exact: true })).toBeVisible();

    // Fill feature Name & Description
    await page.getByLabel(/^Name\s*\*?$/i).fill("Archivist's Recall");
    await page
      .getByLabel(/^Description$/i)
      .fill('You can swiftly locate obscure guild charters, deeds, and historical references.');

    // Save Feature → returns to HB-07 showing saved feature row
    await page.getByRole('button', { name: /Save Feature\s*→/i }).click();
    await expect(page).toHaveURL(/\/homebrew\/new\/background$/);
    await expect(page.getByText("Archivist's Recall")).toBeVisible();

    // Step 2: Continue to Overview → HB-07b
    await continueBtn.click();
    await expect(page).toHaveURL(/\/homebrew\/new\/background\/overview$/);

    // Verify HB-07b Overview & summary cards
    await expect(
      page.getByRole('heading', { level: 1, name: /^Background Overview$/i }),
    ).toBeVisible();
    await expect(page.getByText('Guild Archivist').first()).toBeVisible();
    await expect(page.getByText(/ABILITY SCORE BONUSES\s*\(2024\)/i)).toBeVisible();
    await expect(page.getByText(/ORIGIN FEAT/i).first()).toBeVisible();
    await expect(page.getByText(/PROFICIENCIES/i).first()).toBeVisible();
    await expect(page.getByText(/STARTING EQUIPMENT/i).first()).toBeVisible();
    await expect(page.getByText(/BACKGROUND FEATURE/i).first()).toBeVisible();

    // Physical Dice First rule on HB-07b
    await assertNoDigitalDiceControls(page);

    // Click "Save Background to Hoard →" → POST /api/homebrew (201) → /homebrew
    await page.getByRole('button', { name: /Save Background to Hoard\s*→/i }).click();
    await expect(page).toHaveURL(/\/homebrew$/);

    expect(capturedPostPayload).not.toBeNull();
    expect(capturedPostPayload!.type).toBe('background');
    expect(capturedPostPayload!.name).toBe('Guild Archivist');
  });
});
