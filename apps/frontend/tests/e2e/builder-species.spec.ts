import { test, expect, type Page } from '@playwright/test';
import { seedAcceptedCookieConsent } from './helpers/cookieConsent.js';

const FORBIDDEN_DICE_CONTROL_PATTERN = /roll\s*d\d+|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;

const MOCK_SRD_SPECIES = [
  {
    id: 'human',
    name: 'Human',
    source: 'srd-2024',
    speedFt: 30,
    size: 'Medium or Small',
    lore: 'Found throughout the multiverse, humans are as varied as they are numerous, striving to achieve as much as they can in the years they are given.',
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
  {
    id: 'elf',
    name: 'Elf',
    source: 'srd-2024',
    speedFt: 30,
    size: 'Medium',
    lore: 'Created by the god Corellon, the first elves could change their forms at will and carry an ageless grace.',
    artworkKey: 'species-elf',
    features: [
      {
        id: 'elf-darkvision',
        name: 'Darkvision',
        summary: 'See in dim light and darkness out to 60 feet.',
        description: 'You have Darkvision with a range of 60 feet.',
      },
    ],
    choices: [
      {
        id: 'elf-lineage',
        label: 'Elven Lineage',
        count: 1,
        options: [
          {
            id: 'high-elf',
            label: 'High Elf',
            tooltip: 'Gain the Prestidigitation cantrip and arcane spells as you level up.',
          },
          {
            id: 'wood-elf',
            label: 'Wood Elf',
            tooltip: 'Increase your Speed to 35 feet and learn Druidcraft.',
          },
        ],
      },
    ],
  },
  {
    id: 'orc',
    name: 'Orc',
    source: 'srd-2024',
    speedFt: 30,
    size: 'Medium',
    lore: 'Orcs trace their creation to Gruumsh, a powerful god who gifted them endurance and determination.',
    artworkKey: 'species-orc',
    features: [
      {
        id: 'orc-adrenaline-rush',
        name: 'Adrenaline Rush',
        summary: 'Dash as a Bonus Action and gain Temporary Hit Points.',
        description:
          'You can take the Dash action as a Bonus Action and gain Temporary Hit Points equal to your Proficiency Bonus.',
      },
    ],
    choices: [],
  },
  {
    id: 'dwarf',
    name: 'Dwarf',
    source: 'srd-2024',
    speedFt: 30,
    size: 'Medium',
    lore: 'Dwarves were raised from the earth in the elder days by a deity of the forge.',
    artworkKey: 'species-dwarf',
    features: [
      {
        id: 'dwarf-resilience',
        name: 'Dwarven Resilience',
        summary: 'Resistance to Poison damage and Advantage on Poison saves.',
        description:
          'You have Resistance to Poison damage and Advantage on saving throws to avoid or end the Poisoned condition.',
      },
    ],
    choices: [],
  },
  {
    id: 'tiefling',
    name: 'Tiefling',
    source: 'srd-2024',
    speedFt: 30,
    size: 'Medium or Small',
    lore: 'Tieflings are either born in the Lower Planes or have fiendish ancestors who originated there.',
    artworkKey: 'species-tiefling',
    features: [
      {
        id: 'tiefling-darkvision',
        name: 'Darkvision',
        summary: 'See in dim light and darkness out to 60 feet.',
        description: 'You have Darkvision with a range of 60 feet.',
      },
    ],
    choices: [
      {
        id: 'tiefling-legacy',
        label: 'Fiendish Legacy',
        count: 1,
        options: [
          {
            id: 'infernal',
            label: 'Infernal',
            tooltip: 'Gain Fire Resistance and the Fire Bolt cantrip.',
          },
          {
            id: 'abyssal',
            label: 'Abyssal',
            tooltip: 'Gain Poison Resistance and the Poison Spray cantrip.',
          },
        ],
      },
    ],
  },
  {
    id: 'dragonborn',
    name: 'Dragonborn',
    source: 'srd-2024',
    speedFt: 30,
    size: 'Medium',
    lore: 'The ancestors of dragonborn hatched from the eggs of chromatic and metallic dragons.',
    artworkKey: 'species-dragonborn',
    features: [
      {
        id: 'dragonborn-breath-weapon',
        name: 'Breath Weapon',
        summary: 'Exhale destructive energy in a cone or line.',
        description:
          'When you take the Attack action on your turn, you can replace one of your attacks with an exhalation of magical energy.',
      },
    ],
    choices: [
      {
        id: 'dragonborn-ancestry',
        label: 'Draconic Ancestry',
        count: 1,
        options: [
          {
            id: 'gold',
            label: 'Gold (Fire)',
            tooltip: 'Your Breath Weapon and Damage Resistance use Fire damage.',
          },
          {
            id: 'silver',
            label: 'Silver (Cold)',
            tooltip: 'Your Breath Weapon and Damage Resistance use Cold damage.',
          },
        ],
      },
    ],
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

test.describe('MH-101 — Step I: Species Grid & Species Detail (1280×840)', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/rules/species', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_SRD_SPECIES),
      });
    });
  });

  test('navigates from Home to Species Grid, opens Human detail, expands features, selects choice, and enforces V8 rules', async ({
    page,
  }) => {
    // Start at Home (00 — Home) and click Create a character
    await page.goto('/');

    const createCta = page
      .getByRole('link', { name: /Create a character/i })
      .or(page.getByRole('button', { name: /Create a character/i }))
      .first();
    await expect(createCta).toBeVisible();
    await createCta.click();

    // Arrives at Step I — Species Grid (/builder/species)
    await expect(page).toHaveURL(/\/builder\/species$/);

    // Verify featured SRD 5.2 species cards are rendered and clickable
    for (const speciesName of ['Human', 'Elf', 'Orc', 'Dwarf', 'Tiefling', 'Dragonborn']) {
      const card = page
        .getByRole('link', { name: new RegExp(speciesName, 'i') })
        .or(page.getByRole('button', { name: new RegExp(speciesName, 'i') }))
        .first();
      await expect(card).toBeVisible();
    }

    // V8 UX rule: no Level 1 selector on Step I and zero digital dice controls
    await assertNoLevelSelector(page);
    await assertNoDigitalDiceControls(page);

    // Click Human -> navigates to Species Detail (/builder/species/human)
    const humanCard = page
      .getByRole('link', { name: /Human/i })
      .or(page.getByRole('button', { name: /Human/i }))
      .first();
    await humanCard.click();

    await expect(page).toHaveURL(/\/builder\/species\/human$/);
    await expect(page.getByRole('heading', { name: /Human/i }).first()).toBeVisible();

    // Column 1: Species Features collapsible row expands seamlessly on click (aria-expanded="true")
    const featureToggle = page
      .locator('button[aria-expanded]')
      .filter({ hasText: /Resourceful/i })
      .first();
    await expect(featureToggle).toBeVisible();
    await expect(featureToggle).toHaveAttribute('aria-expanded', 'false');

    await featureToggle.click();
    await expect(featureToggle).toHaveAttribute('aria-expanded', 'true');
    await expect(
      page.getByText(/You gain Heroic Inspiration whenever you finish a Long Rest/i),
    ).toBeVisible();

    // Column 2 & 3: Choice dropdown exists; selecting an option enables Continue to Class
    const continueBtn = page
      .getByRole('button', { name: /Continue to Class/i })
      .or(page.getByRole('link', { name: /Continue to Class/i }))
      .first();
    await expect(continueBtn).toBeVisible();
    await expect(continueBtn).toBeDisabled();

    const choiceSelect = page.getByRole('combobox').first();
    await expect(choiceSelect).toBeVisible();
    await choiceSelect.click();
    const perceptionOpt = page.getByRole('option', { name: /Perception/i });
    await perceptionOpt.hover();
    await expect(page.getByRole('tooltip')).toContainText(/Notice hidden creatures/i);
    await perceptionOpt.click();

    await expect(continueBtn).toBeEnabled();

    // V8 UX rule: Level 1 dropdown must NOT appear on Step I (only Class Detail & Live Sheet)
    await assertNoLevelSelector(page);

    // Physical Dice First rule: zero digital dice roller controls anywhere in the DOM
    await assertNoDigitalDiceControls(page);
  });
});
