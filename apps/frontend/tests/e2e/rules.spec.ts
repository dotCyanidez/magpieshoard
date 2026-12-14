import { expect, test, type Locator, type Page } from '@playwright/test';
import { seedAcceptedCookieConsent } from './helpers/cookieConsent.js';

/*
 * RED e2e tests for spec 002 — Rules Reference Page (`/rules`, public).
 * Source of truth: specs/002-rules-reference/spec.md ("View — RulesPage.tsx") and the
 * RulesReferenceDto contract. `GET /api/rules/reference` is route-mocked with a fixture that
 * follows FR-R02..FR-R05 (6 chapters, 6 topics, 15 conditions, 12 actions).
 */

const FORBIDDEN_DICE_CONTROL_PATTERN = /roll\s*d\d+|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;

interface MockTopic {
  id: string;
  chapterId: string;
  name: string;
  keyValue: string;
  summary: string;
  details: string[];
  scale?: Array<{ value: string; label: string }>;
}

interface MockCondition {
  id: string;
  name: string;
  summary: string;
  effects: Array<{ label: string; text: string }>;
  howItEnds: string;
}

interface MockAction {
  id: string;
  name: string;
  summary: string;
}

const MOCK_TOPICS: MockTopic[] = [
  {
    id: 'advantage',
    chapterId: 'basics',
    name: 'Advantage',
    keyValue: '2d20',
    summary: 'Use two d20s and keep the higher result. Disadvantage means you keep the lower.',
    details: ['If you have both Advantage and Disadvantage on the same test, they cancel out.'],
  },
  {
    id: 'difficulty-class',
    chapterId: 'basics',
    name: 'Difficulty Class',
    keyValue: 'DC',
    summary: 'The number you need to meet or beat on an ability check or saving throw.',
    details: ['The Game Master sets the DC based on how hard the task is.'],
    scale: [
      { value: '5', label: 'Very easy' },
      { value: '10', label: 'Easy' },
      { value: '15', label: 'Medium' },
      { value: '20', label: 'Hard' },
      { value: '25', label: 'Very hard' },
      { value: '30', label: 'Nearly impossible' },
    ],
  },
  {
    id: 'death-saves',
    chapterId: 'combat',
    name: 'Death saves',
    keyValue: 'DC 10',
    summary: 'At 0 hit points you make a death saving throw at the start of each of your turns.',
    details: ['Three successes and you become stable; three failures and you are dead.'],
  },
  {
    id: 'concentration',
    chapterId: 'spellcasting',
    name: 'Concentration',
    keyValue: 'CON',
    summary: 'Some spells last only as long as you keep your focus on them.',
    details: ['Taking damage forces a Constitution saving throw to keep the spell going.'],
  },
  {
    id: 'cover',
    chapterId: 'combat',
    name: 'Cover',
    keyValue: '+2 / +5',
    summary: 'Obstacles between you and an attacker make you harder to hit.',
    details: [
      'Half cover gives +2 to AC and Dexterity saving throws; three-quarters cover gives +5.',
      'Total cover means you cannot be targeted directly.',
    ],
  },
  {
    id: 'resting',
    chapterId: 'resting',
    name: 'Resting',
    keyValue: '1 h / 8 h',
    summary: 'A Short Rest takes 1 hour; a Long Rest takes 8 hours.',
    details: ['During a Short Rest you can spend Hit Point Dice to heal.'],
  },
];

const MOCK_CONDITIONS: MockCondition[] = [
  {
    id: 'blinded',
    name: 'Blinded',
    summary: "You can't see.",
    effects: [
      { label: 'Sight', text: 'You automatically fail any ability check that requires sight.' },
      {
        label: 'Attacks',
        text: 'Attacks against you have Advantage, and your attacks have Disadvantage.',
      },
    ],
    howItEnds: 'When the effect that blinded you ends.',
  },
  {
    id: 'charmed',
    name: 'Charmed',
    summary: "You are under someone else's magical influence.",
    effects: [
      {
        label: "Can't harm",
        text: "You can't attack the charmer or target it with harmful effects.",
      },
      {
        label: 'Social Advantage',
        text: 'The charmer has Advantage on ability checks to interact with you socially.',
      },
    ],
    howItEnds: 'When the charming effect ends or the charmer harms you.',
  },
  {
    id: 'deafened',
    name: 'Deafened',
    summary: "You can't hear.",
    effects: [
      { label: 'Hearing', text: 'You automatically fail any ability check that requires hearing.' },
    ],
    howItEnds: 'When the effect that deafened you ends.',
  },
  {
    id: 'exhaustion',
    name: 'Exhaustion',
    summary: 'Fatigue that builds up in levels.',
    effects: [
      { label: 'D20 Tests', text: 'Each d20 Test is reduced by 2 times your Exhaustion level.' },
      { label: 'Speed', text: 'Your Speed is reduced by 5 feet times your Exhaustion level.' },
    ],
    howItEnds: 'Finishing a Long Rest removes 1 Exhaustion level.',
  },
  {
    id: 'frightened',
    name: 'Frightened',
    summary: 'Something terrifies you.',
    effects: [
      {
        label: 'Checks and attacks',
        text: 'You have Disadvantage while the source of fear is within line of sight.',
      },
      { label: "Can't approach", text: "You can't willingly move closer to the source of fear." },
    ],
    howItEnds: 'When the effect that frightened you ends.',
  },
  {
    id: 'grappled',
    name: 'Grappled',
    summary: 'Something is holding on to you.',
    effects: [
      { label: 'Speed 0', text: "Your Speed is 0 and can't increase." },
      {
        label: 'Attacks',
        text: 'You have Disadvantage on attacks against any target other than the grappler.',
      },
      {
        label: 'Movable',
        text: 'The grappler can drag or carry you, but every foot costs it 1 extra foot.',
      },
      {
        label: 'Escape',
        text: 'Use an action to make a Strength or Dexterity check against the escape DC.',
      },
    ],
    howItEnds: 'The grappler is Incapacitated, or you are moved out of its reach.',
  },
  {
    id: 'incapacitated',
    name: 'Incapacitated',
    summary: "You can't take actions.",
    effects: [
      { label: 'Inactive', text: "You can't take any action, Bonus Action, or Reaction." },
      { label: 'Speechless', text: "You can't speak." },
    ],
    howItEnds: 'When the effect that incapacitated you ends.',
  },
  {
    id: 'invisible',
    name: 'Invisible',
    summary: "You can't be seen.",
    effects: [
      {
        label: 'Concealed',
        text: "You aren't affected by any effect that requires its target to be seen.",
      },
      {
        label: 'Attacks',
        text: 'Attacks against you have Disadvantage, and your attacks have Advantage.',
      },
    ],
    howItEnds: 'When the effect ends, or when you attack or cast a spell.',
  },
  {
    id: 'paralyzed',
    name: 'Paralyzed',
    summary: 'You are frozen in place.',
    effects: [
      { label: 'Incapacitated', text: 'You have the Incapacitated condition.' },
      {
        label: 'Automatic critical',
        text: 'Any attack that hits you is a Critical Hit if the attacker is within 5 feet.',
      },
    ],
    howItEnds: 'When the effect that paralyzed you ends.',
  },
  {
    id: 'petrified',
    name: 'Petrified',
    summary: 'You are turned to stone.',
    effects: [
      {
        label: 'Turned to stone',
        text: 'You and your nonmagical gear become a solid inanimate substance.',
      },
      { label: 'Resistance', text: 'You have Resistance to all damage.' },
    ],
    howItEnds: 'When the effect that petrified you ends.',
  },
  {
    id: 'poisoned',
    name: 'Poisoned',
    summary: 'Toxins weaken you.',
    effects: [
      {
        label: 'Checks and attacks',
        text: 'You have Disadvantage on attacks and ability checks.',
      },
    ],
    howItEnds: 'When the poison wears off or is cured.',
  },
  {
    id: 'prone',
    name: 'Prone',
    summary: 'You are lying on the ground.',
    effects: [
      {
        label: 'Movement',
        text: 'Your only movement option is to crawl unless you stand up first.',
      },
    ],
    howItEnds: 'You get back on your feet by spending half your Speed.',
  },
  {
    id: 'restrained',
    name: 'Restrained',
    summary: 'You are held fast.',
    effects: [
      { label: 'Speed 0', text: "Your Speed is 0 and can't increase." },
      { label: 'Saves', text: 'You have Disadvantage on Dexterity saving throws.' },
    ],
    howItEnds: 'When the effect restraining you ends, or you break free.',
  },
  {
    id: 'stunned',
    name: 'Stunned',
    summary: 'You are reeling and can barely act.',
    effects: [
      { label: 'Incapacitated', text: 'You have the Incapacitated condition.' },
      { label: 'Saves', text: 'You automatically fail Strength and Dexterity saving throws.' },
    ],
    howItEnds: 'At the end of the effect that stunned you.',
  },
  {
    id: 'unconscious',
    name: 'Unconscious',
    summary: 'You are knocked out.',
    effects: [
      {
        label: 'Inert',
        text: "You have the Incapacitated and Prone conditions and drop whatever you're holding.",
      },
    ],
    howItEnds: 'When you regain hit points or someone wakes you.',
  },
];

const MOCK_ACTIONS: MockAction[] = [
  { id: 'attack', name: 'Attack', summary: 'Make one attack with a weapon or an Unarmed Strike.' },
  { id: 'dash', name: 'Dash', summary: 'Gain extra movement equal to your Speed for this turn.' },
  {
    id: 'disengage',
    name: 'Disengage',
    summary: "Your movement doesn't provoke Opportunity Attacks for the rest of the turn.",
  },
  {
    id: 'dodge',
    name: 'Dodge',
    summary: 'Until your next turn, attacks against you have Disadvantage.',
  },
  { id: 'help', name: 'Help', summary: 'Give an ally Advantage on their next ability check.' },
  { id: 'hide', name: 'Hide', summary: 'Make a Dexterity (Stealth) check to become hidden.' },
  {
    id: 'influence',
    name: 'Influence',
    summary: "Make a Charisma or Wisdom check to change a creature's attitude.",
  },
  {
    id: 'magic',
    name: 'Magic',
    summary: 'Cast a spell, use a magic item, or use a magical feature.',
  },
  {
    id: 'ready',
    name: 'Ready',
    summary: 'Prepare an action to take as a Reaction when a trigger you choose occurs.',
  },
  { id: 'search', name: 'Search', summary: 'Make a Wisdom check to notice something hidden.' },
  {
    id: 'study',
    name: 'Study',
    summary: 'Make an Intelligence check to work out or recall information.',
  },
  { id: 'utilize', name: 'Utilize', summary: 'Use a nonmagical object.' },
];

const MOCK_RULES_REFERENCE = {
  source: 'srd-2024',
  chapters: [
    { id: 'conditions', name: 'Conditions' },
    { id: 'actions', name: 'Actions' },
    { id: 'combat', name: 'Combat' },
    { id: 'resting', name: 'Resting' },
    { id: 'spellcasting', name: 'Spellcasting' },
    { id: 'basics', name: 'The basics' },
  ],
  topics: MOCK_TOPICS,
  conditions: MOCK_CONDITIONS,
  actions: MOCK_ACTIONS,
};

// Exact copy from spec 002 ("View — RulesPage.tsx")
const SUBTITLE =
  'D&D 5e (2024) rules in plain English. You roll the dice — we explain the numbers.';
const BADGE = 'SRD 5.2 · CC-BY-4.0';
const SEARCH_LABEL = 'Search the rules';
const SEARCH_PLACEHOLDER = 'Search the rules — e.g. grappled, short rest, advantage';
const NOTE_CARD_TITLE = 'Your dice, your table.';
const CHAPTER_BUTTON_NAMES = [
  'Quick reference',
  'Conditions',
  'Actions',
  'Combat',
  'Resting',
  'Spellcasting',
  'The basics',
] as const;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function exactAnyOf(names: string[]): RegExp {
  return new RegExp(`^(${names.map(escapeRegExp).join('|')})$`);
}

const TOPIC_HEADING_PATTERN = exactAnyOf(MOCK_TOPICS.map((topic) => topic.name));
const ACTION_HEADING_PATTERN = exactAnyOf(MOCK_ACTIONS.map((action) => action.name));

async function mockRulesApi(page: Page): Promise<void> {
  // Signed-out visitor: the page is public.
  await page.route('**/api/auth/me', async (route) => {
    await route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Not authenticated' }),
    });
  });

  await page.route('**/api/rules/reference', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_RULES_REFERENCE),
    });
  });
}

function searchBox(page: Page): Locator {
  return page.getByRole('searchbox', { name: SEARCH_LABEL });
}

function chaptersNav(page: Page): Locator {
  return page.getByRole('navigation', { name: 'Rules chapters' });
}

function chapterButton(page: Page, name: string): Locator {
  return chaptersNav(page).getByRole('button', { name: new RegExp(`^${escapeRegExp(name)}`) });
}

/** Topic cards: `<article>`s whose `<h3>` is one of the fixture topic names. */
function topicArticles(page: Page): Locator {
  return page
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { level: 3, name: TOPIC_HEADING_PATTERN }) });
}

function topicArticle(page: Page, name: string): Locator {
  return page
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { level: 3, name, exact: true }) });
}

function conditionsGroup(page: Page): Locator {
  return page.getByRole('group', { name: 'Conditions' });
}

function conditionButtons(page: Page): Locator {
  return conditionsGroup(page).getByRole('button');
}

function conditionButton(page: Page, name: string): Locator {
  return conditionsGroup(page).getByRole('button', { name, exact: true });
}

function actionHeadings(page: Page): Locator {
  return page.getByRole('heading', { level: 4, name: ACTION_HEADING_PATTERN });
}

function quickReferenceHeading(page: Page): Locator {
  return page.getByRole('heading', { level: 2, name: 'Quick reference', exact: true });
}

function conditionsHeading(page: Page): Locator {
  return page.getByRole('heading', { level: 2, name: /^What['’]s happening to me\?$/ });
}

function actionsHeading(page: Page): Locator {
  return page.getByRole('heading', { level: 2, name: 'Actions', exact: true });
}

function conditionsEyebrow(page: Page, count: number): Locator {
  return page.getByText(new RegExp(`^CONDITIONS\\s*·\\s*${count}$`, 'i'));
}

function actionsEyebrow(page: Page, count: number): Locator {
  const noun = count === 1 ? 'ACTION' : 'ACTIONS';
  return page.getByText(new RegExp(`^ON YOUR TURN\\s*·\\s*${count} ${noun}$`, 'i'));
}

async function gotoRules(page: Page): Promise<void> {
  await page.goto('/rules');
  await expect(page.getByRole('heading', { level: 1, name: 'Rules', exact: true })).toBeVisible();
  await expect(conditionButtons(page)).toHaveCount(MOCK_CONDITIONS.length);
}

async function expectFullReference(page: Page): Promise<void> {
  await expect(quickReferenceHeading(page)).toBeVisible();
  await expect(topicArticles(page)).toHaveCount(MOCK_TOPICS.length);
  await expect(conditionsHeading(page)).toBeVisible();
  await expect(conditionButtons(page)).toHaveCount(MOCK_CONDITIONS.length);
  await expect(conditionsEyebrow(page, MOCK_CONDITIONS.length)).toBeVisible();
  await expect(actionsHeading(page)).toBeVisible();
  await expect(actionHeadings(page)).toHaveCount(MOCK_ACTIONS.length);
  await expect(actionsEyebrow(page, MOCK_ACTIONS.length)).toBeVisible();
}

test.use({ viewport: { width: 1280, height: 840 } });

test.beforeEach(async ({ page }) => {
  await seedAcceptedCookieConsent(page);
});

test.describe('Spec 002 — Rules Reference Page (/rules, 1280×840)', () => {
  test.beforeEach(async ({ page }) => {
    await mockRulesApi(page);
  });

  test('the Rules link in the global navigation opens /rules and becomes the active link', async ({
    page,
  }) => {
    await page.goto('/');

    const primaryNav = page.getByRole('navigation', { name: 'Primary navigation' });
    const rulesLink = primaryNav.getByRole('link', { name: 'Rules', exact: true });
    await expect(rulesLink).toBeVisible();
    await rulesLink.click();

    await expect(page).toHaveURL(/\/rules$/);
    await expect(rulesLink).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('heading', { level: 1, name: 'Rules', exact: true })).toBeVisible();
  });

  test('renders the header, search, popular searches and chapter sidebar from the spec', async ({
    page,
  }) => {
    await gotoRules(page);

    await expect(page.getByText(/^THE TABLE COMPANION$/i)).toBeVisible();
    await expect(page.getByText(SUBTITLE, { exact: true })).toBeVisible();
    await expect(page.getByText(BADGE, { exact: true })).toBeVisible();

    const search = searchBox(page);
    await expect(search).toBeVisible();
    await expect(search).toHaveAttribute('placeholder', SEARCH_PLACEHOLDER);
    await expect(search).toHaveValue('');

    await expect(page.getByText('Popular:', { exact: true })).toBeVisible();
    for (const popular of ['Opportunity Attack', 'Short Rest', 'Concentration']) {
      await expect(page.getByRole('button', { name: popular, exact: true })).toBeVisible();
    }

    await expect(chaptersNav(page)).toBeVisible();
    for (const name of CHAPTER_BUTTON_NAMES) {
      await expect(chapterButton(page, name)).toBeVisible();
    }
    await expect(chapterButton(page, 'Quick reference')).toHaveAttribute('aria-pressed', 'true');
    await expect(chapterButton(page, 'Actions')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByText(NOTE_CARD_TITLE, { exact: true })).toBeVisible();
  });

  test('shows 6 topic cards, 15 condition buttons and 12 actions with their eyebrow counts', async ({
    page,
  }) => {
    await gotoRules(page);

    await expectFullReference(page);

    for (const topic of MOCK_TOPICS) {
      const article = topicArticle(page, topic.name);
      await expect(article).toHaveCount(1);
      await expect(article.getByText(topic.keyValue, { exact: true })).toBeVisible();
      await expect(article.getByRole('button', { name: 'Read the rule' })).toBeVisible();
    }
    for (const condition of MOCK_CONDITIONS) {
      await expect(conditionButton(page, condition.name)).toBeVisible();
    }
    for (const action of MOCK_ACTIONS) {
      await expect(
        page.getByRole('heading', { level: 4, name: action.name, exact: true }),
      ).toBeVisible();
      await expect(page.getByText(action.summary, { exact: true })).toBeVisible();
    }
  });

  test('searching "grappled" leaves the Grappled condition detail and hides the Actions section', async ({
    page,
  }) => {
    await gotoRules(page);

    await searchBox(page).fill('grappled');

    await expect(conditionButtons(page)).toHaveCount(1);
    await expect(conditionButton(page, 'Grappled')).toHaveAttribute('aria-pressed', 'true');
    await expect(conditionsEyebrow(page, 1)).toBeVisible();
    await expect(
      page.getByRole('heading', { level: 3, name: 'Grappled', exact: true }),
    ).toBeVisible();
    await expect(page.getByText(/How it ends:/)).toBeVisible();
    await expect(page.getByText(/moved out of its reach/)).toBeVisible();
    await expect(page.getByText(/every foot costs it 1 extra foot/)).toBeVisible();

    await expect(actionsHeading(page)).toHaveCount(0);
    await expect(actionHeadings(page)).toHaveCount(0);
    await expect(quickReferenceHeading(page)).toHaveCount(0);
    await expect(topicArticles(page)).toHaveCount(0);
  });

  test('a popular search button fills the search box', async ({ page }) => {
    await gotoRules(page);

    await page.getByRole('button', { name: 'Short Rest', exact: true }).click();

    await expect(searchBox(page)).toHaveValue('Short Rest');
    await expect(topicArticle(page, 'Resting')).toBeVisible();
    await expect(topicArticles(page)).toHaveCount(1);
  });

  test('shows the actions eyebrow in the singular when one action matches', async ({ page }) => {
    await gotoRules(page);

    await searchBox(page).fill('utilize');

    await expect(actionHeadings(page)).toHaveCount(1);
    await expect(actionsEyebrow(page, 1)).toBeVisible();
  });

  test('a search with no match shows the empty state and Clear search restores everything', async ({
    page,
  }) => {
    await gotoRules(page);

    await searchBox(page).fill('xyzzy');

    const emptyState = page.getByRole('region', { name: 'No matching rules' });
    await expect(emptyState).toBeVisible();
    await expect(emptyState.getByText(/No rules match ["“]xyzzy["”]/)).toBeVisible();
    await expect(topicArticles(page)).toHaveCount(0);
    await expect(conditionsGroup(page)).toHaveCount(0);
    await expect(actionHeadings(page)).toHaveCount(0);

    await emptyState.getByRole('button', { name: 'Clear search' }).click();

    await expect(searchBox(page)).toHaveValue('');
    await expect(emptyState).toHaveCount(0);
    await expectFullReference(page);
  });

  test('the Actions chapter shows only the actions section; Quick reference shows everything again', async ({
    page,
  }) => {
    await gotoRules(page);

    await chapterButton(page, 'Actions').click();

    await expect(chapterButton(page, 'Actions')).toHaveAttribute('aria-pressed', 'true');
    await expect(chapterButton(page, 'Quick reference')).toHaveAttribute('aria-pressed', 'false');
    await expect(actionsHeading(page)).toBeVisible();
    await expect(actionHeadings(page)).toHaveCount(MOCK_ACTIONS.length);
    await expect(actionsEyebrow(page, MOCK_ACTIONS.length)).toBeVisible();
    await expect(topicArticles(page)).toHaveCount(0);
    await expect(conditionsGroup(page)).toHaveCount(0);
    await expect(conditionsHeading(page)).toHaveCount(0);

    await chapterButton(page, 'Quick reference').click();

    await expect(chapterButton(page, 'Quick reference')).toHaveAttribute('aria-pressed', 'true');
    await expectFullReference(page);
  });

  test('clicking a condition shows its effects and how it ends; Collapse/Expand toggles the detail', async ({
    page,
  }) => {
    await gotoRules(page);

    // The first condition is selected by default.
    await expect(conditionButton(page, 'Blinded')).toHaveAttribute('aria-pressed', 'true');

    await conditionButton(page, 'Prone').click();

    await expect(conditionButton(page, 'Prone')).toHaveAttribute('aria-pressed', 'true');
    await expect(conditionButton(page, 'Blinded')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByRole('heading', { level: 3, name: 'Prone', exact: true })).toBeVisible();
    await expect(page.getByText(/only movement option is to crawl/)).toBeVisible();
    await expect(page.getByText(/How it ends:/)).toBeVisible();
    await expect(page.getByText(/get back on your feet by spending half your Speed/)).toBeVisible();

    const collapse = page.getByRole('button', { name: /^Collapse/ });
    await expect(collapse).toHaveAttribute('aria-expanded', 'true');
    await collapse.click();

    const expand = page.getByRole('button', { name: /^Expand/ });
    await expect(expand).toHaveAttribute('aria-expanded', 'false');
    await expand.click();
    await expect(page.getByRole('button', { name: /^Collapse/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  test('Read the rule expands a topic card to Hide details (aria-expanded) and back', async ({
    page,
  }) => {
    await gotoRules(page);

    const cover = topicArticle(page, 'Cover');
    const readTheRule = cover.getByRole('button', { name: 'Read the rule' });
    await expect(readTheRule).toHaveAttribute('aria-expanded', 'false');
    await expect(
      cover.getByText('Total cover means you cannot be targeted directly.'),
    ).toBeHidden();

    await readTheRule.click();

    const hideDetails = cover.getByRole('button', { name: 'Hide details' });
    await expect(hideDetails).toHaveAttribute('aria-expanded', 'true');
    await expect(
      cover.getByText('Total cover means you cannot be targeted directly.'),
    ).toBeVisible();

    await hideDetails.click();

    await expect(cover.getByRole('button', { name: 'Read the rule' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  test('never offers to roll dice — no button or link mentions rolling', async ({ page }) => {
    await gotoRules(page);
    await expectFullReference(page);

    await expect(page.getByRole('button', { name: /roll/i })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /roll/i })).toHaveCount(0);

    const interactiveTexts = await page
      .locator('button, a, [role="button"], input[type="button"], input[type="submit"]')
      .allTextContents();
    expect(interactiveTexts.filter((text) => FORBIDDEN_DICE_CONTROL_PATTERN.test(text))).toEqual(
      [],
    );
  });
});

test.describe('Spec 002 — Rules Reference Page loading and error states', () => {
  test('shows Loading rules… while the reference is being fetched', async ({ page }) => {
    let releaseResponse: () => void = () => undefined;
    const responseGate = new Promise<void>((resolve) => {
      releaseResponse = resolve;
    });

    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({ status: 401, contentType: 'application/json', body: '{}' });
    });
    await page.route('**/api/rules/reference', async (route) => {
      await responseGate;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_RULES_REFERENCE),
      });
    });

    await page.goto('/rules');
    await expect(page.getByText('Loading rules…')).toBeVisible();

    releaseResponse();

    await expect(conditionButtons(page)).toHaveCount(MOCK_CONDITIONS.length);
    await expect(page.getByText('Loading rules…')).toHaveCount(0);
  });

  test('shows the error in an alert with a Retry button that reloads the reference', async ({
    page,
  }) => {
    let shouldFail = true;

    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({ status: 401, contentType: 'application/json', body: '{}' });
    });
    await page.route('**/api/rules/reference', async (route) => {
      if (shouldFail) {
        await route.fulfill({
          status: 500,
          contentType: 'text/plain',
          body: 'Rules service unavailable',
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_RULES_REFERENCE),
      });
    });

    await page.goto('/rules');

    const alert = page.getByRole('alert').filter({ hasText: 'Rules service unavailable' });
    await expect(alert).toBeVisible();

    shouldFail = false;
    await page.getByRole('button', { name: 'Retry' }).click();

    await expect(conditionButtons(page)).toHaveCount(MOCK_CONDITIONS.length);
    await expect(alert).toHaveCount(0);
  });
});
