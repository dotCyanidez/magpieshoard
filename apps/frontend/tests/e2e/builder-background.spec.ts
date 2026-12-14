import { test, expect, type Page } from '@playwright/test';
import { seedAcceptedCookieConsent } from './helpers/cookieConsent.js';

const FORBIDDEN_DICE_CONTROL_PATTERN = /roll\s*d\d+|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;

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
  {
    id: 'acolyte',
    name: 'Acolyte',
    source: 'srd-2024',
    originFeatName: 'Magic Initiate (Cleric)',
    originLore:
      'You devoted yourself to service in a temple, either nestled in a town or secluded in a sacred grove.',
    features: [
      {
        id: 'acolyte-magic-initiate',
        name: 'Magic Initiate (Cleric)',
        summary: 'Learn two Cleric cantrips and one level 1 Cleric spell.',
        description:
          'You channel divine blessings learned during your years of temple study and devotion.',
      },
    ],
    abilityBonusOptions: ['INT', 'WIS', 'CHA'],
    skillProficiencies: ['Insight', 'Religion'],
    choices: [
      {
        id: 'acolyte-ability-bonus',
        label: 'Ability Score Increase',
        count: 1,
        options: [
          {
            id: 'wis-2-cha-1',
            label: '+2 WIS, +1 CHA',
            tooltip: 'Strengthens divine spellcasting and persuasion.',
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

test.describe('MH-103 — Step III: Background, Character Name & Your Story (1280×840)', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/rules/backgrounds', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_SRD_BACKGROUNDS),
      });
    });
  });

  test('selects Soldier, expands feature, opens Origin Lore modal, toggles alignment, fills story & appearance, and enables Continue to Abilities', async ({
    page,
  }) => {
    await page.goto('/builder/background');
    await expect(page).toHaveURL(/\/builder\/background$/);

    // V8 UX rules: NO Level 1 dropdown on Step III and zero digital dice controls
    await assertNoLevelSelector(page);
    await assertNoDigitalDiceControls(page);

    // Select Soldier background via V8 "Select Origin" dropdown (with gold hover tooltip)
    const originDropdown = page.getByRole('combobox', { name: /Select Origin/i });
    await expect(originDropdown).toBeVisible();
    await originDropdown.click();
    const soldierOpt = page.getByRole('option', { name: /^Soldier$/i });
    await soldierOpt.hover();
    await expect(page.getByRole('tooltip')).toContainText(/Savage Attacker/i);
    await soldierOpt.click();

    // Expand a seamless collapsible Background feature (aria-expanded="true")
    const featureToggle = page
      .locator('button[aria-expanded]')
      .filter({ hasText: /Savage Attacker/i })
      .first();
    await expect(featureToggle).toBeVisible();
    await expect(featureToggle).toHaveAttribute('aria-expanded', 'false');

    await featureToggle.click();
    await expect(featureToggle).toHaveAttribute('aria-expanded', 'true');
    await expect(
      page.getByText(/You have trained to deal particularly damaging strikes/i),
    ).toBeVisible();

    // Open + close the Origin Lore modal (role="dialog")
    const originLoreTrigger = page.getByRole('button', { name: /Origin Lore/i }).first();
    await expect(originLoreTrigger).toBeVisible();
    await originLoreTrigger.click();

    const loreDialog = page.getByRole('dialog');
    await expect(loreDialog).toBeVisible();
    await expect(
      loreDialog.getByText(/You began training for war as soon as you reached adulthood/i),
    ).toBeVisible();

    const closeLoreBtn = loreDialog.getByRole('button', { name: /close|done|✕|×/i }).first();
    await closeLoreBtn.click();
    await expect(loreDialog).toHaveCount(0);

    // Verify "Do you use alignment?" defaults to No (aria-pressed="true") and Alignment selector is hidden
    await expect(page.getByText(/Do you use alignment\?/i)).toBeVisible();
    const noBtn = page.getByRole('button', { name: /^No$/i });
    const yesBtn = page.getByRole('button', { name: /^Yes$/i });
    await expect(noBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(yesBtn).toHaveAttribute('aria-pressed', 'false');

    const alignmentSelect = page.getByRole('combobox', { name: /alignment/i });
    await expect(alignmentSelect).toHaveCount(0);

    // Click Yes -> Alignment selector becomes visible
    await yesBtn.click();
    await expect(yesBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(noBtn).toHaveAttribute('aria-pressed', 'false');
    await expect(alignmentSelect).toBeVisible();

    // Fill Character Name and all 6 appearance fields
    const continueBtn = page
      .getByRole('button', { name: /Continue to Abilities/i })
      .or(page.getByRole('link', { name: /Continue to Abilities/i }))
      .first();
    await expect(continueBtn).toBeVisible();
    await expect(continueBtn).toBeDisabled();

    await page.getByLabel(/Character Name/i).fill('Rowan Halstead');
    await page.getByLabel(/Hair/i).fill('Brown');
    await page.getByLabel(/Skin/i).fill('Fair');
    await page.getByLabel(/Eyes/i).fill('Hazel');
    await page.getByLabel(/Height/i).fill('5ft 10in');
    await page.getByLabel(/^Age$/i).fill('27');
    await page.getByLabel(/Gender/i).fill('Non-binary');

    // Click "Tell us your story" -> Story modal (role="dialog") opens, enter backstory, save/close
    const storyTrigger = page.getByRole('button', { name: /Tell us your story/i }).first();
    await expect(storyTrigger).toBeVisible();
    await storyTrigger.click();

    const storyDialog = page.getByRole('dialog');
    await expect(storyDialog).toBeVisible();

    const backstoryInput = storyDialog.getByRole('textbox').first();
    await expect(backstoryInput).toBeVisible();
    await backstoryInput.fill('Former garrison sentinel seeking lost relics.');

    const saveStoryBtn = storyDialog.getByRole('button', { name: /save|done|close/i }).first();
    await saveStoryBtn.click();
    await expect(storyDialog).toHaveCount(0);

    // Select required background choices -> Continue to Abilities becomes enabled
    const abilityChoice = page.getByRole('combobox', { name: /Ability Score Increase/i });
    await expect(abilityChoice).toBeVisible();
    await abilityChoice.click();
    const strConOpt = page.getByRole('option', { name: /\+2 STR, \+1 CON/i });
    await strConOpt.hover();
    await expect(page.getByRole('tooltip')).toBeVisible();
    await strConOpt.click();

    const equipmentChoice = page.getByRole('combobox', {
      name: /Starting Equipment Package/i,
    });
    await expect(equipmentChoice).toBeVisible();
    await equipmentChoice.click();
    await page.getByRole('option', { name: /Spear, Shortbow/i }).click();

    await expect(continueBtn).toBeEnabled();

    // Re-verify V8 UX & Physical Dice First rules
    await assertNoLevelSelector(page);
    await assertNoDigitalDiceControls(page);
  });
});
