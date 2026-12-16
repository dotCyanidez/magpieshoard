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
    id: 'rope-hempen',
    name: 'Rope (50 ft)',
    category: 'gear',
    weightLb: 5,
    costGp: 1,
    summary: '50 feet of sturdy adventuring rope',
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

test.describe('Beginner Guided Tour — Interactive Spotlight & Contextual Guide (1280×840)', () => {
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

  test('shows welcome prompt, runs interactive spotlight tour across Species routes, skips, and re-opens on Step IV via ? Guide button', async ({
    page,
  }) => {
    // Clean localStorage on first visit
    await page.goto('/builder/species');
    await page.evaluate(() => window.localStorage.clear());
    await page.reload();
    await expect(page).toHaveURL(/\/builder\/species$/);

    // 1. Beginner welcome prompt appears ("New to D&D?") with Start Guided Tour & Skip
    await expect(page.getByText(/New to D&D\?/i)).toBeVisible();
    const startTourBtn = page.getByRole('button', { name: /Start Guided Tour/i });
    const skipWelcomeBtn = page.getByRole('button', { name: /^Skip$/i });
    await expect(startTourBtn).toBeVisible();
    await expect(skipWelcomeBtn).toBeVisible();

    // 2. Click Start Guided Tour -> spotlight explanation card is visible explaining Species
    await startTourBtn.click();

    const tourCard = page.getByTestId('guided-tour-card');
    await expect(tourCard).toBeVisible();
    await expect(tourCard).toHaveAttribute('role', 'dialog');
    await expect(tourCard).toContainText(/Species/i);

    const speciesGridStopText = (await tourCard.textContent()) ?? '';
    await assertNoDigitalDiceControls(page);

    // 3. Spotlight is interactive: click Human species card directly while tour is open
    await page
      .getByRole('link', { name: /Human/i })
      .or(page.getByRole('button', { name: /Human/i }))
      .first()
      .click();
    await expect(page).toHaveURL(/\/builder\/species\/human$/);

    // Tour auto-advances to the Species Detail stop
    await expect(tourCard).toBeVisible();
    await expect(async () => {
      const currentText = (await tourCard.textContent()) ?? '';
      expect(currentText).not.toBe(speciesGridStopText);
    }).toPass();

    const firstDetailStopText = (await tourCard.textContent()) ?? '';

    // 4. Step through Species Detail stops with Next → and ← Back
    const nextBtn = tourCard.getByRole('button', { name: /Next/i });
    await expect(nextBtn).toBeVisible();
    await nextBtn.click();

    await expect(async () => {
      const secondDetailStopText = (await tourCard.textContent()) ?? '';
      expect(secondDetailStopText).not.toBe(firstDetailStopText);
    }).toPass();

    const backBtn = tourCard.getByRole('button', { name: /Back/i });
    await expect(backBtn).toBeVisible();
    await backBtn.click();

    await expect(async () => {
      const returnedText = (await tourCard.textContent()) ?? '';
      expect(returnedText).toBe(firstDetailStopText);
    }).toPass();

    await assertNoDigitalDiceControls(page);

    // 5. Click Skip tour -> verify tour closes
    const skipTourBtn = tourCard.getByRole('button', { name: /Skip tour/i });
    await expect(skipTourBtn).toBeVisible();
    await skipTourBtn.click();
    await expect(tourCard).toHaveCount(0);

    // 6. Navigate directly to /builder/abilities and click ? Guide in the step bar
    await page.goto('/builder/abilities');
    await expect(page).toHaveURL(/\/builder\/abilities$/);

    const guideBtn = page.getByRole('button', { name: /Guide/i });
    await expect(guideBtn).toBeVisible();
    await guideBtn.click();

    // Tour opens right on Step IV (Abilities) explaining Standard Array / Point Buy / Modifier / Key Stat
    await expect(tourCard).toBeVisible();
    await expect(tourCard).toHaveAttribute('role', 'dialog');

    const collectedAbilitiesTourText: string[] = [];
    collectedAbilitiesTourText.push((await tourCard.textContent()) ?? '');

    const abilitiesNextBtn = tourCard.getByRole('button', { name: /Next/i });
    await expect(abilitiesNextBtn).toBeVisible();
    await abilitiesNextBtn.click();
    collectedAbilitiesTourText.push((await tourCard.textContent()) ?? '');

    const combinedAbilitiesText = collectedAbilitiesTourText.join(' ');
    expect(combinedAbilitiesText).toMatch(/Standard Array|Point Buy|Modifier|Key Stat|Abilit/i);

    // Zero digital dice roller controls while the tour is open
    await assertNoDigitalDiceControls(page);

    // 7. Press Escape to close the tour
    await page.keyboard.press('Escape');
    await expect(tourCard).toHaveCount(0);
  });
});
