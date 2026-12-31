import { test, expect, type Page } from '@playwright/test';
import { seedAcceptedCookieConsent } from './helpers/cookieConsent.js';

const FORBIDDEN_DICE_CONTROL_PATTERN =
  /\broll\b|roll\s*4d6|roll\s*d\d+|\bd20\b|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;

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

const EXPECTED_ABILITY_KEYWORDS = [
  { key: 'STR', label: 'STRENGTH', keywords: 'Athletics · Melee', isPaladinKeyStat: true },
  { key: 'DEX', label: 'DEXTERITY', keywords: 'Initiative · Stealth', isPaladinKeyStat: false },
  { key: 'CON', label: 'CONSTITUTION', keywords: 'Scaling HP · Endurance', isPaladinKeyStat: true },
  {
    key: 'INT',
    label: 'INTELLIGENCE',
    keywords: 'Arcane knowledge · Investigation',
    isPaladinKeyStat: false,
  },
  { key: 'WIS', label: 'WISDOM', keywords: 'Perception · Survival', isPaladinKeyStat: false },
  {
    key: 'CHA',
    label: 'CHARISMA',
    keywords: 'Performance · Silvered tongue',
    isPaladinKeyStat: true,
  },
] as const;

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

test.describe('MH-104 — Step IV: Point Buy Abilities & Derived Breakdown (1280×840)', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/rules/species', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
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
  });

  test('renders 6 Point Buy cards with Paladin key stats, Soldier bonus tooltip, live Point Buy budget, override precedence, and zero digital dice controls', async ({
    page,
  }) => {
    // Step II: Select Paladin class so key stats (STR, CON, CHA) are active
    await page.goto('/builder/class/paladin');
    await expect(page).toHaveURL(/\/builder\/class\/paladin$/);

    await page.getByRole('combobox', { name: /Class Skill Proficiency/i }).click();
    await page.getByRole('option', { name: /Athletics/i }).click();
    await page
      .getByRole('button', { name: /Continue to Background/i })
      .or(page.getByRole('link', { name: /Continue to Background/i }))
      .first()
      .click();

    // Step III: Select Soldier with +2 STR, +1 CON (V8 ChoiceDropdowns)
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

    // Step IV: Abilities
    await expect(page).toHaveURL(/\/builder\/abilities$/);
    await expect(page.getByRole('heading', { name: /Ability Scores/i }).first()).toBeVisible();
    await expect(page.getByText(/Points Remaining:\s*27\s*\/\s*27/i)).toBeVisible();

    // Verify all 6 ability cards, exact V8 beginner keywords, and Paladin Key Stat badges
    await expect(page.getByText(/★\s*Typical Key Stat/i)).toHaveCount(3);

    for (const ability of EXPECTED_ABILITY_KEYWORDS) {
      const card = page
        .locator(`[data-ability="${ability.key}"], section, article`)
        .filter({ hasText: ability.label })
        .filter({ hasText: ability.keywords })
        .first();

      await expect(card).toBeVisible();
      await expect(card.getByText(ability.keywords, { exact: true })).toBeVisible();

      if (ability.isPaladinKeyStat) {
        await expect(card.getByText(/★\s*Typical Key Stat/i)).toBeVisible();
      } else {
        await expect(card.getByText(/★\s*Typical Key Stat/i)).toHaveCount(0);
      }
    }

    // Select 9 (-1 Point) from STRENGTH Point Buy dropdown and verify budget updates to 26 / 27
    const strCard = page
      .locator('[data-ability="STR"], section, article')
      .filter({ hasText: 'STRENGTH' })
      .filter({ hasText: 'Athletics · Melee' })
      .first();

    // Point Buy uses a dropdown instead of +/- buttons
    await expect(strCard.getByRole('button', { name: /Increase Strength/i })).toHaveCount(0);
    const strCombo = strCard.getByRole('combobox', { name: /Strength base score/i });
    await strCombo.click();
    await expect(page.getByRole('option', { name: '15 (-9 Points)' })).toBeVisible();
    await page.getByRole('option', { name: '9 (-1 Point)' }).click();

    await expect(page.getByText(/Points Remaining:\s*26\s*\/\s*27/i)).toBeVisible();
    await expect(strCard.getByText(/Base Score/i)).toBeVisible();
    await expect(strCombo).toContainText('9');

    // Raise STR to 15 (-8 more points -> 18 remaining), then verify refund options (+9 Points down to +2 Points)
    await strCombo.click();
    await page.getByRole('option', { name: '15 (-8 Points)' }).click();
    await expect(page.getByText(/Points Remaining:\s*18\s*\/\s*27/i)).toBeVisible();

    await strCombo.click();
    await expect(page.getByRole('option', { name: '8 (+9 Points)' })).toBeVisible();
    await expect(page.getByRole('option', { name: '14 (+2 Points)' })).toBeVisible();
    await page.getByRole('option', { name: '9 (+8 Points)' }).click();
    await expect(page.getByText(/Points Remaining:\s*26\s*\/\s*27/i)).toBeVisible();

    // Hover the Bonus ⓘ row/trigger on STRENGTH -> gold tooltip mentions Soldier and +2
    const bonusTrigger = strCard
      .getByRole('button', { name: /Bonus/i })
      .or(strCard.locator('[data-testid="bonus-tooltip-trigger"], [aria-describedby]'))
      .or(strCard.getByText(/Bonus\s*ⓘ/i))
      .first();
    await bonusTrigger.hover();

    const tooltip = page.getByRole('tooltip').or(page.getByText(/Soldier.*\+2|\+2.*Soldier/i));
    await expect(tooltip.first()).toBeVisible();
    await expect(tooltip.first()).toContainText(/Soldier/i);
    await expect(tooltip.first()).toContainText(/\+2/);

    // Fill Override Score on INTELLIGENCE with 19 -> shows Score 19 and +4, and has no native number spinners
    const intCard = page
      .locator('[data-ability="INT"], section, article')
      .filter({ hasText: 'INTELLIGENCE' })
      .filter({ hasText: 'Arcane knowledge · Investigation' })
      .first();

    const intOverrideInput = intCard.getByLabel(/Override Score/i);
    await expect(intOverrideInput).toBeVisible();
    await expect(intOverrideInput).toHaveAttribute('type', 'text');
    await expect(page.locator('.mh-ability-card input[type="number"]')).toHaveCount(0);
    await intOverrideInput.fill('19');

    await expect(intCard.getByText(/Score\s*19/i).first()).toBeVisible();
    await expect(intCard.getByText(/\+4/).first()).toBeVisible();

    // Verify Continue to Equipment button is visible and enabled
    const continueBtn = page
      .getByRole('button', { name: /Continue to Equipment/i })
      .or(page.getByRole('link', { name: /Continue to Equipment/i }))
      .first();
    await expect(continueBtn).toBeVisible();
    await expect(continueBtn).toBeEnabled();

    // Physical Dice First rule: ZERO digital dice roller controls in the DOM
    await assertNoDigitalDiceControls(page);
  });

  test('supports Standard Array exclusive choice boxes starting at 0, Point Buy unaffordable filtering, and Manual direct input', async ({
    page,
  }) => {
    await page.goto('/builder/abilities');
    await expect(page).toHaveURL(/\/builder\/abilities$/);

    // 1. Point Buy: spend 25 points (STR 15 = 9, DEX 15 = 9, CON 14 = 7 -> 2 remaining)
    await page.getByRole('combobox', { name: /Strength base score/i }).click();
    await page.getByRole('option', { name: '15 (-9 Points)' }).click();
    await page.getByRole('combobox', { name: /Dexterity base score/i }).click();
    await page.getByRole('option', { name: '15 (-9 Points)' }).click();
    await page.getByRole('combobox', { name: /Constitution base score/i }).click();
    await page.getByRole('option', { name: '14 (-7 Points)' }).click();
    await expect(page.getByText(/Points Remaining:\s*2\s*\/\s*27/i)).toBeVisible();

    // With 2 points left, INT (at 8) can only pick 8, 9 (-1 Point), 10 (-2 Points); 11..15 are hidden
    await page.getByRole('combobox', { name: /Intelligence base score/i }).click();
    await expect(page.getByRole('option', { name: '10 (-2 Points)' })).toBeVisible();
    await expect(page.getByRole('option', { name: /11 \(/ })).toHaveCount(0);
    await expect(page.getByRole('option', { name: /15 \(/ })).toHaveCount(0);
    await page.keyboard.press('Escape');

    // 2. Standard Array: all 6 start at 0 with "Pick your score" and "--" modifier, Continue is disabled
    await page.getByRole('tab', { name: /Standard Array/i }).click();
    await expect(page.getByText(/Standard Array:\s*0\s*\/\s*6\s*Assigned/i)).toBeVisible();
    const continueBtn = page.getByRole('button', { name: /Continue to Equipment/i });
    await expect(continueBtn).toBeDisabled();
    // Clicking the blocked Continue wrapper surfaces the guidance hint
    await page.locator('.mh-continue-wrap--blocked').click();
    await expect(
      page.getByText(/Assign all 6 Standard Array scores \(8, 10, 12, 13, 14, 15\)/i),
    ).toBeVisible();

    const strCard = page.locator('[data-ability="STR"]');
    const dexCard = page.locator('[data-ability="DEX"]');
    await expect(strCard.getByLabel(/Strength modifier/i)).toHaveText('--');
    await expect(strCard.getByRole('combobox', { name: /Strength base score/i })).toContainText(
      'Pick your score',
    );

    // Pick 10 on Strength -> 10 disappears from Dexterity options
    await strCard.getByRole('combobox', { name: /Strength base score/i }).click();
    await page.getByRole('option', { name: '10', exact: true }).click();
    await expect(strCard.getByLabel(/Strength modifier/i)).toHaveText('+0');

    await dexCard.getByRole('combobox', { name: /Dexterity base score/i }).click();
    await expect(page.getByRole('option', { name: '10', exact: true })).toHaveCount(0);
    await expect(page.getByRole('option', { name: '15', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');

    // Clear Strength back to "Pick your score" -> 10 returns to Dexterity
    await strCard.getByRole('combobox', { name: /Strength base score/i }).click();
    await page.getByRole('option', { name: 'Pick your score', exact: true }).click();
    await expect(strCard.getByLabel(/Strength modifier/i)).toHaveText('--');

    await dexCard.getByRole('combobox', { name: /Dexterity base score/i }).click();
    await expect(page.getByRole('option', { name: '10', exact: true })).toBeVisible();
    await page.getByRole('option', { name: '10', exact: true }).click();

    // Assign remaining 5 values -> Continue to Equipment becomes enabled
    const remainingAssignments: Array<[string, string]> = [
      ['Strength', '15'],
      ['Constitution', '14'],
      ['Intelligence', '13'],
      ['Wisdom', '12'],
      ['Charisma', '8'],
    ];
    for (const [label, score] of remainingAssignments) {
      await page.getByRole('combobox', { name: new RegExp(`${label} base score`, 'i') }).click();
      await page.getByRole('option', { name: score, exact: true }).click();
    }
    await expect(page.getByText(/Standard Array:\s*6\s*\/\s*6\s*Assigned/i)).toBeVisible();
    await expect(continueBtn).toBeEnabled();

    // 3. Manual / Physical: supports both direct typing in the score box and +/- buttons
    await page.getByRole('tab', { name: /Manual \/ Physical/i }).click();
    const strInput = strCard.getByRole('textbox', { name: /Strength base score/i });
    await expect(strInput).toBeVisible();
    await expect(strInput).toHaveAttribute('type', 'text');
    await strInput.fill('17');
    await expect(strCard.getByText('Score 17')).toBeVisible();
    await expect(strCard.getByLabel(/Strength modifier/i)).toHaveText('+3');

    await strCard.getByRole('button', { name: /Increase Strength/i }).click();
    await expect(strInput).toHaveValue('18');
    await expect(strCard.getByLabel(/Strength modifier/i)).toHaveText('+4');

    // Out-of-range value clamps to 18 on blur
    await strInput.fill('25');
    await strInput.blur();
    await expect(strInput).toHaveValue('18');

    // Keyboard mode switch closes an open dropdown cleanly
    await page.getByRole('tab', { name: /Point Buy/i }).click();
    await page.getByRole('combobox', { name: /Strength base score/i }).click();
    await expect(page.getByRole('listbox', { name: /Strength base score/i })).toBeVisible();
    await page.getByRole('tab', { name: /Standard Array/i }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('listbox', { name: /Strength base score/i })).toHaveCount(0);
  });
});
