import { test, expect, type Page } from '@playwright/test';
import { seedAcceptedCookieConsent } from './helpers/cookieConsent.js';

const FORBIDDEN_DICE_CONTROL_PATTERN = /roll\s*d\d+|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;

const MOCK_SRD_CLASSES = [
  {
    id: 'paladin',
    name: 'Paladin',
    source: 'srd-2024',
    hitDie: 10,
    keyStats: ['STR', 'CON', 'CHA'],
    savingThrowProficiencies: ['WIS', 'CHA'],
    spellcastingAbility: 'CHA',
    spellSlotRecovery: 'long_rest',
    unarmoredDefenseAbility: null,
    lore: 'Paladins are united by their oaths to stand against the forces of annihilation and corruption.',
    artworkKey: 'class-paladin',
    features: [
      {
        id: 'paladin-lay-on-hands',
        name: 'Lay on Hands',
        summary: 'Restore Hit Points from a sacred healing pool.',
        description:
          'Your blessed touch can heal wounds. You have a pool of healing power that replenishes when you finish a Long Rest.',
        levelRequired: 1,
        recharge: 'long_rest',
        maxUses: 1,
      },
      {
        id: 'paladin-channel-divinity',
        name: 'Channel Divinity',
        summary: 'Channel divine energy directly from the Outer Planes.',
        description:
          'You gain the ability to channel divine energy directly from the Outer Planes to fuel magical effects.',
        levelRequired: 3,
        recharge: 'short_rest',
        maxUses: 2,
      },
    ],
    subclasses: [
      {
        id: 'oath-of-devotion',
        name: 'Oath of Devotion',
        unlockLevel: 3,
        summary: 'Uphold the loftiest ideals of justice and order.',
        features: [],
      },
    ],
    choices: [
      {
        id: 'paladin-skill',
        label: 'Class Skill Proficiency',
        count: 1,
        options: [
          {
            id: 'athletics',
            label: 'Athletics',
            tooltip: 'Climb, jump, swim, and grapple effectively.',
          },
          {
            id: 'persuasion',
            label: 'Persuasion',
            tooltip: 'Win over allies and negotiate with poise.',
          },
        ],
      },
    ],
  },
  {
    id: 'fighter',
    name: 'Fighter',
    source: 'srd-2024',
    hitDie: 10,
    keyStats: ['STR', 'CON'],
    savingThrowProficiencies: ['STR', 'CON'],
    spellcastingAbility: null,
    spellSlotRecovery: 'none',
    unarmoredDefenseAbility: null,
    lore: 'Fighters rule many battlefields with unmatched mastery of weapons and armor.',
    artworkKey: 'class-fighter',
    features: [
      {
        id: 'fighter-second-wind',
        name: 'Second Wind',
        summary: 'Draw upon a limited well of stamina to regain Hit Points.',
        description: 'You have a limited well of physical and mental stamina that you can draw on.',
        levelRequired: 1,
        recharge: 'short_rest',
        maxUses: 2,
      },
    ],
    subclasses: [
      {
        id: 'champion',
        name: 'Champion',
        unlockLevel: 3,
        summary: 'Pursue raw physical perfection in combat.',
        features: [],
      },
    ],
    choices: [],
  },
  {
    id: 'wizard',
    name: 'Wizard',
    source: 'srd-2024',
    hitDie: 6,
    keyStats: ['INT', 'CON'],
    savingThrowProficiencies: ['INT', 'WIS'],
    spellcastingAbility: 'INT',
    spellSlotRecovery: 'long_rest',
    unarmoredDefenseAbility: null,
    lore: 'Wizards are defined by their exhaustive study of magic’s inner workings.',
    artworkKey: 'class-wizard',
    features: [
      {
        id: 'wizard-arcane-recovery',
        name: 'Arcane Recovery',
        summary: 'Recover expended spell slots during a Short Rest.',
        description: 'You can regain some of your magical energy by studying your spellbook.',
        levelRequired: 1,
        recharge: 'long_rest',
        maxUses: 1,
      },
    ],
    subclasses: [
      {
        id: 'evoker',
        name: 'Evoker',
        unlockLevel: 3,
        summary: 'Shape elemental energy into potent spells.',
        features: [],
      },
    ],
    choices: [],
  },
  {
    id: 'rogue',
    name: 'Rogue',
    source: 'srd-2024',
    hitDie: 8,
    keyStats: ['DEX', 'INT'],
    savingThrowProficiencies: ['DEX', 'INT'],
    spellcastingAbility: null,
    spellSlotRecovery: 'none',
    unarmoredDefenseAbility: null,
    lore: 'Rogues rely on cunning, stealth, and their foes’ vulnerabilities to get the upper hand.',
    artworkKey: 'class-rogue',
    features: [
      {
        id: 'rogue-sneak-attack',
        name: 'Sneak Attack',
        summary: 'Strike subtly and exploit a foe’s distraction for extra damage.',
        description: 'You know how to strike subtly and exploit a foe’s distraction.',
        levelRequired: 1,
      },
    ],
    subclasses: [
      {
        id: 'thief',
        name: 'Thief',
        unlockLevel: 3,
        summary: 'Hone agility and stealth for daring heists.',
        features: [],
      },
    ],
    choices: [],
  },
  {
    id: 'cleric',
    name: 'Cleric',
    source: 'srd-2024',
    hitDie: 8,
    keyStats: ['WIS', 'CON'],
    savingThrowProficiencies: ['WIS', 'CHA'],
    spellcastingAbility: 'WIS',
    spellSlotRecovery: 'long_rest',
    unarmoredDefenseAbility: null,
    lore: 'Clerics draw power from the realms of the gods and harness it to work miracles.',
    artworkKey: 'class-cleric',
    features: [
      {
        id: 'cleric-divine-order',
        name: 'Divine Order',
        summary: 'Dedicate yourself to either Protector or Thaumaturge.',
        description: 'You have dedicated yourself to one of the sacred roles of your calling.',
        levelRequired: 1,
      },
    ],
    subclasses: [
      {
        id: 'life-domain',
        name: 'Life Domain',
        unlockLevel: 3,
        summary: 'Focus on vibrant positive energy that sustains all life.',
        features: [],
      },
    ],
    choices: [],
  },
  {
    id: 'ranger',
    name: 'Ranger',
    source: 'srd-2024',
    hitDie: 10,
    keyStats: ['DEX', 'WIS'],
    savingThrowProficiencies: ['STR', 'DEX'],
    spellcastingAbility: 'WIS',
    spellSlotRecovery: 'long_rest',
    unarmoredDefenseAbility: null,
    lore: 'Far from bustling cities, rangers keep their unending watch amid the wilderness.',
    artworkKey: 'class-ranger',
    features: [
      {
        id: 'ranger-favored-enemy',
        name: 'Favored Enemy',
        summary: 'Always have Hunter’s Mark prepared with free castings.',
        description: 'You always have the Hunter’s Mark spell prepared.',
        levelRequired: 1,
      },
    ],
    subclasses: [
      {
        id: 'hunter',
        name: 'Hunter',
        unlockLevel: 3,
        summary: 'Protect civilization from the perils of the wild.',
        features: [],
      },
    ],
    choices: [],
  },
];

const MOCK_SRD_SPELLS = [
  {
    id: 'bless',
    name: 'Bless',
    level: 1,
    school: 'Enchantment',
    castingTime: 'Action',
    range: '30 feet',
    duration: 'Concentration, up to 1 minute',
    components: 'V, S, M',
    classIds: ['paladin', 'cleric'],
    description: 'You bless up to three creatures of your choice within range.',
    source: 'srd-2024',
  },
  {
    id: 'fire-bolt',
    name: 'Fire Bolt',
    level: 0,
    school: 'Evocation',
    castingTime: 'Action',
    range: '120 feet',
    duration: 'Instantaneous',
    components: 'V, S',
    classIds: ['wizard', 'sorcerer'],
    description: 'You hurl a mote of fire at a creature or an object within range.',
    source: 'srd-2024',
  },
];

async function assertNoDigitalDiceControls(page: Page) {
  const interactiveTexts = await page
    .locator('button, a, [role="button"], input[type="button"], input[type="submit"]')
    .allTextContents();

  const offendingControls = interactiveTexts.filter((text) =>
    FORBIDDEN_DICE_CONTROL_PATTERN.test(text),
  );
  expect(offendingControls).toEqual([]);
}

async function assertNoLevelSelector(page: Page) {
  await expect(page.getByRole('combobox', { name: /level/i })).toHaveCount(0);
  await expect(page.locator('button, select').filter({ hasText: /Level\s*1/i })).toHaveCount(0);
}

test.use({ viewport: { width: 1280, height: 840 } });

test.beforeEach(async ({ page }) => {
  await seedAcceptedCookieConsent(page);
});

test.describe('MH-102 — Step II: Class Grid, Class Detail & Level Preview (1280×840)', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/rules/classes', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_SRD_CLASSES),
      });
    });

    await page.route('**/api/rules/spells*', async (route) => {
      const url = new URL(route.request().url());
      const classId = url.searchParams.get('classId');
      const levelParam = url.searchParams.get('level');

      const filtered = MOCK_SRD_SPELLS.filter((spell) => {
        if (classId && !spell.classIds.includes(classId)) return false;
        if (levelParam !== null && spell.level !== Number(levelParam)) return false;
        return true;
      });

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(filtered),
      });
    });
  });

  test('renders featured classes on Class Grid without Level selector, opens Paladin detail with Level selector, updates features on level 3, expands feature, and enables Continue to Background', async ({
    page,
  }) => {
    await page.goto('/builder/class');
    await expect(page).toHaveURL(/\/builder\/class$/);

    // Featured SRD 5.2 class cards are visible and clickable
    for (const className of ['Paladin', 'Fighter', 'Wizard', 'Rogue', 'Cleric', 'Ranger']) {
      const card = page
        .getByRole('link', { name: new RegExp(className, 'i') })
        .or(page.getByRole('button', { name: new RegExp(className, 'i') }))
        .first();
      await expect(card).toBeVisible();
    }

    // V8 UX rule: NO Level 1 selector on Class Grid and zero digital dice controls
    await assertNoLevelSelector(page);
    await assertNoDigitalDiceControls(page);

    // Click Paladin -> navigates to Class Detail (/builder/class/paladin)
    const paladinCard = page
      .getByRole('link', { name: /Paladin/i })
      .or(page.getByRole('button', { name: /Paladin/i }))
      .first();
    await paladinCard.click();

    await expect(page).toHaveURL(/\/builder\/class\/paladin$/);
    await expect(page.getByRole('heading', { name: /Paladin/i }).first()).toBeVisible();

    // V8 UX rule: Level selector IS visible on Class Detail next to the class header
    const levelSelect = page.getByRole('combobox', { name: /level/i });
    await expect(levelSelect).toBeVisible();
    await expect(levelSelect).toHaveValue('1');

    // Level 3 feature should not be shown at Level 1, then appear when switching to Level 3
    await expect(
      page.locator('button[aria-expanded]').filter({ hasText: /Channel Divinity/i }),
    ).toHaveCount(0);

    await levelSelect.selectOption('3');
    await expect(levelSelect).toHaveValue('3');
    await expect(
      page
        .locator('button[aria-expanded]')
        .filter({ hasText: /Channel Divinity/i })
        .first(),
    ).toBeVisible();

    // Expand a seamless collapsible class feature (aria-expanded="true")
    const featureToggle = page
      .locator('button[aria-expanded]')
      .filter({ hasText: /Lay on Hands/i })
      .first();
    await expect(featureToggle).toBeVisible();
    await expect(featureToggle).toHaveAttribute('aria-expanded', 'false');

    await featureToggle.click();
    await expect(featureToggle).toHaveAttribute('aria-expanded', 'true');
    await expect(
      page.getByText(
        /You have a pool of healing power that replenishes when you finish a Long Rest/i,
      ),
    ).toBeVisible();

    // Select required class choice -> Continue to Background becomes enabled
    const continueBtn = page
      .getByRole('button', { name: /Continue to Background/i })
      .or(page.getByRole('link', { name: /Continue to Background/i }))
      .first();
    await expect(continueBtn).toBeVisible();
    await expect(continueBtn).toBeDisabled();

    const choiceSelect = page.getByRole('combobox', { name: /Class Skill Proficiency/i });
    await expect(choiceSelect).toBeVisible();
    await choiceSelect.click();
    const athleticsOpt = page.getByRole('option', { name: /Athletics/i });
    await athleticsOpt.hover();
    await expect(page.getByRole('tooltip')).toBeVisible();
    await athleticsOpt.click();

    await expect(continueBtn).toBeEnabled();

    // Physical Dice First rule: zero digital dice roller controls anywhere in the DOM
    await assertNoDigitalDiceControls(page);
  });
});
