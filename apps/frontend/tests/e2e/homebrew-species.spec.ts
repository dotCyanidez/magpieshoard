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

test.describe('Homebrew Species Creator Flow — HB-02 → HB-02t → HB-02b', () => {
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

  test('HB-02 renders Hoard Dark Gold canvas, 2-step stepper, identity & traits cards, and back navigation to /homebrew/new', async ({
    page,
  }) => {
    await page.goto('/homebrew/new/species');

    // Hoard Dark Gold canvas background (#12151A -> rgb(18, 21, 26))
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bodyBg).toBe('rgb(18, 21, 26)');

    // 2-step stepper
    await expect(page.getByText(/HOMEBREW FORGE/i)).toBeVisible();
    await expect(page.getByText(/I\.\s*Species & Traits/i)).toBeVisible();
    await expect(page.getByText(/II\.\s*Overview/i)).toBeVisible();

    // Header & primary CTA
    await expect(
      page.getByRole('heading', { level: 1, name: /^Create Homebrew Species$/i }),
    ).toBeVisible();
    await expect(
      page
        .getByRole('button', { name: /Continue to Overview\s*→/i })
        .or(page.getByRole('link', { name: /Continue to Overview\s*→/i }))
        .first(),
    ).toBeVisible();

    // Left card: SPECIES IDENTITY & BASICS
    await expect(page.getByText(/SPECIES IDENTITY & BASICS/i)).toBeVisible();
    await expect(page.getByLabel(/Species Name/i)).toBeVisible();
    await expect(page.getByLabel(/Short Description \(Grid Card\)/i)).toBeVisible();
    await expect(page.getByLabel(/^Size$/i)).toBeVisible();
    await expect(page.getByLabel(/Walking Speed \(ft\)/i)).toBeVisible();
    await expect(page.getByLabel(/Creature Type/i)).toBeVisible();
    await expect(page.getByText(/Has Subspecies \/ Lineages\?/i)).toBeVisible();
    await expect(
      page.getByRole('button', { name: /^Yes$/i }).or(page.getByLabel(/^Yes$/i)).first(),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /^No$/i }).or(page.getByLabel(/^No$/i)).first(),
    ).toBeVisible();
    await expect(page.getByLabel(/Lore & Appearance/i)).toBeVisible();

    // Right card: SPECIES TRAITS & MECHANICS
    await expect(page.getByText(/SPECIES TRAITS & MECHANICS/i)).toBeVisible();
    await expect(
      page
        .getByRole('button', { name: /\+\s*Add Trait/i })
        .or(page.getByRole('link', { name: /\+\s*Add Trait/i }))
        .first(),
    ).toBeVisible();

    // Physical Dice First rule on HB-02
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

  test('completes full flow: HB-02 identity → HB-02t add trait with attachment → HB-02b overview → POST /api/homebrew 201 → /homebrew', async ({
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
            id: 'hb-species-starforged',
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

    // Step 1: HB-02 — Fill species identity
    await page.goto('/homebrew/new/species');

    await page.getByLabel(/Species Name/i).fill('Starforged Kin');
    await page
      .getByLabel(/Short Description \(Grid Card\)/i)
      .fill('Radiant wanderers born from fallen comets.');
    await page.getByLabel(/Walking Speed \(ft\)/i).fill('35');
    await page
      .getByLabel(/Lore & Appearance/i)
      .fill('Crystalline veins shimmer beneath their skin.');

    // Navigate to HB-02t via "+ Add Trait"
    const addTraitButton = page
      .getByRole('button', { name: /\+\s*Add Trait/i })
      .or(page.getByRole('link', { name: /\+\s*Add Trait/i }))
      .first();
    await addTraitButton.click();
    await expect(page).toHaveURL(/\/homebrew\/new\/species\/traits\/new$/);

    // Step 2: HB-02t — Verify trait editor UI and all 6 modular attachment rows
    await expect(
      page
        .getByRole('link', { name: /←\s*Back to Species/i })
        .or(page.getByRole('button', { name: /←\s*Back to Species/i }))
        .first(),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { level: 1, name: /^Add Species Trait$/i }),
    ).toBeVisible();
    await expect(page.getByText(/TRAIT BASICS/i)).toBeVisible();
    await expect(page.getByText(/TRAIT MECHANICS & ATTACHMENTS/i)).toBeVisible();

    for (const category of ATTACHMENT_CATEGORIES) {
      await expect(page.getByText(category, { exact: true }).first()).toBeVisible();
    }

    // Physical Dice First rule on HB-02t
    await assertNoDigitalDiceControls(page);

    // Fill trait basics
    await page.getByLabel(/^Name\s*\*?$/i).fill('Starlight Resistance');
    await page
      .getByLabel(/^Description$/i)
      .fill('You have resistance to radiant damage and emit dim light in a 10-foot radius.');

    // Open Modifiers attachment modal, add an item, and verify counter increments to "1 added"
    const modifiersRow = page
      .locator('div, section, li')
      .filter({ has: page.getByText('Modifiers', { exact: true }) })
      .filter({ has: page.getByRole('button', { name: /\+\s*Add/i }) })
      .last();

    await modifiersRow.getByRole('button', { name: /\+\s*Add/i }).click();

    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();

    const modalInputs = modal.locator('input[type="text"], input:not([type]), textarea');
    await modalInputs.nth(0).fill('Radiant Resistance');
    if ((await modalInputs.count()) > 1) {
      await modalInputs.nth(1).fill('Resistance to radiant damage');
    }

    const modalSubmit = modal.getByRole('button', { name: /Add|Save|Attach/i }).last();
    await modalSubmit.click();

    await expect(modal).toBeHidden();
    await expect(modifiersRow.getByText(/1\s+added/i)).toBeVisible();

    // Save Trait → returns to HB-02 with trait visible
    await page.getByRole('button', { name: /Save Trait\s*→/i }).click();
    await expect(page).toHaveURL(/\/homebrew\/new\/species$/);
    await expect(page.getByText('Starlight Resistance')).toBeVisible();

    // Step 3: Continue to Overview → HB-02b
    const continueBtn = page
      .getByRole('button', { name: /Continue to Overview\s*→/i })
      .or(page.getByRole('link', { name: /Continue to Overview\s*→/i }))
      .first();
    await continueBtn.click();
    await expect(page).toHaveURL(/\/homebrew\/new\/species\/overview$/);

    // Verify HB-02b Overview content
    await expect(
      page
        .getByRole('link', { name: /←\s*Edit Species/i })
        .or(page.getByRole('button', { name: /←\s*Edit Species/i }))
        .first(),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { level: 1, name: /^Species Overview$/i }),
    ).toBeVisible();
    await expect(page.getByText(/HOMEBREW SPECIES\s*·\s*READY TO SAVE/i)).toBeVisible();
    await expect(page.getByText('Starforged Kin')).toBeVisible();

    await expect(page.getByText(/CORE STATS/i)).toBeVisible();
    await expect(page.getByText(/Medium or Small/i)).toBeVisible();
    await expect(page.getByText(/35\s*ft/i)).toBeVisible();
    await expect(page.getByText(/Humanoid/i)).toBeVisible();

    await expect(page.getByText(/TEMPLATE & SOURCE/i)).toBeVisible();
    await expect(page.getByText('Starlight Resistance')).toBeVisible();

    // Physical Dice First rule on HB-02b
    await assertNoDigitalDiceControls(page);

    // Click "Save Species to Hoard →" → POST /api/homebrew (201) → /homebrew
    await page.getByRole('button', { name: /Save Species to Hoard\s*→/i }).click();
    await expect(page).toHaveURL(/\/homebrew$/);

    expect(capturedPostPayload).not.toBeNull();
    expect(capturedPostPayload!.type).toBe('species');
    expect(capturedPostPayload!.name).toBe('Starforged Kin');
    expect(capturedPostPayload!.payload).toMatchObject({
      size: 'Medium or Small',
      speedFt: 35,
      creatureType: 'Humanoid',
      hasSubspecies: false,
    });
  });
});
