import { test, expect } from '@playwright/test';
import { seedAcceptedCookieConsent } from './helpers/cookieConsent.js';

const DRAFT_STORAGE_KEY = 'magpies_hoard_builder_draft_v1';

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
    subclasses: [],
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
    armorClassBase: 16,
  },
  {
    id: 'shield',
    name: 'Shield',
    category: 'shield',
    weightLb: 6,
    costGp: 10,
    summary: '+2 AC while wielded in one hand',
    source: 'srd-2024',
    acBonus: 2,
  },
  {
    id: 'longsword',
    name: 'Longsword',
    category: 'weapon',
    weightLb: 3,
    costGp: 15,
    summary: '1d8 Slashing · Versatile (1d10) · Sap Mastery',
    source: 'srd-2024',
    damageDice: '1d8',
    damageType: 'slashing',
  },
];

const MOCK_USER = {
  id: 'user-rowan-1',
  email: 'rowan@magpies-hoard.test',
  displayName: 'Rowan',
  linkedProviders: [],
  createdAt: '2026-12-14T00:00:00.000Z',
};

test.use({ viewport: { width: 1280, height: 840 } });

test.beforeEach(async ({ page }) => {
  await seedAcceptedCookieConsent(page);
});

test.describe('MH-202 — Save Builder Draft & Auth Gate Preservation (1280×840)', () => {
  test('preserves draft in localStorage when logged out, opens AuthModal, and auto-saves character upon account creation', async ({
    page,
  }) => {
    let isAuthenticated = false;
    let capturedCreateBody: Record<string, unknown> | null = null;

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

    await page.route('**/api/auth/me', async (route) => {
      if (!isAuthenticated) {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'UNAUTHORIZED', message: 'Not signed in' }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_USER),
      });
    });

    await page.route('**/api/auth/register', async (route) => {
      isAuthenticated = true;
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          user: MOCK_USER,
          token: 'mock-jwt-token',
        }),
      });
    });

    await page.route('**/api/characters', async (route) => {
      if (route.request().method() === 'POST') {
        capturedCreateBody = route.request().postDataJSON() as Record<string, unknown>;
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'char-rowan-1',
            userId: MOCK_USER.id,
            name: 'Rowan Halstead',
            level: 1,
            speciesIndex: 'human',
            subspeciesIndex: null,
            classIndex: 'paladin',
            subclassIndex: null,
            backgroundIndex: 'soldier',
            bio: capturedCreateBody.bio ?? {},
            abilityScores: capturedCreateBody.abilityScores ?? [],
            liveState: {
              currentHp: 12,
              tempHp: 0,
              expendedHitDice: 0,
              deathSaveSuccesses: 0,
              deathSaveFailures: 0,
              pp: 0,
              gp: 0,
              sp: 0,
              cp: 0,
            },
            createdAt: '2026-12-14T00:00:00.000Z',
            updatedAt: '2026-12-14T00:00:00.000Z',
          }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    await page.route('**/api/characters/char-rowan-1', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'char-rowan-1',
          userId: MOCK_USER.id,
          name: 'Rowan Halstead',
          level: 1,
          speciesIndex: 'human',
          classIndex: 'paladin',
          backgroundIndex: 'soldier',
          abilityScores: [],
          liveState: {
            currentHp: 12,
            tempHp: 0,
            expendedHitDice: 0,
            deathSaveSuccesses: 0,
            deathSaveFailures: 0,
            pp: 0,
            gp: 0,
            sp: 0,
            cp: 0,
          },
        }),
      });
    });

    // Walk logged-out user through the builder to /builder/summary
    await page.goto('/builder/species');
    await page
      .getByRole('link', { name: /Human/i })
      .or(page.getByRole('button', { name: /Human/i }))
      .first()
      .click();
    await page.getByRole('combobox').first().click();
    await page.getByRole('option', { name: /Perception/i }).click();
    await page
      .getByRole('button', { name: /Continue to Class/i })
      .or(page.getByRole('link', { name: /Continue to Class/i }))
      .first()
      .click();

    await expect(page).toHaveURL(/\/builder\/class$/);
    await page
      .getByRole('link', { name: /Paladin/i })
      .or(page.getByRole('button', { name: /Paladin/i }))
      .first()
      .click();
    await page.getByRole('combobox', { name: /Class Skill Proficiency/i }).click();
    await page.getByRole('option', { name: /Athletics/i }).click();
    await page
      .getByRole('button', { name: /Continue to Background/i })
      .or(page.getByRole('link', { name: /Continue to Background/i }))
      .first()
      .click();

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

    await expect(page).toHaveURL(/\/builder\/abilities$/);
    await page.getByRole('tab', { name: /Standard Array/i }).click();
    for (const [label, score] of [
      ['Strength', '15'],
      ['Dexterity', '14'],
      ['Constitution', '13'],
      ['Intelligence', '12'],
      ['Wisdom', '10'],
      ['Charisma', '8'],
    ] as const) {
      await page.getByRole('combobox', { name: new RegExp(`${label} base score`, 'i') }).click();
      await page.getByRole('option', { name: score, exact: true }).click();
    }
    await page
      .getByRole('button', { name: /Continue to Equipment/i })
      .or(page.getByRole('link', { name: /Continue to Equipment/i }))
      .first()
      .click();

    await expect(page).toHaveURL(/\/builder\/equipment$/);
    await page
      .getByRole('button', { name: /Continue to Summary/i })
      .or(page.getByRole('link', { name: /Continue to Summary/i }))
      .first()
      .click();

    await expect(page).toHaveURL(/\/builder\/summary$/);

    // Click Finish & Open Character Sheet while logged out
    await page
      .getByRole('button', { name: /Finish & Open Character Sheet/i })
      .first()
      .click();

    // Verify AuthModal opens with Sign In / Create Account tabs
    const authDialog = page.getByRole('dialog');
    await expect(authDialog).toBeVisible();
    await expect(authDialog.getByRole('tab', { name: /Sign In/i })).toBeVisible();
    await expect(authDialog.getByRole('tab', { name: /Create Account/i })).toBeVisible();

    // Verify localStorage contains the draft with pendingAutoSave: true and Rowan Halstead
    const storedDraftRaw = await page.evaluate(
      (key) => window.localStorage.getItem(key),
      DRAFT_STORAGE_KEY,
    );
    expect(storedDraftRaw).not.toBeNull();
    const storedDraft = JSON.parse(storedDraftRaw!) as {
      pendingAutoSave?: boolean;
      payload?: { name?: string };
    };
    expect(storedDraft.pendingAutoSave).toBe(true);
    expect(storedDraftRaw).toContain('Rowan Halstead');

    // Switch to Create Account tab and submit valid credentials
    await authDialog.getByRole('tab', { name: /Create Account/i }).click();
    await authDialog.getByLabel(/Display Name/i).fill('Rowan');
    await authDialog.getByLabel(/^Email/i).fill('rowan@magpies-hoard.test');
    await authDialog.getByLabel(/^Password/i).fill('HoardPassword123!');
    await authDialog.getByRole('button', { name: /Create Account/i }).click();

    // Verify POST /api/characters was called automatically with Rowan Halstead
    await expect.poll(() => capturedCreateBody).not.toBeNull();
    expect(capturedCreateBody?.name).toBe('Rowan Halstead');

    // Verify localStorage draft was cleared
    await expect
      .poll(() => page.evaluate((key) => window.localStorage.getItem(key), DRAFT_STORAGE_KEY))
      .toBeNull();

    // Verify navigation to /characters/char-rowan-1 (or /characters)
    await expect(page).toHaveURL(/\/characters(\/char-rowan-1)?$/);
  });
});
