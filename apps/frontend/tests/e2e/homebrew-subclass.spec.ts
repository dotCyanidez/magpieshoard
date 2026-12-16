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

test.describe('Homebrew Subclass Creator Flow — HB-04 → HB-04f → HB-04b', () => {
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

  test('HB-04 renders Hoard Dark Gold canvas, 2-step stepper, subclass identity section, and back navigation', async ({
    page,
  }) => {
    await page.goto('/homebrew/new/subclass');

    // Hoard Dark Gold canvas background (#12151A -> rgb(18, 21, 26))
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bodyBg).toBe('rgb(18, 21, 26)');

    // 2-step stepper
    await expect(page.getByText(/HOMEBREW FORGE/i)).toBeVisible();
    await expect(page.getByText(/I\.\s*Base Class\s*&\s*Info/i)).toBeVisible();
    await expect(page.getByText(/II\.\s*Overview/i)).toBeVisible();

    // Header & primary CTA
    await expect(
      page.getByRole('heading', { level: 1, name: /^Create Homebrew Subclass$/i }),
    ).toBeVisible();
    await expect(
      page
        .getByRole('button', { name: /Continue to Overview\s*→/i })
        .or(page.getByRole('link', { name: /Continue to Overview\s*→/i }))
        .first(),
    ).toBeVisible();

    // Subclass identity section & Add Feature button
    await expect(page.getByText(/SUBCLASS IDENTITY\s*&\s*BASE CLASS/i)).toBeVisible();
    await expect(
      page
        .getByRole('button', { name: /\+\s*Add Feature/i })
        .or(page.getByRole('link', { name: /\+\s*Add Feature/i }))
        .first(),
    ).toBeVisible();

    // Physical Dice First rule on HB-04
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

  test('completes full flow: HB-04 identity & Paladin level gaps → HB-04f add feature with prerequisite → HB-04b overview → POST /api/homebrew 201 → /homebrew', async ({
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
            id: 'hb-subclass-gilded-wing',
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

    // Step 1: HB-04 — Fill subclass identity & base class
    await page.goto('/homebrew/new/subclass');

    const continueBtn = page.getByRole('button', { name: /Continue to Overview\s*→/i }).first();
    await expect(continueBtn).toBeDisabled();

    await selectDropdownOption(page, /Base Class/i, /^Paladin$/i, 'Paladin');
    await page.getByLabel(/Subclass Name/i).fill('Oath of the Gilded Wing');
    await page
      .getByLabel(/Short Description/i)
      .fill('Radiant paladins sworn to guard ancient vaults and sacred hoards.');
    await page
      .getByLabel(/Full Lore\s*&\s*Tenets/i)
      .fill('Keepers of the Gilded Wing uphold vigilance, stewardship, and unyielding radiance.');

    // Continue button becomes enabled and right-hand header shows Paladin's 2024 level gaps
    await expect(continueBtn).toBeEnabled();
    await expect(page.getByText(/3,\s*7,\s*15,?\s*and\s*20/i)).toBeVisible();

    // Navigate to HB-04f via "+ Add Feature"
    const addFeatureBtn = page
      .getByRole('button', { name: /\+\s*Add Feature/i })
      .or(page.getByRole('link', { name: /\+\s*Add Feature/i }))
      .first();
    await addFeatureBtn.click();
    await expect(page).toHaveURL(/\/homebrew\/new\/subclass\/features\/new$/);

    // Physical Dice First rule on HB-04f
    await assertNoDigitalDiceControls(page);

    // Fill feature basics
    await page.getByLabel(/^Name\s*\*?$/i).fill('Aura of the Vault');
    await selectDropdownOption(page, /Level Available/i, /^(Level\s*)?7$/i);
    await page
      .getByLabel(/^Description$/i)
      .fill('You and friendly creatures within 10 feet gain resistance to psychic damage.');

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
    await modalInputs.nth(0).fill('Paladin Level 7+');
    if ((await modalInputs.count()) > 1) {
      await modalInputs.nth(1).fill('Requires Paladin level 7 or higher.');
    }

    const modalSubmit = modal.getByRole('button', { name: /Add|Save|Attach/i }).last();
    await modalSubmit.click();

    await expect(modal).toBeHidden();
    await expect(prerequisitesRow.getByText(/1\s+added/i)).toBeVisible();

    // Save Feature → returns to HB-04 showing saved feature row with its Lv 7 badge
    await page.getByRole('button', { name: /Save Feature\s*→/i }).click();
    await expect(page).toHaveURL(/\/homebrew\/new\/subclass$/);
    await expect(page.getByText('Aura of the Vault')).toBeVisible();
    await expect(page.getByText(/Lv\.?\s*7\b/i).first()).toBeVisible();

    // Step 2: Continue to Overview → HB-04b
    await continueBtn.click();
    await expect(page).toHaveURL(/\/homebrew\/new\/subclass\/overview$/);

    // Verify HB-04b Overview & saved feature card
    await expect(
      page.getByRole('heading', { level: 1, name: /^Subclass Overview$/i }),
    ).toBeVisible();
    await expect(page.getByText('Oath of the Gilded Wing').first()).toBeVisible();
    await expect(page.getByText(/LEVEL\s*7\s*[·•-]\s*AURA OF THE VAULT/i).first()).toBeVisible();

    // Physical Dice First rule on HB-04b
    await assertNoDigitalDiceControls(page);

    // Click "Save Subclass to Hoard →" → POST /api/homebrew (201) → /homebrew
    await page.getByRole('button', { name: /Save Subclass to Hoard\s*→/i }).click();
    await expect(page).toHaveURL(/\/homebrew$/);

    expect(capturedPostPayload).not.toBeNull();
    expect(capturedPostPayload!.type).toBe('subclass');
    expect(capturedPostPayload!.name).toBe('Oath of the Gilded Wing');
  });
});
