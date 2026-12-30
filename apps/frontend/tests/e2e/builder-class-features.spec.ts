import { test, expect, type Locator, type Page } from '@playwright/test';
import { seedAcceptedCookieConsent } from './helpers/cookieConsent.js';

/**
 * Spec 004 FR-004 — Class detail: level-filtered class & subclass features,
 * subclass picker and level-gated "Your choices" groups.
 */

const FORBIDDEN_DICE_CONTROL_PATTERN = /roll\s*d\d+|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;

function feature(id: string, name: string, levelRequired: number) {
  return {
    id,
    name,
    summary: `${name} — what it does in short.`,
    description: `${name} — the full rules text for beginners.`,
    levelRequired,
  };
}

function opt(id: string, label: string, extra: Record<string, unknown> = {}) {
  return { id, label, tooltip: `${label}: tooltip for beginners.`, ...extra };
}

const SKILL_OPTIONS = [
  opt('athletics', 'Athletics'),
  opt('history', 'History'),
  opt('perception', 'Perception'),
];
const MASTERY_OPTIONS = [
  opt('longsword', 'Longsword (Sap)'),
  opt('greatsword', 'Greatsword (Graze)'),
  opt('longbow', 'Longbow (Slow)'),
];
const FEAT_OPTIONS = [
  opt('ability-score-improvement', 'Ability Score Improvement', { repeatable: true }),
  opt('tough', 'Tough'),
  opt('alert', 'Alert'),
];

const MOCK_CLASSES = [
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
    lore: 'Masters of martial combat.',
    artworkKey: 'class-fighter',
    features: [
      feature('fighter-fighting-style-feature', 'Fighting Style', 1),
      feature('fighter-second-wind', 'Second Wind', 1),
      feature('fighter-weapon-mastery-feature', 'Weapon Mastery', 1),
      feature('fighter-action-surge', 'Action Surge', 2),
      feature('fighter-tactical-mind', 'Tactical Mind', 2),
      feature('fighter-asi-4', 'Ability Score Improvement', 4),
      feature('fighter-extra-attack', 'Extra Attack', 5),
    ],
    subclasses: [
      {
        id: 'champion',
        name: 'Champion',
        unlockLevel: 3,
        summary: 'Pursue raw physical perfection.',
        features: [
          feature('champion-improved-critical', 'Improved Critical', 3),
          feature('champion-remarkable-athlete', 'Remarkable Athlete', 3),
          feature('champion-additional-fighting-style', 'Additional Fighting Style', 7),
        ],
      },
      {
        id: 'battle-master',
        name: 'Battle Master',
        unlockLevel: 3,
        summary: 'Master combat maneuvers.',
        features: [feature('battle-master-combat-superiority', 'Combat Superiority', 3)],
      },
      {
        id: 'eldritch-knight',
        name: 'Eldritch Knight',
        unlockLevel: 5,
        summary: 'Blend magic and steel.',
        features: [feature('eldritch-knight-war-bond', 'War Bond', 5)],
      },
    ],
    choices: [
      {
        id: 'fighter-skill',
        label: 'Skill Proficiency 1',
        count: 1,
        levelRequired: 1,
        poolId: 'fighter-skill',
        sourceFeature: 'Skill Proficiencies',
        options: SKILL_OPTIONS,
      },
      {
        id: 'fighter-skill-2',
        label: 'Skill Proficiency 2',
        count: 1,
        levelRequired: 1,
        poolId: 'fighter-skill',
        sourceFeature: 'Skill Proficiencies',
        options: SKILL_OPTIONS,
      },
      {
        id: 'fighter-fighting-style',
        label: 'Fighting Style',
        count: 1,
        levelRequired: 1,
        poolId: 'fighter-feat',
        sourceFeature: 'Fighting Style',
        options: [opt('defense', 'Defense'), opt('dueling', 'Dueling'), opt('archery', 'Archery')],
      },
      {
        id: 'fighter-weapon-mastery',
        label: 'Weapon Mastery 1',
        count: 1,
        levelRequired: 1,
        poolId: 'fighter-weapon-mastery',
        sourceFeature: 'Weapon Mastery',
        options: MASTERY_OPTIONS,
      },
      {
        id: 'fighter-weapon-mastery-2',
        label: 'Weapon Mastery 2',
        count: 1,
        levelRequired: 4,
        poolId: 'fighter-weapon-mastery',
        sourceFeature: 'Weapon Mastery',
        options: MASTERY_OPTIONS,
      },
      {
        id: 'fighter-feat-4',
        label: 'Ability Score Improvement (Level 4)',
        count: 1,
        levelRequired: 4,
        poolId: 'fighter-feat',
        sourceFeature: 'Ability Score Improvement',
        options: FEAT_OPTIONS,
      },
      {
        id: 'fighter-feat-6',
        label: 'Ability Score Improvement (Level 6)',
        count: 1,
        levelRequired: 6,
        poolId: 'fighter-feat',
        sourceFeature: 'Ability Score Improvement',
        options: FEAT_OPTIONS,
      },
    ],
  },
  {
    id: 'warlock',
    name: 'Warlock',
    source: 'srd-2024',
    hitDie: 8,
    keyStats: ['CHA'],
    savingThrowProficiencies: ['WIS', 'CHA'],
    spellcastingAbility: null,
    spellSlotRecovery: 'short_rest',
    unarmoredDefenseAbility: null,
    lore: 'Pact-bound seekers of hidden lore.',
    artworkKey: null,
    features: [
      feature('warlock-eldritch-invocations', 'Eldritch Invocations', 1),
      feature('warlock-pact-magic', 'Pact Magic', 1),
      feature('warlock-magical-cunning', 'Magical Cunning', 2),
    ],
    subclasses: [
      {
        id: 'fiend-patron',
        name: 'Fiend Patron',
        unlockLevel: 3,
        summary: 'A pact with a fiend.',
        features: [feature('fiend-dark-ones-blessing', "Dark One's Blessing", 3)],
      },
    ],
    choices: [
      {
        id: 'warlock-invocation',
        label: 'Eldritch Invocation 1',
        count: 1,
        poolId: 'warlock-invocation',
        sourceFeature: 'Eldritch Invocations',
        options: [
          opt('pact-of-the-blade', 'Pact of the Blade'),
          opt('armor-of-shadows', 'Armor of Shadows'),
          opt('agonizing-blast', 'Agonizing Blast', { levelRequired: 2 }),
          opt('ascendant-step', 'Ascendant Step', { levelRequired: 5 }),
        ],
      },
      {
        id: 'warlock-invocation-2',
        label: 'Eldritch Invocation 2',
        count: 1,
        levelRequired: 2,
        poolId: 'warlock-invocation',
        sourceFeature: 'Eldritch Invocations',
        options: [
          opt('pact-of-the-blade', 'Pact of the Blade'),
          opt('armor-of-shadows', 'Armor of Shadows'),
          opt('agonizing-blast', 'Agonizing Blast', { levelRequired: 2 }),
          opt('ascendant-step', 'Ascendant Step', { levelRequired: 5 }),
        ],
      },
    ],
  },
  {
    id: 'ranger',
    name: 'Ranger',
    source: 'srd-2024',
    hitDie: 10,
    keyStats: ['DEX', 'WIS'],
    savingThrowProficiencies: ['STR', 'DEX'],
    spellcastingAbility: null,
    spellSlotRecovery: 'long_rest',
    unarmoredDefenseAbility: null,
    lore: 'Wardens of the wild.',
    artworkKey: 'class-ranger',
    features: [
      feature('ranger-favored-enemy', 'Favored Enemy', 1),
      feature('ranger-deft-explorer', 'Deft Explorer', 2),
    ],
    subclasses: [
      {
        id: 'hunter',
        name: 'Hunter',
        unlockLevel: 3,
        summary: 'Protect civilization from the wild.',
        features: [
          feature('hunter-lore', "Hunter's Lore", 3),
          feature('hunter-prey', "Hunter's Prey", 3),
        ],
        choices: [
          {
            id: 'hunter-prey-choice',
            label: "Hunter's Prey",
            count: 1,
            sourceFeature: "Hunter's Prey",
            options: [
              opt('colossus-slayer', 'Colossus Slayer'),
              opt('horde-breaker', 'Horde Breaker'),
            ],
          },
        ],
      },
    ],
    choices: [],
  },
];

test.use({ viewport: { width: 1280, height: 840 } });

test.beforeEach(async ({ page }) => {
  await seedAcceptedCookieConsent(page);
  await page.route('**/api/rules/classes', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_CLASSES),
    });
  });
  await page.route('**/api/rules/spells*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function openClass(page: Page, classId: string, className: string): Promise<void> {
  await page.goto(`/builder/class/${classId}`);
  await expect(page).toHaveURL(new RegExp(`/builder/class/${classId}$`));
  await expect(page.getByRole('heading', { name: className }).first()).toBeVisible();
}

const levelSelect = (page: Page): Locator =>
  page.getByRole('combobox', { name: 'Character Level', exact: true });
const subclassSelect = (page: Page): Locator =>
  page.getByRole('combobox', { name: 'Subclass', exact: true });
const featuresPanel = (page: Page): Locator => page.getByRole('region', { name: 'Class features' });
const choicesPanel = (page: Page): Locator =>
  page.getByRole('region', { name: 'Class choices and spells' });
const choice = (page: Page, label: string): Locator =>
  choicesPanel(page).getByRole('combobox', { name: label, exact: true });
const continueButton = (page: Page): Locator =>
  page.getByRole('button', { name: /Continue to Background/i });

async function setLevel(page: Page, level: number): Promise<void> {
  await levelSelect(page).selectOption(String(level));
  await expect(levelSelect(page)).toHaveValue(String(level));
}

async function featureTitles(page: Page): Promise<string[]> {
  return featuresPanel(page).locator('button[aria-expanded]').allInnerTexts();
}

async function expectFeaturesInOrder(page: Page, names: string[]): Promise<void> {
  await expect(
    featuresPanel(page)
      .locator('button[aria-expanded]')
      .filter({ hasText: names.at(-1)! }),
  ).toHaveCount(1);
  const titles = await featureTitles(page);
  const indexes = names.map((name) => titles.findIndex((t) => t.includes(name)));
  expect(indexes, `features ${names.join(', ')} in ${JSON.stringify(titles)}`).not.toContain(-1);
  expect([...indexes].sort((a, b) => a - b)).toEqual(indexes);
}

async function expectFeatureAbsent(page: Page, name: string): Promise<void> {
  await expect(
    featuresPanel(page).locator('button[aria-expanded]').filter({ hasText: name }),
  ).toHaveCount(0);
}

/** Opens a ChoiceDropdown, returns its option labels and closes it again. */
async function readOptions(page: Page, label: string): Promise<string[]> {
  await choice(page, label).click();
  const listbox = page.getByRole('listbox', { name: label, exact: true });
  await expect(listbox).toBeVisible();
  const labels = (await listbox.getByRole('option').allInnerTexts()).map((t) =>
    t.replace('✓', '').trim(),
  );
  await page.keyboard.press('Escape');
  await expect(listbox).toHaveCount(0);
  return labels;
}

async function pick(page: Page, label: string, optionLabel: string): Promise<void> {
  await choice(page, label).click();
  const listbox = page.getByRole('listbox', { name: label, exact: true });
  await listbox.getByRole('option', { name: optionLabel, exact: true }).click();
  await expectPicked(page, label, optionLabel);
}

async function expectPicked(page: Page, label: string, optionLabel: string): Promise<void> {
  await expect(choice(page, label)).toContainText(optionLabel);
  await expect(choice(page, label)).not.toContainText(`Select ${label}`);
}

async function showMissingHint(page: Page): Promise<Locator> {
  await page.locator('.mh-continue-wrap').click();
  const hint = page.getByRole('status').filter({ hasText: 'Missing:' });
  await expect(hint).toBeVisible();
  return hint;
}

async function assertNoDigitalDiceControls(page: Page): Promise<void> {
  const texts = await page
    .locator('button, a, [role="button"], input[type="button"], input[type="submit"]')
    .allTextContents();
  expect(texts.filter((t) => FORBIDDEN_DICE_CONTROL_PATTERN.test(t))).toEqual([]);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test.describe('Spec 004 FR-004 — Class features panel', () => {
  test('lists only unlocked class features and the subclass unlock hint below Level 3', async ({
    page,
  }) => {
    await openClass(page, 'fighter', 'Fighter');
    await expect(levelSelect(page)).toHaveValue('1');

    await expectFeaturesInOrder(page, [
      'Hit Points',
      'Saving Throws',
      'Fighting Style',
      'Second Wind',
      'Weapon Mastery',
    ]);
    for (const later of ['Action Surge', 'Tactical Mind', 'Extra Attack', 'Improved Critical']) {
      await expectFeatureAbsent(page, later);
    }
    await expect(featuresPanel(page).getByText('Subclass unlocks at level 3')).toBeVisible();
    await expect(subclassSelect(page)).toHaveCount(0);

    await setLevel(page, 2);
    await expectFeaturesInOrder(page, ['Second Wind', 'Action Surge', 'Tactical Mind']);
    await expect(featuresPanel(page).getByText('Subclass unlocks at level 3')).toBeVisible();
    await expect(subclassSelect(page)).toHaveCount(0);
    await assertNoDigitalDiceControls(page);
  });

  test('at Level 3 shows the active subclass, its features labelled with the subclass name, and lets me switch', async ({
    page,
  }) => {
    await openClass(page, 'fighter', 'Fighter');
    await setLevel(page, 3);

    await expect(featuresPanel(page).getByText('Subclass unlocks at level 3')).toHaveCount(0);

    const select = subclassSelect(page);
    await expect(select).toBeVisible();
    await expect(select).toHaveValue('champion');
    await expect(select.locator('option')).toHaveText(['Champion', 'Battle Master']);

    await expectFeaturesInOrder(page, [
      'Hit Points',
      'Saving Throws',
      'Second Wind',
      'Action Surge',
      'Improved Critical',
      'Remarkable Athlete',
    ]);
    const improvedCritical = featuresPanel(page)
      .locator('.mh-collapsible')
      .filter({ hasText: 'Improved Critical' });
    await expect(improvedCritical).toContainText('Champion');
    await expect(
      featuresPanel(page).locator('.mh-collapsible').filter({ hasText: 'Second Wind' }),
    ).not.toContainText('Champion');
    await expectFeatureAbsent(page, 'Combat Superiority');
    await expectFeatureAbsent(page, 'Additional Fighting Style');

    await select.selectOption('battle-master');
    await expect(select).toHaveValue('battle-master');
    await expectFeaturesInOrder(page, ['Action Surge', 'Combat Superiority']);
    await expect(
      featuresPanel(page).locator('.mh-collapsible').filter({ hasText: 'Combat Superiority' }),
    ).toContainText('Battle Master');
    await expectFeatureAbsent(page, 'Improved Critical');

    // Eldritch Knight unlocks at 5 and only then becomes selectable
    await setLevel(page, 5);
    await expect(select.locator('option')).toHaveText([
      'Champion',
      'Battle Master',
      'Eldritch Knight',
    ]);
    await expect(select).toHaveValue('battle-master');
    await expectFeaturesInOrder(page, [
      'Combat Superiority',
      'Ability Score Improvement',
      'Extra Attack',
    ]);
  });
});

test.describe('Spec 004 FR-004 — Your choices panel', () => {
  test('shows only groups unlocked at the level with captions and gates Continue on them', async ({
    page,
  }) => {
    await openClass(page, 'fighter', 'Fighter');

    for (const label of [
      'Skill Proficiency 1',
      'Skill Proficiency 2',
      'Fighting Style',
      'Weapon Mastery 1',
    ]) {
      await expect(choice(page, label)).toBeVisible();
    }
    await expect(choice(page, 'Weapon Mastery 2')).toHaveCount(0);
    await expect(choice(page, 'Ability Score Improvement (Level 4)')).toHaveCount(0);

    await expect(choicesPanel(page).getByText('Skill Proficiencies · Level 1')).toHaveCount(2);
    await expect(choicesPanel(page).getByText('Fighting Style · Level 1')).toBeVisible();
    await expect(choicesPanel(page).getByText('Weapon Mastery · Level 1')).toBeVisible();

    await expect(continueButton(page)).toBeDisabled();
    const hint = await showMissingHint(page);
    await expect(hint).toHaveText(
      'Missing: Skill Proficiency 1, Skill Proficiency 2, Fighting Style, Weapon Mastery 1',
    );

    await pick(page, 'Skill Proficiency 1', 'Athletics');
    await pick(page, 'Skill Proficiency 2', 'Perception');
    await pick(page, 'Fighting Style', 'Defense');
    await expect(hint).toHaveText('Missing: Weapon Mastery 1');
    await pick(page, 'Weapon Mastery 1', 'Longsword (Sap)');
    await expect(continueButton(page)).toBeEnabled();

    // Level 4: a 4th weapon mastery and an ASI feat choice appear and block Continue
    await setLevel(page, 4);
    await expect(choice(page, 'Weapon Mastery 2')).toBeVisible();
    await expect(choice(page, 'Ability Score Improvement (Level 4)')).toBeVisible();
    await expect(choicesPanel(page).getByText('Weapon Mastery · Level 4')).toBeVisible();
    await expect(choicesPanel(page).getByText('Ability Score Improvement · Level 4')).toBeVisible();
    await expect(continueButton(page)).toBeDisabled();
    const hintAt4 = await showMissingHint(page);
    await expect(hintAt4).toHaveText(
      'Missing: Weapon Mastery 2, Ability Score Improvement (Level 4)',
    );

    // Weapon Mastery 2 shares the pool with Weapon Mastery 1 (Longsword already taken)
    expect(await readOptions(page, 'Weapon Mastery 2')).toEqual([
      'Greatsword (Graze)',
      'Longbow (Slow)',
    ]);
    await pick(page, 'Weapon Mastery 2', 'Greatsword (Graze)');
    await pick(page, 'Ability Score Improvement (Level 4)', 'Ability Score Improvement');
    await expect(continueButton(page)).toBeEnabled();

    // Lowering the level hides the Level 4 groups; they no longer block Continue
    await setLevel(page, 1);
    await expect(choice(page, 'Weapon Mastery 2')).toHaveCount(0);
    await expect(choice(page, 'Ability Score Improvement (Level 4)')).toHaveCount(0);
    await expect(continueButton(page)).toBeEnabled();

    // Raising it again restores the earlier picks
    await setLevel(page, 4);
    await expectPicked(page, 'Weapon Mastery 2', 'Greatsword (Graze)');
    await expectPicked(page, 'Ability Score Improvement (Level 4)', 'Ability Score Improvement');
    await expect(continueButton(page)).toBeEnabled();
  });

  test('two skill groups in the same pool never offer the same skill twice', async ({ page }) => {
    await openClass(page, 'fighter', 'Fighter');

    expect(await readOptions(page, 'Skill Proficiency 2')).toEqual([
      'Athletics',
      'History',
      'Perception',
    ]);
    await pick(page, 'Skill Proficiency 1', 'Athletics');
    expect(await readOptions(page, 'Skill Proficiency 2')).toEqual(['History', 'Perception']);
    expect(await readOptions(page, 'Skill Proficiency 1')).toEqual([
      'Athletics',
      'History',
      'Perception',
    ]);

    await pick(page, 'Skill Proficiency 2', 'History');
    expect(await readOptions(page, 'Skill Proficiency 1')).toEqual(['Athletics', 'Perception']);
  });

  test('a repeatable feat stays available in every feat group', async ({ page }) => {
    await openClass(page, 'fighter', 'Fighter');
    await setLevel(page, 6);

    await pick(page, 'Ability Score Improvement (Level 4)', 'Ability Score Improvement');
    expect(await readOptions(page, 'Ability Score Improvement (Level 6)')).toEqual([
      'Ability Score Improvement',
      'Tough',
      'Alert',
    ]);

    await pick(page, 'Ability Score Improvement (Level 4)', 'Tough');
    expect(await readOptions(page, 'Ability Score Improvement (Level 6)')).toEqual([
      'Ability Score Improvement',
      'Alert',
    ]);
  });

  test('invocation options with a level prerequisite only appear from that level', async ({
    page,
  }) => {
    await openClass(page, 'warlock', 'Warlock');

    await expect(choice(page, 'Eldritch Invocation 2')).toHaveCount(0);
    expect(await readOptions(page, 'Eldritch Invocation 1')).toEqual([
      'Pact of the Blade',
      'Armor of Shadows',
    ]);

    await setLevel(page, 2);
    await expect(choice(page, 'Eldritch Invocation 2')).toBeVisible();
    expect(await readOptions(page, 'Eldritch Invocation 1')).toEqual([
      'Pact of the Blade',
      'Armor of Shadows',
      'Agonizing Blast',
    ]);

    await pick(page, 'Eldritch Invocation 1', 'Agonizing Blast');
    expect(await readOptions(page, 'Eldritch Invocation 2')).toEqual([
      'Pact of the Blade',
      'Armor of Shadows',
    ]);

    await setLevel(page, 5);
    expect(await readOptions(page, 'Eldritch Invocation 2')).toEqual([
      'Pact of the Blade',
      'Armor of Shadows',
      'Ascendant Step',
    ]);
  });

  test('shows "No required choices" when no group is visible and the subclass choice from Level 3', async ({
    page,
  }) => {
    await openClass(page, 'ranger', 'Ranger');

    await expect(
      choicesPanel(page).getByText('No required choices for Ranger at level 1.'),
    ).toBeVisible();
    await expect(continueButton(page)).toBeEnabled();

    await setLevel(page, 2);
    await expect(
      choicesPanel(page).getByText('No required choices for Ranger at level 2.'),
    ).toBeVisible();
    await expect(choice(page, "Hunter's Prey")).toHaveCount(0);

    await setLevel(page, 3);
    await expect(subclassSelect(page)).toHaveValue('hunter');
    await expect(choice(page, "Hunter's Prey")).toBeVisible();
    await expect(choicesPanel(page).getByText(/No required choices/)).toHaveCount(0);
    await expect(continueButton(page)).toBeDisabled();
    const hint = await showMissingHint(page);
    await expect(hint).toHaveText("Missing: Hunter's Prey");

    expect(await readOptions(page, "Hunter's Prey")).toEqual(['Colossus Slayer', 'Horde Breaker']);
    await pick(page, "Hunter's Prey", 'Colossus Slayer');
    await expect(continueButton(page)).toBeEnabled();

    await expectFeaturesInOrder(page, ['Deft Explorer', "Hunter's Lore", "Hunter's Prey"]);
  });
});
