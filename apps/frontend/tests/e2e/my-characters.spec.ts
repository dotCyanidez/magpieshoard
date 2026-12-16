import { expect, test, type Locator, type Page } from '@playwright/test';
import { seedAcceptedCookieConsent } from './helpers/cookieConsent.js';

const FORBIDDEN_DICE_CONTROL_PATTERN = /roll\s*d\d+|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;

const DEMO_USER = {
  id: '00000000-0000-4000-8000-0000000000aa',
  email: 'rowan.demo@magpieshoard.local',
  displayName: 'Rowan Demo',
  linkedProviders: [],
  createdAt: '2026-12-12T08:00:00.000Z',
};

interface MockCharacterSummary {
  id: string;
  name: string;
  speciesId: string;
  speciesName: string;
  classId: string;
  className: string;
  level: number;
  backgroundId: string;
  backgroundName: string;
  createdAt: string;
  updatedAt: string;
}

const ROWAN_SUMMARY: MockCharacterSummary = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Rowan Halstead',
  speciesId: 'human',
  speciesName: 'Human',
  classId: 'paladin',
  className: 'Paladin',
  level: 1,
  backgroundId: 'soldier',
  backgroundName: 'Soldier',
  createdAt: '2026-12-12T10:00:00.000Z',
  updatedAt: '2026-12-12T10:00:00.000Z',
};

const SYLVARA_SUMMARY: MockCharacterSummary = {
  id: '00000000-0000-4000-8000-000000000002',
  name: 'Sylvara Moonwhisper',
  speciesId: 'elf',
  speciesName: 'Elf',
  classId: 'wizard',
  className: 'Wizard',
  level: 5,
  backgroundId: 'sage',
  backgroundName: 'Sage',
  createdAt: '2026-12-01T09:00:00.000Z',
  updatedAt: '2026-12-12T11:00:00.000Z',
};

// Exact Figma V8 copy (00b / 00c)
const EYEBROW = 'YOUR PERSONAL HOARD';
const PAGE_TITLE = 'My characters';
const SUBTITLE = 'Every hero, every possibility. Keep their stories close.';
const SEARCH_PLACEHOLDER = 'Find a character by name or class';
const CALLOUT_TITLE = 'An idea is all you need.';
const CALLOUT_BODY =
  'The character builder guides you through species, class, background, abilities, and equipment. Your next hero is only a few choices away.';
const EMPTY_HEADING = 'Who will you be next?';
const EMPTY_COPY = 'Oh no! It looks like a rogue snuck past our guards and stole your hoard!';
const EMPTY_CARD_NAME = 'Empty character hoard';
const NO_MATCH_COPY = /No characters match your search/;
const BUILDER_HREF = '/builder/species';

const SIZE_TOLERANCE_PX = 2;

async function assertNoDigitalDiceControls(page: Page) {
  const interactiveTexts = await page
    .locator('button, a, [role="button"], input[type="button"], input[type="submit"]')
    .allTextContents();

  const offendingControls = interactiveTexts.filter((text) =>
    FORBIDDEN_DICE_CONTROL_PATTERN.test(text),
  );
  expect(offendingControls).toEqual([]);
}

/**
 * Route-mocks the auth session and the roster API (GET list + per-character DELETE).
 * `deleteCalls()` returns the ids the page has issued DELETE requests for.
 */
async function mockRosterApi(
  page: Page,
  initialRoster: MockCharacterSummary[],
): Promise<{ deleteCalls: () => string[] }> {
  let roster = [...initialRoster];
  const deletedIds: string[] = [];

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

  for (const character of initialRoster) {
    await page.route(`**/api/characters/${character.id}`, async (route) => {
      if (route.request().method() === 'DELETE') {
        deletedIds.push(character.id);
        roster = roster.filter((c) => c.id !== character.id);
        await route.fulfill({ status: 204, body: '' });
        return;
      }
      await route.continue();
    });
  }

  return { deleteCalls: () => [...deletedIds] };
}

function allCharactersPill(page: Page, total: number): Locator {
  return page.getByRole('button', { name: new RegExp(`^All characters\\s*${total}$`) });
}

function characterCounter(page: Page, visible: number): Locator {
  return page.getByText(new RegExp(`YOUR CHARACTERS\\s*/\\s*${visible}(?!\\d)`));
}

function characterCard(page: Page, name: string): Locator {
  const heading = page.getByRole('heading', { name, exact: true });
  return page.getByRole('article').filter({ has: heading });
}

function expectWithin(actual: number, expected: number, label: string) {
  expect(
    Math.abs(actual - expected),
    `${label}: expected ${expected}±${SIZE_TOLERANCE_PX}px, got ${actual}px`,
  ).toBeLessThanOrEqual(SIZE_TOLERANCE_PX);
}

/** Header, toolbar and bottom callout shared by 00b and 00c (Figma V8). */
async function assertRosterChrome(page: Page, counts: { total: number; visible: number }) {
  await expect(page.getByText(EYEBROW, { exact: true })).toBeVisible();
  await expect(
    page.getByRole('heading', { level: 1, name: PAGE_TITLE, exact: true }),
  ).toBeVisible();
  await expect(page.getByText(SUBTITLE, { exact: true })).toBeVisible();

  const createLink = page.getByRole('link', { name: /\+\s*Create character/ });
  await expect(createLink).toBeVisible();
  await expect(createLink).toHaveAttribute('href', BUILDER_HREF);

  const pill = allCharactersPill(page, counts.total);
  await expect(pill).toBeVisible();
  await expect(pill).toHaveAttribute('aria-pressed', 'true');

  const search = page.getByRole('searchbox', { name: SEARCH_PLACEHOLDER, exact: true });
  await expect(search).toBeVisible();
  await expect(search).toHaveAttribute('placeholder', SEARCH_PLACEHOLDER);

  await expect(characterCounter(page, counts.visible)).toBeVisible();

  await expect(page.getByText(CALLOUT_TITLE, { exact: true })).toBeVisible();
  await expect(page.getByText(CALLOUT_BODY, { exact: true })).toBeVisible();
}

/** Figma V8 00b — empty hoard state. */
async function assertEmptyHoardState(page: Page) {
  await expect(page.getByRole('heading', { name: EMPTY_HEADING, exact: true })).toBeVisible();
  await expect(page.getByText(EMPTY_COPY, { exact: true })).toBeVisible();

  const startLink = page.getByRole('link', { name: /Start a new character/ });
  await expect(startLink).toBeVisible();
  await expect(startLink).toHaveAttribute('href', BUILDER_HREF);

  const emptyCard = page.getByRole('region', { name: EMPTY_CARD_NAME, exact: true });
  await expect(emptyCard).toBeVisible();
  expect(await emptyCard.evaluate((el) => el.tagName.toLowerCase())).toBe('section');

  const box = await emptyCard.boundingBox();
  expect(box, 'empty hoard card must have a bounding box').not.toBeNull();
  expectWithin(box!.width, 1152, 'empty hoard card width');
  expectWithin(box!.height, 416, 'empty hoard card height');

  await expect(page.getByRole('article')).toHaveCount(0);

  await assertRosterChrome(page, { total: 0, visible: 0 });
}

test.use({ viewport: { width: 1280, height: 840 } });

test.beforeEach(async ({ page }) => {
  await seedAcceptedCookieConsent(page);
});

test.describe('MH-203 — My Characters Roster (Figma V8 00b Empty State & 00c Saved Cards)', () => {
  test('00b — renders the Hoard Dark Gold empty state with exact Figma copy and zero dice rollers', async ({
    page,
  }) => {
    await mockRosterApi(page, []);

    await page.goto('/characters');

    // Hoard Dark Gold canvas (#12151A -> rgb(18, 21, 26))
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(18, 21, 26)');

    await assertEmptyHoardState(page);

    await assertNoDigitalDiceControls(page);
  });

  test('00c — renders the Rowan Halstead saved card, the new-character card and exact Figma copy', async ({
    page,
  }) => {
    await mockRosterApi(page, [ROWAN_SUMMARY]);

    await page.goto('/characters');

    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(18, 21, 26)');

    const card = characterCard(page, 'Rowan Halstead');
    await expect(card).toHaveCount(1);
    await expect(card).toBeVisible();

    await expect(card.getByRole('heading', { name: 'Rowan Halstead', exact: true })).toBeVisible();
    await expect(card.getByText('Human · Paladin · Soldier', { exact: true })).toBeVisible();
    await expect(card.getByText('LEVEL', { exact: true })).toBeVisible();
    await expect(card.getByText('1', { exact: true })).toBeVisible();
    await expect(card.getByText('Ready for adventure', { exact: true })).toBeVisible();

    const portrait = card.getByRole('img', { name: 'Rowan Halstead', exact: true });
    await expect(portrait).toBeVisible();
    await expect(portrait).toHaveAttribute('src', /\/assets\/species-human\.png/);
    const naturalWidth = () => portrait.evaluate((el) => (el as HTMLImageElement).naturalWidth);
    await expect.poll(naturalWidth).toBeGreaterThan(0);

    const viewLink = card.getByRole('link', { name: /View/ });
    await expect(viewLink).toBeVisible();
    await expect(viewLink).toHaveAttribute('href', `/characters/${ROWAN_SUMMARY.id}`);

    const editLink = card.getByRole('link', { name: /Edit/ });
    await expect(editLink).toBeVisible();
    await expect(editLink).toHaveAttribute('href', `/builder/species?edit=${ROWAN_SUMMARY.id}`);

    await expect(
      card.getByRole('button', { name: 'Delete Rowan Halstead', exact: true }),
    ).toBeVisible();

    const cardBox = await card.boundingBox();
    expect(cardBox, 'Rowan card must have a bounding box').not.toBeNull();
    expectWithin(cardBox!.width, 368, 'saved character card width');
    expectWithin(cardBox!.height, 416, 'saved character card height');

    // "Who will you be next?" link card sits next to Rowan's card
    const linksWithEmptyHeading = page.getByRole('link').filter({ hasText: EMPTY_HEADING });
    const newCharacterCard = linksWithEmptyHeading.filter({ hasText: 'Start a new character' });
    await expect(newCharacterCard).toHaveCount(1);
    await expect(newCharacterCard).toBeVisible();
    await expect(newCharacterCard).toHaveAttribute('href', BUILDER_HREF);

    const newCardBox = await newCharacterCard.boundingBox();
    expect(newCardBox, 'new-character card must have a bounding box').not.toBeNull();
    expect(newCardBox!.x).toBeGreaterThanOrEqual(cardBox!.x + cardBox!.width - SIZE_TOLERANCE_PX);
    expectWithin(newCardBox!.y, cardBox!.y, 'new-character card top aligned with Rowan card');

    // Not the empty hoard state
    await expect(page.getByRole('region', { name: EMPTY_CARD_NAME, exact: true })).toHaveCount(0);

    await assertRosterChrome(page, { total: 1, visible: 1 });

    await assertNoDigitalDiceControls(page);
  });

  test('00c → 00b — Delete opens a confirmation dialog; Cancel keeps Rowan, Delete Character removes him', async ({
    page,
  }) => {
    const api = await mockRosterApi(page, [ROWAN_SUMMARY]);

    await page.goto('/characters');

    const card = characterCard(page, 'Rowan Halstead');
    await expect(card).toBeVisible();

    const deleteButton = page.getByRole('button', { name: 'Delete Rowan Halstead', exact: true });
    await expect(deleteButton).toBeVisible();

    // Open → Cancel keeps Rowan
    await deleteButton.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await assertNoDigitalDiceControls(page);

    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(card).toBeVisible();
    expect(api.deleteCalls()).toEqual([]);
    await assertRosterChrome(page, { total: 1, visible: 1 });

    // Re-open → Delete Character removes Rowan and shows the 00b empty state
    await deleteButton.click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Delete Character', exact: true }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText(EMPTY_COPY, { exact: true })).toBeVisible();
    await expect(characterCard(page, 'Rowan Halstead')).toHaveCount(0);
    expect(api.deleteCalls()).toEqual([ROWAN_SUMMARY.id]);

    await assertEmptyHoardState(page);

    await assertNoDigitalDiceControls(page);
  });

  test('Search — filters cards by class, shows a no-match state with Clear search, and restores all cards', async ({
    page,
  }) => {
    await mockRosterApi(page, [ROWAN_SUMMARY, SYLVARA_SUMMARY]);

    await page.goto('/characters');

    const rowanCard = characterCard(page, 'Rowan Halstead');
    const sylvaraCard = characterCard(page, 'Sylvara Moonwhisper');
    await expect(rowanCard).toBeVisible();
    await expect(sylvaraCard).toBeVisible();
    await expect(sylvaraCard.getByText('Elf · Wizard · Sage', { exact: true })).toBeVisible();
    await expect(sylvaraCard.getByText('5', { exact: true })).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(2);
    await assertRosterChrome(page, { total: 2, visible: 2 });

    const search = page.getByRole('searchbox', { name: SEARCH_PLACEHOLDER, exact: true });

    // Matching by class: only Sylvara (Wizard) remains; pill still counts every character
    await search.fill('wizard');
    await expect(sylvaraCard).toBeVisible();
    await expect(rowanCard).toHaveCount(0);
    await expect(page.getByRole('article')).toHaveCount(1);
    await expect(characterCounter(page, 1)).toBeVisible();
    await expect(allCharactersPill(page, 2)).toBeVisible();
    await expect(allCharactersPill(page, 2)).toHaveAttribute('aria-pressed', 'true');
    await assertNoDigitalDiceControls(page);

    // No matches: dedicated no-results message + Clear search (not the empty-hoard rogue copy)
    await search.fill('zzz');
    await expect(page.getByText(NO_MATCH_COPY)).toBeVisible();
    const clearSearch = page.getByRole('button', { name: 'Clear search', exact: true });
    await expect(clearSearch).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(0);
    await expect(characterCounter(page, 0)).toBeVisible();
    await expect(allCharactersPill(page, 2)).toBeVisible();
    await expect(page.getByText(EMPTY_COPY, { exact: true })).toHaveCount(0);
    await assertNoDigitalDiceControls(page);

    // Clear search restores both cards and empties the input
    await clearSearch.click();
    await expect(search).toHaveValue('');
    await expect(rowanCard).toBeVisible();
    await expect(sylvaraCard).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(2);
    await expect(page.getByText(NO_MATCH_COPY)).toHaveCount(0);
    await assertRosterChrome(page, { total: 2, visible: 2 });

    await assertNoDigitalDiceControls(page);
  });
});
