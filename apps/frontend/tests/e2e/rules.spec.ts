import { expect, test, type Page } from '@playwright/test';
import { seedAcceptedCookieConsent } from './helpers/cookieConsent.js';

const FORBIDDEN_DICE_CONTROL_PATTERN = /roll\s*d\d+|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;

const MOCK_SPECIES = [
  {
    id: 'human',
    name: 'Human',
    source: 'srd-2024',
    speedFt: 30,
    size: 'Medium',
    lore: 'Adaptable folk found across the multiverse.',
    artworkKey: 'species-human',
    languages: ['Common'],
    features: [
      {
        id: 'human-resourceful',
        name: 'Resourceful',
        summary: 'Gain Heroic Inspiration after a Long Rest.',
        description: 'You gain Heroic Inspiration whenever you finish a Long Rest.',
      },
    ],
    choices: [],
  },
];

const MOCK_CLASSES = [
  {
    id: 'paladin',
    name: 'Paladin',
    source: 'srd-2024',
    hitDie: 10,
    keyStats: ['STR', 'CON', 'CHA'],
    savingThrowProficiencies: ['WIS', 'CHA'],
    weaponProficiencies: ['Simple Weapons', 'Martial Weapons'],
    armorTraining: ['Heavy Armor', 'Shields'],
    spellcastingAbility: 'CHA',
    spellSlotRecovery: 'long_rest',
    spellcastingProgression: 'half',
    unarmoredDefenseAbility: null,
    lore: 'Oathbound champions wielding radiant magic.',
    artworkKey: 'class-paladin',
    features: [
      {
        id: 'paladin-lay-on-hands',
        name: 'Lay on Hands',
        summary: 'Restore HP from a healing pool.',
        description: 'Restore Hit Points equal to 5 x Paladin level.',
        levelRequired: 1,
      },
    ],
    subclasses: [],
    choices: [],
  },
];

const MOCK_BACKGROUNDS = [
  {
    id: 'soldier',
    name: 'Soldier',
    source: 'srd-2024',
    originFeatName: 'Savage Attacker',
    originLore: 'Trained in battle.',
    features: [
      {
        id: 'feat-savage-attacker',
        name: 'Savage Attacker',
        summary: 'Reroll weapon damage dice once per turn.',
        description: 'Once per turn when you hit with a weapon, roll damage twice.',
      },
    ],
    abilityBonusOptions: ['STR', 'DEX', 'CON'],
    skillProficiencies: ['athletics', 'intimidation'],
    choices: [],
  },
];

const MOCK_SPELLS = [
  {
    id: 'shield-of-faith',
    name: 'Shield of Faith',
    level: 1,
    school: 'Abjuration',
    castingTime: '1 Bonus Action',
    range: '60 feet',
    duration: 'Concentration, up to 10 minutes',
    components: 'V, S, M',
    classIds: ['paladin', 'cleric'],
    description: 'A shimmering field surrounds a creature within range, granting +2 AC.',
    source: 'srd-2024',
  },
];

const MOCK_ITEMS = [
  {
    id: 'longsword',
    name: 'Longsword',
    category: 'weapon',
    source: 'srd-2024',
    weightLb: 3,
    damageDice: '1d8',
    damageType: 'Slashing',
    mastery: 'Sap',
    weaponCategory: 'martial',
    weaponProperties: ['Versatile'],
  },
  {
    id: 'javelin',
    name: 'Javelin',
    category: 'weapon',
    source: 'srd-2024',
    weightLb: 2,
    damageDice: '1d6',
    damageType: 'Piercing',
    mastery: 'Slow',
    weaponCategory: 'simple',
    weaponProperties: ['Thrown'],
    rangeDisplay: '30/120 ft',
  },
];

const MOCK_GLOSSARY = [
  {
    id: 'cond-grappled',
    name: 'Grappled',
    category: 'condition',
    subtitle: 'Condition · SRD 5.2',
    stats: [
      { label: 'Speed', value: '0 ft' },
      { label: 'Attacks', value: 'Disadv. vs others' },
      { label: 'Escape', value: 'Action (STR / DEX)' },
    ],
    summary: 'Your Speed becomes 0, and you have Disadvantage against anyone except the grappler.',
    description: 'While Grappled, your Speed becomes 0 and cannot increase.',
    collapsibles: [
      {
        title: 'Escaping a Grapple',
        summary: 'Use an Action for Athletics or Acrobatics vs Escape DC',
        content: 'Take an Action to make a Strength (Athletics) or Dexterity (Acrobatics) check.',
      },
    ],
    relatedTerms: ['rule-concentration'],
    source: 'srd-2024',
  },
  {
    id: 'rule-concentration',
    name: 'Concentration',
    category: 'rule',
    subtitle: 'Spellcasting Rule · SRD 5.2',
    stats: [{ label: 'Active Limit', value: '1 Spell' }],
    summary: 'Taking damage triggers a Constitution saving throw.',
    description: 'Whenever you take damage while concentrating on a spell, make a CON save.',
    source: 'srd-2024',
  },
];

async function mockRulesCatalog(page: Page) {
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'Unauthorized' }),
    }),
  );
  await page.route('**/api/rules/species', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_SPECIES),
    }),
  );
  await page.route('**/api/rules/classes', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_CLASSES),
    }),
  );
  await page.route('**/api/rules/backgrounds', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_BACKGROUNDS),
    }),
  );
  await page.route('**/api/rules/spells*', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_SPELLS),
    }),
  );
  await page.route('**/api/rules/items*', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_ITEMS),
    }),
  );
  await page.route('**/api/rules/glossary*', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_GLOSSARY),
    }),
  );
  await page.route('**/api/rules/feats*', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    }),
  );
  await page.route('**/api/rules/monsters*', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    }),
  );
}

test.beforeEach(async ({ page }) => {
  await seedAcceptedCookieConsent(page);
});

test.describe('Archive Hub (/rules)', () => {
  test.beforeEach(async ({ page }) => {
    await mockRulesCatalog(page);
  });

  test('renders public Archive Hub directly from GlobalNav with 2 top-level cards and zero digital dice rollers', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Archive', exact: true }).click();
    await expect(page).toHaveURL(/\/rules$/);

    await expect(page.getByRole('heading', { name: 'Archive', exact: true })).toBeVisible();
    await expect(page.getByRole('searchbox', { name: /Search SRD 5.2 archive/i })).toBeVisible();

    const cards = page.locator('.mh-rules-archive-card');
    await expect(cards).toHaveCount(2);
    await expect(page.getByTestId('archive-card-arch-rules')).toBeVisible();
    await expect(page.getByTestId('archive-card-arch-official')).toBeVisible();

    // No sub-navigation bar
    await expect(page.locator('.mh-rules-subnav')).toHaveCount(0);

    // Zero digital dice rollers
    const buttons = await page.locator('button').allTextContents();
    for (const label of buttons) {
      expect(label).not.toMatch(FORBIDDEN_DICE_CONTROL_PATTERN);
    }

    // SRD 5.2 CC-BY-4.0 attribution footer is present
    await expect(page.locator('footer')).toContainText('System Reference Document 5.2');
  });

  test('opens Archive Reader from category cards, filters entries, shows weapon table without damage rolls, and returns to Hub', async ({
    page,
  }) => {
    await page.goto('/rules');

    await page.getByTestId('archive-card-arch-rules').click();
    await page.getByTestId('codex-entry-cond-grappled').click();
    await expect(page.getByRole('heading', { name: 'Grappled' })).toBeVisible();

    // Top-level section tabs switch between Rules and Official Content
    await expect(page.getByRole('tab', { name: 'Rules', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Official Content', exact: true })).toBeVisible();

    // Expand seamless collapsible
    await page.getByRole('button', { name: /Escaping a Grapple/i }).click();
    await expect(page.getByText(/Strength \(Athletics\)/i)).toBeVisible();

    // Return to Archive Hub and open Official Content (Weapons & Armour)
    await page.getByRole('button', { name: /Back to Archive/i }).click();
    await expect(page.getByRole('heading', { name: 'Archive', exact: true })).toBeVisible();

    await page.getByTestId('archive-card-arch-official').click();
    await expect(page.getByRole('tab', { name: 'Weapons & Armour', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Spells', exact: true })).toBeVisible();
    await expect(
      page.getByRole('tab', { name: 'Classes & Subclasses', exact: true }),
    ).toBeVisible();

    await page.getByTestId('codex-entry-prof-martial-weapons').click();
    await expect(page.getByRole('heading', { name: 'Martial Weapons' })).toBeVisible();
    const tableText = await page.locator('.mh-rules-weapons-table').textContent();
    expect(tableText).toContain('Longsword');
    expect(tableText).toContain('Slashing');
    expect(tableText).toContain('Versatile');
    expect(tableText).not.toMatch(/1d8|1d6|2d6/);
  });

  test('supports searching directly from the Archive Hub hero search input', async ({ page }) => {
    await page.goto('/rules');

    const heroSearch = page.getByRole('searchbox', { name: /Search SRD 5.2 archive/i });
    await heroSearch.fill('Shield of Faith');
    await heroSearch.press('Enter');

    await expect(page.getByRole('heading', { name: 'Shield of Faith' })).toBeVisible();
    await expect(page.getByTestId('codex-entry-spell-shield-of-faith')).toBeVisible();
  });
});
