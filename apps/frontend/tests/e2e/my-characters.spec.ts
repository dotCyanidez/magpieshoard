import { expect, test, type Page } from '@playwright/test';

const FORBIDDEN_DICE_CONTROL_PATTERN = /roll\s*d\d+|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;

const DEMO_USER = {
  id: '00000000-0000-4000-8000-0000000000aa',
  email: 'rowan.demo@magpieshoard.local',
  displayName: 'Rowan Demo',
  linkedProviders: [],
  createdAt: '2026-12-12T08:00:00.000Z',
};

const ROWAN_SUMMARY = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Rowan Halstead',
  speciesId: 'human',
  speciesName: 'Human',
  classId: 'paladin',
  className: 'Paladin',
  level: 1,
  backgroundId: 'soldier',
  updatedAt: '2026-12-12T10:00:00.000Z',
};

async function assertNoDigitalDiceControls(page: Page) {
  const interactiveTexts = await page
    .locator('button, a, [role="button"], input[type="button"], input[type="submit"]')
    .allTextContents();

  const offendingControls = interactiveTexts.filter((text) =>
    FORBIDDEN_DICE_CONTROL_PATTERN.test(text),
  );
  expect(offendingControls).toEqual([]);
}

test.use({ viewport: { width: 1280, height: 840 } });

test.describe('MH-203 — My Characters Roster (00b Empty State & 00c Saved Cards)', () => {
  test('00b — displays Hoard Dark Gold empty state with exact rogue copy and zero dice rollers', async ({
    page,
  }) => {
    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(DEMO_USER),
      });
    });

    await page.route('**/api/characters', async (route) => {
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

    await page.goto('/characters');

    // Hoard Dark Gold canvas (#12151A -> rgb(18, 21, 26))
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bodyBg).toBe('rgb(18, 21, 26)');

    // Exact Figma V8 00b empty hoard copy
    await expect(
      page.getByText('Oh no! It looks like a rogue snuck past our guards and stole your hoard!'),
    ).toBeVisible();

    // Primary CTA to create a character
    const createCta = page
      .getByRole('link', { name: /Create.*character/i })
      .or(page.getByRole('button', { name: /Create.*character/i }))
      .first();
    await expect(createCta).toBeVisible();

    await assertNoDigitalDiceControls(page);
  });

  test('00c — displays Rowan Halstead saved card, supports delete confirmation dialog, and enforces zero dice rollers', async ({
    page,
  }) => {
    let roster = [ROWAN_SUMMARY];

    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(DEMO_USER),
      });
    });

    await page.route('**/api/characters', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(roster),
        });
        return;
      }
      await route.continue();
    });

    await page.route(`**/api/characters/${ROWAN_SUMMARY.id}`, async (route) => {
      if (route.request().method() === 'DELETE') {
        roster = roster.filter((c) => c.id !== ROWAN_SUMMARY.id);
        await route.fulfill({ status: 204, body: '' });
        return;
      }
      await route.continue();
    });

    await page.goto('/characters');

    // Saved card for Rowan Halstead
    await expect(page.getByText('Rowan Halstead')).toBeVisible();
    await expect(page.getByText(/Human/i).first()).toBeVisible();
    await expect(page.getByText(/Paladin/i).first()).toBeVisible();
    await expect(page.getByText(/Level\s*1|Lv\.?\s*1/i).first()).toBeVisible();

    // Open Sheet link / action points to /characters/:id
    const openAction = page
      .getByRole('link', { name: /Open|Sheet|Rowan Halstead/i })
      .or(page.getByRole('button', { name: /Open|Sheet/i }))
      .first();
    await expect(openAction).toBeVisible();

    await assertNoDigitalDiceControls(page);

    // Click Delete -> opens confirmation dialog
    const deleteButton = page.getByRole('button', { name: /Delete/i }).first();
    await expect(deleteButton).toBeVisible();
    await deleteButton.click();

    const confirmDialog = page.getByRole('dialog').or(page.getByRole('alertdialog')).first();
    await expect(confirmDialog).toBeVisible();

    // Cancel keeps Rowan in the roster
    const cancelBtn = confirmDialog.getByRole('button', { name: /Cancel/i }).first();
    await cancelBtn.click();
    await expect(page.getByText('Rowan Halstead')).toBeVisible();

    // Re-open confirmation and confirm deletion -> transitions to 00b empty state
    await deleteButton.click();
    await expect(confirmDialog).toBeVisible();

    const confirmDeleteBtn = confirmDialog.getByRole('button', { name: /Delete|Confirm/i }).first();
    await confirmDeleteBtn.click();

    await expect(
      page.getByText('Oh no! It looks like a rogue snuck past our guards and stole your hoard!'),
    ).toBeVisible();

    await assertNoDigitalDiceControls(page);
  });
});
