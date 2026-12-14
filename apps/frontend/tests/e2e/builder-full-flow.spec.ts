import { test, expect, type Page } from '@playwright/test';
import { seedAcceptedCookieConsent } from './helpers/cookieConsent.js';

const FORBIDDEN_DICE_CONTROL_PATTERN =
  /\broll\b|roll\s*4d6|roll\s*d\d+|\bd20\b|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;

const MOCK_SRD_SPECIES = [
  {
    id: 'human',
    name: 'Human',
    source: 'srd-2024',
    speedFt: 30,
    size: 'Medium or Small',
    lore: 'Found throughout the multiverse, humans are as varied as they are numerous.',
    artworkKey: 'species-human',
    features: [
      {
        id: 'human-resourceful',
        name: 'Resourceful',
        summary: 'Gain Heroic Inspiration after finishing a Long Rest.',
        description: 'You gain Heroic Inspiration whenever you finish a Long Rest.',
      },
      {
        id: 'human-skillful',
        name: 'Skillful',
        summary: 'Gain proficiency in one skill of your choice.',
        description: 'You gain proficiency in one skill of your choice.',
      },
    ],
    choices: [
      {
        id: 'human-skill',
        label: 'Skillful Proficiency',
        count: 1,
        options: [
          {
            id: 'perception',
            label: 'Perception',
            tooltip: 'Notice hidden creatures, traps, and subtle clues in your surroundings.',
          },
          {
            id: 'persuasion',
            label: 'Persuasion',
            tooltip: 'Influence others with tact, social grace, or good nature.',
          },
        ],
      },
    ],
  },
];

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
];

const MOCK_SRD_BACKGROUNDS = [
  {
    id: 'soldier',
    name: 'Soldier',
    source: 'srd-2024',
    originFeatName: 'Savage Attacker',
    originLore:
      'You began training for war as soon as you reached adulthood and carry little memory of life before taking up arms.',
    features: [
      {
        id: 'soldier-savage-attacker',
        name: 'Savage Attacker',
        summary: 'Roll weapon damage dice twice once per turn and use either total.',
        description:
          'You have trained to deal particularly damaging strikes. Once per turn when you hit a target with a weapon, you can roll the weapon’s damage dice twice and use either roll against the target.',
      },
    ],
    abilityBonusOptions: ['STR', 'DEX', 'CON'],
    skillProficiencies: ['Athletics', 'Intimidation'],
    choices: [
      {
        id: 'soldier-ability-bonus',
        label: 'Ability Score Increase',
        count: 1,
        options: [
          {
            id: 'str-2-con-1',
            label: '+2 STR, +1 CON',
            tooltip: 'Boosts melee attack power and Hit Points.',
          },
          {
            id: 'str-1-dex-1-con-1',
            label: '+1 STR, +1 DEX, +1 CON',
            tooltip: 'Balanced physical resilience across all three soldier stats.',
          },
        ],
      },
      {
        id: 'soldier-equipment',
        label: 'Starting Equipment Package',
        count: 1,
        options: [
          {
            id: 'soldier-kit',
            label: 'Spear, Shortbow, Gaming Set & 14 GP',
            tooltip: 'Standard garrison gear for frontline duty.',
          },
          {
            id: 'soldier-gold',
            label: '50 GP',
            tooltip: 'Buy your own starting gear at the market.',
          },
        ],
      },
    ],
  },
];

const MOCK_SRD_ITEMS = [
  {
    id: 'chain-mail',
    name: 'Chain Mail',
    category: 'armor',
    weightLb: 55,
    costGp: 75,
    summary: 'Heavy Armor · AC 16 (STR 13 required, Stealth Disadvantage)',
    source: 'srd-2024',
    armorType: 'heavy',
    baseAc: 16,
  },
  {
    id: 'shield',
    name: 'Shield',
    category: 'shield',
    weightLb: 6,
    costGp: 10,
    summary: '+2 AC while wielded in one hand',
    source: 'srd-2024',
    armorType: 'shield',
    baseAc: 2,
  },
  {
    id: 'longsword',
    name: 'Longsword',
    category: 'weapon',
    weightLb: 3,
    costGp: 15,
    summary: '1d8 Slashing · Versatile (1d10) · Sap Mastery',
    source: 'srd-2024',
    damage: '1d8 slashing',
  },
  {
    id: 'javelin',
    name: 'Javelin',
    category: 'weapon',
    weightLb: 2,
    costGp: 0.5,
    summary: '1d6 Piercing · Thrown (30/120) · Slow Mastery',
    source: 'srd-2024',
    damage: '1d6 piercing',
  },
  {
    id: 'priests-pack',
    name: "Priest's Pack",
    category: 'pack',
    weightLb: 29,
    costGp: 33,
    summary: 'Backpack, Blanket, Holy Water, Lamp, Rations (7 days), Robe, Tinderbox',
    source: 'srd-2024',
  },
  {
    id: 'holy-symbol',
    name: 'Holy Symbol',
    category: 'gear',
    weightLb: 1,
    costGp: 5,
    summary: 'Spellcasting Focus for Clerics and Paladins',
    source: 'srd-2024',
  },
  {
    id: 'rope-hempen',
    name: 'Rope (50 ft)',
    category: 'gear',
    weightLb: 5,
    costGp: 1,
    summary: '50 feet of sturdy adventuring rope',
    source: 'srd-2024',
  },
  {
    id: 'torch',
    name: 'Torch',
    category: 'gear',
    weightLb: 1,
    costGp: 0.01,
    summary: 'Burns for 1 hour, shedding Bright Light in a 20-foot radius',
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

test.use({ viewport: { width: 1280, height: 840 } });

test.beforeEach(async ({ page }) => {
  await seedAcceptedCookieConsent(page);
});

test.describe('MH-105 — Full 6-Step Character Builder Flow (1280×840)', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/rules/species', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_SRD_SPECIES),
      });
    });

    await page.route('**/api/rules/classes', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_SRD_CLASSES),
      });
    });

    await page.route('**/api/rules/spells*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    await page.route('**/api/rules/backgrounds', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_SRD_BACKGROUNDS),
      });
    });

    await page.route('**/api/rules/items*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_SRD_ITEMS),
      });
    });
  });

  test('walks all 6 builder steps logged out from Species through Equipment and Final Summary Review with zero digital dice controls', async ({
    page,
  }) => {
    // -----------------------------------------------------------------------
    // Step I — Species (/builder/species -> /builder/species/human)
    // -----------------------------------------------------------------------
    await page.goto('/builder/species');
    await expect(page).toHaveURL(/\/builder\/species$/);

    await page
      .getByRole('link', { name: /Human/i })
      .or(page.getByRole('button', { name: /Human/i }))
      .first()
      .click();
    await expect(page).toHaveURL(/\/builder\/species\/human$/);

    await page.getByRole('combobox').first().click();
    await page.getByRole('option', { name: /Perception/i }).click();
    await page
      .getByRole('button', { name: /Continue to Class/i })
      .or(page.getByRole('link', { name: /Continue to Class/i }))
      .first()
      .click();

    // -----------------------------------------------------------------------
    // Step II — Class (/builder/class -> /builder/class/paladin)
    // -----------------------------------------------------------------------
    await expect(page).toHaveURL(/\/builder\/class$/);
    await page
      .getByRole('link', { name: /Paladin/i })
      .or(page.getByRole('button', { name: /Paladin/i }))
      .first()
      .click();
    await expect(page).toHaveURL(/\/builder\/class\/paladin$/);

    await page.getByRole('combobox', { name: /Class Skill Proficiency/i }).click();
    await page.getByRole('option', { name: /Athletics/i }).click();
    await page
      .getByRole('button', { name: /Continue to Background/i })
      .or(page.getByRole('link', { name: /Continue to Background/i }))
      .first()
      .click();

    // -----------------------------------------------------------------------
    // Step III — Background (/builder/background)
    // -----------------------------------------------------------------------
    await expect(page).toHaveURL(/\/builder\/background$/);
    await page.getByRole('combobox', { name: /Select Origin/i }).click();
    await page.getByRole('option', { name: /Soldier/i }).click();
    await page.getByLabel(/Character Name/i).fill('Rowan Halstead');
    await page.getByRole('combobox', { name: /Ability Score Increase/i }).click();
    await page.getByRole('option', { name: /\+2 STR, \+1 CON/i }).click();
    await page.getByRole('combobox', { name: /Starting Equipment Package/i }).click();
    await page.getByRole('option', { name: /Spear, Shortbow/i }).click();
    await page
      .getByRole('button', { name: /Continue to Abilities/i })
      .or(page.getByRole('link', { name: /Continue to Abilities/i }))
      .first()
      .click();

    // -----------------------------------------------------------------------
    // Step IV — Abilities (/builder/abilities)
    // -----------------------------------------------------------------------
    await expect(page).toHaveURL(/\/builder\/abilities$/);
    await page.getByRole('tab', { name: /Standard Array/i }).click();
    await page
      .getByRole('button', { name: /Continue to Equipment/i })
      .or(page.getByRole('link', { name: /Continue to Equipment/i }))
      .first()
      .click();

    // -----------------------------------------------------------------------
    // Step V — Equipment (/builder/equipment)
    // -----------------------------------------------------------------------
    await expect(page).toHaveURL(/\/builder\/equipment$/);
    await expect(
      page.getByRole('heading', { name: /Starting Equipment & Inventory/i }).first(),
    ).toBeVisible();

    // Verify Paladin Option A starting equipment items and weight/gold readout
    await expect(page.getByText(/Chain Mail/i).first()).toBeVisible();
    await expect(page.getByText(/Shield/i).first()).toBeVisible();
    await expect(page.getByText(/Longsword/i).first()).toBeVisible();
    await expect(page.getByText(/\blb\b/i).first()).toBeVisible();
    await expect(page.getByText(/\bGP\b/i).first()).toBeVisible();

    // Toggle Option B (150 GP) and back to Option A
    const optionBControl = page
      .getByRole('button', { name: /150\s*GP|Option\s*B/i })
      .or(page.getByRole('radio', { name: /150\s*GP|Option\s*B/i }))
      .or(page.getByText(/150\s*GP/i))
      .first();
    await optionBControl.click();
    await expect(page.getByText(/150\s*GP/i).first()).toBeVisible();

    const optionAControl = page
      .getByRole('button', { name: /Option\s*A|Starting Equipment/i })
      .or(page.getByRole('radio', { name: /Option\s*A|Starting Equipment/i }))
      .first();
    await optionAControl.click();
    await expect(page.getByText(/Chain Mail/i).first()).toBeVisible();

    // Add an item from "+ Add Adventuring Gear..."
    const addGearControl = page
      .getByRole('combobox', { name: /Add Adventuring Gear/i })
      .or(page.locator('select').filter({ hasText: /Add Adventuring Gear/i }))
      .or(page.getByRole('button', { name: /Add Adventuring Gear/i }))
      .first();
    await expect(addGearControl).toBeVisible();

    const tagName = await addGearControl.evaluate((el) => el.tagName.toLowerCase());
    if (tagName === 'select') {
      await addGearControl.selectOption('rope-hempen');
    } else {
      await addGearControl.click();
      await page
        .getByRole('button', { name: /Rope/i })
        .or(page.getByRole('option', { name: /Rope/i }))
        .first()
        .click();
    }
    await expect(page.getByText(/Rope/i).first()).toBeVisible();

    await assertNoDigitalDiceControls(page);

    await page
      .getByRole('button', { name: /Continue to Summary/i })
      .or(page.getByRole('link', { name: /Continue to Summary/i }))
      .first()
      .click();

    // -----------------------------------------------------------------------
    // Step VI — Final Summary Review (/builder/summary)
    // -----------------------------------------------------------------------
    await expect(page).toHaveURL(/\/builder\/summary$/);
    await expect(page.getByRole('heading', { name: /Character Summary/i }).first()).toBeVisible();

    // Identity summary
    await expect(page.getByText(/Rowan Halstead/i).first()).toBeVisible();
    await expect(page.getByText(/Paladin/i).first()).toBeVisible();
    await expect(page.getByText(/Soldier/i).first()).toBeVisible();

    // Derived combat stat badges
    await expect(page.getByText(/\bAC\b/).first()).toBeVisible();
    await expect(page.getByText(/MAX HP/i).first()).toBeVisible();
    await expect(page.getByText(/\bSPEED\b/i).first()).toBeVisible();
    await expect(page.getByText(/\bPROF\b/i).first()).toBeVisible();

    // All 6 ability labels / modifiers rendered
    for (const abilityKey of ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA']) {
      await expect(page.getByText(new RegExp(`\\b${abilityKey}\\b`)).first()).toBeVisible();
    }

    // Finish CTA visible and enabled
    const finishBtn = page
      .getByRole('button', { name: /Finish & Open Character Sheet/i })
      .or(page.getByRole('link', { name: /Finish & Open Character Sheet/i }))
      .first();
    await expect(finishBtn).toBeVisible();
    await expect(finishBtn).toBeEnabled();

    // Physical Dice First rule: ZERO digital dice roller controls in the DOM
    await assertNoDigitalDiceControls(page);
  });
});
