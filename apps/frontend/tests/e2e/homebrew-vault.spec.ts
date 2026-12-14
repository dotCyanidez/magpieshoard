import { test, expect } from '@playwright/test';
import { seedAcceptedCookieConsent } from './helpers/cookieConsent.js';

const FORBIDDEN_DICE_CONTROL_PATTERN = /roll\s*d\d+|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;

const SAVED_VAULT_ENTRIES = [
  {
    id: 'hb-species-vesperian',
    ownerUserId: '11111111-2222-3333-4444-555555555555',
    source: 'homebrew',
    type: 'species',
    name: 'Vesperian',
    shortDescription: 'Nocturnal moth-kin with twilight echolocation and quiet wings.',
    description: 'Born beneath eclipsed moons, Vesperians glide silently across cavern canopies.',
    templateSourceId: null,
    payload: { speedFt: 30, size: 'Medium' },
    createdAt: '2026-12-14T00:00:00.000Z',
    updatedAt: '2026-12-14T00:00:00.000Z',
  },
  {
    id: 'hb-class-chronomancer',
    ownerUserId: '11111111-2222-3333-4444-555555555555',
    source: 'homebrew',
    type: 'class',
    name: 'Chronomancer',
    shortDescription: 'Temporal arcanist bending initiative and echo turns.',
    description: 'Masters of hourglass fractures who borrow moments from parallel timelines.',
    templateSourceId: null,
    payload: { hitDie: 6 },
    createdAt: '2026-12-14T01:00:00.000Z',
    updatedAt: '2026-12-14T01:00:00.000Z',
  },
  {
    id: 'hb-subclass-gilded-wing',
    ownerUserId: '11111111-2222-3333-4444-555555555555',
    source: 'homebrew',
    type: 'subclass',
    name: 'Oath of the Gilded Wing',
    shortDescription: 'Paladin archetype sworn to guard ancient reliquaries.',
    description: 'Channel radiant feathers to shield allies and punish hoard-breakers.',
    templateSourceId: null,
    payload: { parentClass: 'Paladin' },
    createdAt: '2026-12-14T02:00:00.000Z',
    updatedAt: '2026-12-14T02:00:00.000Z',
  },
  {
    id: 'hb-item-sunforged-longsword',
    ownerUserId: '11111111-2222-3333-4444-555555555555',
    source: 'homebrew',
    type: 'item',
    name: 'Sunforged Longsword',
    shortDescription: 'Solar blade that flares with golden daylight.',
    description: 'Tempered in phoenix embers, this relic sheds bright light on command.',
    templateSourceId: null,
    payload: { rarity: 'rare' },
    createdAt: '2026-12-14T03:00:00.000Z',
    updatedAt: '2026-12-14T03:00:00.000Z',
  },
  {
    id: 'hb-feat-magpies-keen-eye',
    ownerUserId: '11111111-2222-3333-4444-555555555555',
    source: 'homebrew',
    type: 'feat',
    name: "Magpie's Keen Eye",
    shortDescription: 'Spot hidden compartments and gleaming traps effortlessly.',
    description: 'Grants keen appraisal of gemstones, secret catches, and subtle illusions.',
    templateSourceId: null,
    payload: { category: 'General' },
    createdAt: '2026-12-14T04:00:00.000Z',
    updatedAt: '2026-12-14T04:00:00.000Z',
  },
];

test.use({ viewport: { width: 1280, height: 840 } });

test.beforeEach(async ({ page }) => {
  await seedAcceptedCookieConsent(page);
});

test.describe('HB-00b — My Homebrew (Saved Vault)', () => {
  let deletedIds: string[];

  test.beforeEach(async ({ page }) => {
    deletedIds = [];
    let currentEntries = [...SAVED_VAULT_ENTRIES];

    await page.route('**/api/homebrew**', async (route) => {
      const request = route.request();
      const method = request.method();

      if (method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(currentEntries),
        });
        return;
      }

      if (method === 'DELETE') {
        const url = new URL(request.url());
        const id = url.pathname.split('/').pop() ?? '';
        deletedIds.push(id);
        currentEntries = currentEntries.filter((entry) => entry.id !== id);
        await route.fulfill({ status: 204 });
        return;
      }

      await route.continue();
    });
  });

  test('renders Hoard Dark Gold saved vault with header, category filter pills, search input, counter, and 5 cards', async ({
    page,
  }) => {
    await page.goto('/homebrew');

    // Hoard Dark Gold canvas background (#12151A -> rgb(18, 21, 26))
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bodyBg).toBe('rgb(18, 21, 26)');

    // Header
    await expect(page.getByText('YOUR HOMEBREW FORGE')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: /^My homebrew$/i })).toBeVisible();
    const createCta = page
      .getByRole('link', { name: /\+\s*Create homebrew/i })
      .or(page.getByRole('button', { name: /\+\s*Create homebrew/i }))
      .first();
    await expect(createCta).toBeVisible();

    // Category filter pills with counts
    await expect(page.getByRole('button', { name: /All\s*5/i }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Species\s*1/i }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Classes\s*1/i }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Subclasses\s*1/i }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Items\s*1/i }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Feats\s*1/i }).first()).toBeVisible();

    // Search input and section counter
    await expect(page.getByPlaceholder('Find homebrew by name, tag, or class...')).toBeVisible();
    await expect(page.getByText(/YOUR CREATIONS\s*\/\s*5/i)).toBeVisible();

    // Empty vault card must NOT be shown when entries exist
    await expect(page.getByRole('heading', { name: /What will you forge next\?/i })).toHaveCount(0);

    // All 5 saved homebrew cards: type badges, Active in Builder, titles, descriptions, and actions
    const expectedBadges = ['SPECIES', 'FULL CLASS', 'SUBCLASS', 'MAGIC ITEM', 'FEAT'];
    for (const badge of expectedBadges) {
      await expect(page.getByText(badge, { exact: true }).first()).toBeVisible();
    }

    expect(await page.getByText(/Active in Builder/i).count()).toBeGreaterThanOrEqual(5);

    for (const entry of SAVED_VAULT_ENTRIES) {
      await expect(page.getByText(entry.name, { exact: true }).first()).toBeVisible();
      await expect(page.getByText(entry.shortDescription).first()).toBeVisible();
    }

    expect(
      await page
        .getByRole('link', { name: /View\s*↗/i })
        .or(page.getByRole('button', { name: /View\s*↗/i }))
        .count(),
    ).toBeGreaterThanOrEqual(5);
    expect(
      await page
        .getByRole('link', { name: /^Edit$/i })
        .or(page.getByRole('button', { name: /^Edit$/i }))
        .count(),
    ).toBeGreaterThanOrEqual(5);
    expect(await page.getByRole('button', { name: /^Delete$/i }).count()).toBeGreaterThanOrEqual(5);
  });

  test('filters visible cards and updates counter when clicking a category filter pill', async ({
    page,
  }) => {
    await page.goto('/homebrew');

    await expect(page.getByText(/YOUR CREATIONS\s*\/\s*5/i)).toBeVisible();

    await page
      .getByRole('button', { name: /Species\s*1/i })
      .first()
      .click();

    await expect(page.getByText(/YOUR CREATIONS\s*\/\s*1/i)).toBeVisible();
    await expect(page.getByText('Vesperian', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Chronomancer', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Oath of the Gilded Wing', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Sunforged Longsword', { exact: true })).toHaveCount(0);
    await expect(page.getByText("Magpie's Keen Eye", { exact: true })).toHaveCount(0);

    // Switching back to All restores all 5 cards
    await page
      .getByRole('button', { name: /All\s*5/i })
      .first()
      .click();
    await expect(page.getByText(/YOUR CREATIONS\s*\/\s*5/i)).toBeVisible();
    await expect(page.getByText('Chronomancer', { exact: true }).first()).toBeVisible();
  });

  test('filters cards live on search input and shows a clearable no-matches message without reverting to empty vault card', async ({
    page,
  }) => {
    await page.goto('/homebrew');

    const searchInput = page.getByPlaceholder('Find homebrew by name, tag, or class...');
    await searchInput.fill('Sunforged');

    await expect(page.getByText(/YOUR CREATIONS\s*\/\s*1/i)).toBeVisible();
    await expect(page.getByText('Sunforged Longsword', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Vesperian', { exact: true })).toHaveCount(0);

    // Search with zero matches
    await searchInput.fill('nonexistent-astral-relic-999');

    await expect(page.getByText(/YOUR CREATIONS\s*\/\s*0/i)).toBeVisible();
    await expect(page.getByRole('heading', { name: /What will you forge next\?/i })).toHaveCount(0);
    await expect(
      page.getByText(/no.*match|nothing matches|no creations match|no homebrew match/i).first(),
    ).toBeVisible();

    const clearControl = page.getByRole('button', { name: /clear|reset/i }).first();
    if (await clearControl.isVisible()) {
      await clearControl.click();
    } else {
      await searchInput.fill('');
    }

    await expect(page.getByText(/YOUR CREATIONS\s*\/\s*5/i)).toBeVisible();
    await expect(page.getByText('Vesperian', { exact: true }).first()).toBeVisible();
  });

  test('deletes a saved homebrew card via DELETE /api/homebrew/:id and removes it from the vault', async ({
    page,
  }) => {
    await page.goto('/homebrew');

    await expect(page.getByText('Vesperian', { exact: true }).first()).toBeVisible();

    const vesperianCard = page
      .locator('article, section, li, div')
      .filter({ has: page.getByText('Vesperian', { exact: true }) })
      .filter({ has: page.getByRole('button', { name: /^Delete$/i }) })
      .last();

    await vesperianCard.getByRole('button', { name: /^Delete$/i }).click();

    // If a confirmation button or dialog appears, confirm deletion
    const confirmButton = page
      .getByRole('button', { name: /confirm|yes,?\s*delete|delete\s+permanently/i })
      .or(page.getByRole('dialog').getByRole('button', { name: /delete/i }))
      .first();
    if (await confirmButton.isVisible({ timeout: 1000 }).catch(() => false)) {
      await confirmButton.click();
    }

    await expect.poll(() => deletedIds).toContain('hb-species-vesperian');
    await expect(page.getByText('Vesperian', { exact: true })).toHaveCount(0);
    await expect(page.getByText(/YOUR CREATIONS\s*\/\s*4/i)).toBeVisible();
  });

  test('enforces Physical Dice First rule — zero digital dice roller controls in the DOM', async ({
    page,
  }) => {
    await page.goto('/homebrew');

    await expect(page.getByText('Vesperian', { exact: true }).first()).toBeVisible();

    const interactiveTexts = await page
      .locator('button, a, [role="button"], input[type="button"], input[type="submit"]')
      .allTextContents();

    const offendingControls = interactiveTexts.filter((text) =>
      FORBIDDEN_DICE_CONTROL_PATTERN.test(text),
    );
    expect(offendingControls).toEqual([]);
  });
});
