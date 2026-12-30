import { expect, test, type Page } from '@playwright/test';
import { seedAcceptedCookieConsent } from './helpers/cookieConsent.js';

const FORBIDDEN_DICE_CONTROL_PATTERN = /roll\s*d\d+|roll\s*dice|digital\s*dice|auto[-\s]?roll/i;
const ROWAN_ID = '00000000-0000-4000-8000-000000000001';

const DEMO_USER = {
  id: '00000000-0000-4000-8000-0000000000aa',
  email: 'rowan.demo@magpieshoard.local',
  displayName: 'Rowan Demo',
  linkedProviders: [],
  createdAt: '2026-12-12T08:00:00.000Z',
};

const MOCK_SPECIES = [
  {
    id: 'human',
    name: 'Human',
    source: 'srd-2024',
    speedFt: 30,
    size: 'Medium',
    lore: 'Found throughout the multiverse, humans are versatile and determined.',
    artworkKey: 'species-human',
    features: [
      {
        id: 'human-resourceful',
        name: 'Resourceful',
        summary: 'Gain Heroic Inspiration after finishing a Long Rest.',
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
    spellcastingAbility: 'CHA',
    spellSlotRecovery: 'long_rest',
    unarmoredDefenseAbility: null,
    lore: 'Oath-bound champions of radiant conviction.',
    artworkKey: 'class-paladin',
    features: [
      {
        id: 'paladin-lay-on-hands',
        name: 'Lay on Hands',
        summary: 'Restore Hit Points as a Bonus Action from your healing pool.',
        description:
          'You have a pool of healing power equal to 5 x Paladin level that replenishes on a Long Rest.',
        levelRequired: 1,
        recharge: 'long_rest',
        maxUses: 1,
      },
      {
        id: 'paladin-channel-divinity',
        name: 'Channel Divinity',
        summary: 'Channel divine energy; recharges on a Short Rest.',
        description: 'Channel divine energy for Divine Sense and Sacred Oath powers.',
        levelRequired: 3,
        recharge: 'short_rest',
        maxUses: 2,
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
    originLore: 'Battle is in your blood.',
    features: [
      {
        id: 'soldier-savage-attacker',
        name: 'Savage Attacker',
        summary: 'Roll weapon damage dice twice once per turn and choose either result.',
        description: 'Once per turn when you hit with a weapon, use either physical damage total.',
      },
    ],
    abilityBonusOptions: ['STR', 'DEX', 'CON'],
    skillProficiencies: ['athletics', 'intimidation'],
    choices: [],
  },
];

const MOCK_SPELLS = [
  {
    id: 'bless',
    name: 'Bless',
    level: 1,
    school: 'Enchantment',
    castingTime: '1 Action',
    range: '30 feet',
    duration: 'Concentration, up to 1 minute',
    components: 'V, S, M',
    classIds: ['paladin', 'cleric'],
    description: 'Up to three creatures add 1d4 to attack rolls and saving throws.',
    source: 'srd-2024',
  },
  {
    id: 'cure-wounds',
    name: 'Cure Wounds',
    level: 1,
    school: 'Abjuration',
    castingTime: '1 Action',
    range: 'Touch',
    duration: 'Instantaneous',
    components: 'V, S',
    classIds: ['paladin', 'cleric'],
    description: 'A creature you touch regains Hit Points.',
    source: 'srd-2024',
  },
  {
    id: 'divine-smite',
    name: 'Divine Smite',
    level: 1,
    school: 'Evocation',
    castingTime: 'Bonus Action',
    range: 'Self',
    duration: 'Instantaneous',
    components: 'V',
    classIds: ['paladin'],
    description: 'Deal extra Radiant damage after hitting with a melee weapon.',
    source: 'srd-2024',
  },
  {
    id: 'aid',
    name: 'Aid',
    level: 2,
    school: 'Abjuration',
    castingTime: '1 Action',
    range: '30 feet',
    duration: '8 hours',
    components: 'V, S, M',
    classIds: ['paladin', 'cleric'],
    description: 'Bolster up to three allies with extra maximum Hit Points.',
    source: 'srd-2024',
  },
];

const MOCK_ITEMS = [
  {
    id: 'torch',
    name: 'Torch',
    category: 'gear',
    source: 'srd-2024',
    weightLb: 1,
    properties: {
      tooltip: 'Burns for 1 hour, shedding Bright Light in a 20-foot radius.',
    },
  },
];

function createRowanState() {
  return {
    id: ROWAN_ID,
    userId: DEMO_USER.id,
    name: 'Rowan Halstead',
    speciesId: 'human',
    classId: 'paladin',
    level: 1,
    backgroundId: 'soldier',
    choices: {
      speciesChoices: { 'human-skill': ['perception'] },
      classChoices: { 'paladin-skill': ['persuasion'] },
      backgroundChoices: { 'soldier-ability-bonus': ['str-2-con-1'] },
      subclassId: null,
    },
    abilityScores: {
      STR: { base: 15, bonus: 2, otherModifier: 0, overrideScore: null },
      DEX: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
      CON: { base: 14, bonus: 1, otherModifier: 0, overrideScore: null },
      INT: { base: 8, bonus: 0, otherModifier: 0, overrideScore: null },
      WIS: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
      CHA: { base: 14, bonus: 0, otherModifier: 0, overrideScore: null },
    },
    story: {
      useAlignment: false,
      alignment: null,
      hair: 'Dark brown',
      skin: 'Weathered tan',
      eyes: 'Hazel',
      height: '5\'11"',
      age: '26',
      gender: 'Male',
      backstory:
        'A former garrison sentinel who swore an oath to protect travelers along the misty trade roads.',
    },
    equipment: [
      {
        itemId: 'chain-mail',
        name: 'Chain Mail',
        quantity: 1,
        equipped: true,
        category: 'armor',
        weightLb: 55,
      },
      {
        itemId: 'shield',
        name: 'Shield',
        quantity: 1,
        equipped: true,
        category: 'shield',
        weightLb: 6,
      },
      {
        itemId: 'longsword',
        name: 'Longsword',
        quantity: 1,
        equipped: true,
        category: 'weapon',
        weightLb: 3,
      },
      {
        itemId: 'explorers-pack',
        name: "Explorer's Pack",
        quantity: 1,
        equipped: false,
        category: 'pack',
        weightLb: 10,
      },
    ],
    spells: {
      knownSpellIds: ['bless', 'cure-wounds'],
      preparedSpellIds: ['bless', 'cure-wounds'],
    },
    creatures: [
      {
        monsterId: 'riding-horse',
        name: 'Riding Horse',
        role: 'companion',
        size: 'Large',
        creatureType: 'Beast',
        armorClass: 11,
        hitPoints: 13,
        speed: '60 ft.',
        challengeRating: '1/4',
        isFavorite: false,
        summary: 'A trained road mount capable of carrying a knight across long distances.',
        actions: [
          {
            name: 'Hooves',
            description:
              'Melee Attack: +5 to hit, reach 5 ft. Hit: 7 (1d8 + 3) Bludgeoning damage.',
          },
        ],
      },
    ],
    liveState: {
      currentHp: 12,
      tempHp: 0,
      expendedHitDice: 0,
      deathSaves: { successes: 0, failures: 0 },
      expendedSpellSlots: { '1': 0 },
      expendedFeatures: {},
      savingThrowProficiencyOverrides: {} as Record<string, boolean | string>,
      skillProficiencyOverrides: {} as Record<string, string>,
      currency: { pp: 0, gp: 23, sp: 4, cp: 8 },
      creatureFavorites: { 'riding-horse': false } as Record<string, boolean>,
    },
    derived: {
      proficiencyBonus: 2,
      maxHp: 12,
      armorClass: 18,
      initiative: 0,
      speedFt: 30,
      totalWeightLb: 74,
      abilities: {
        STR: { totalScore: 17, modifier: 3 },
        DEX: { totalScore: 10, modifier: 0 },
        CON: { totalScore: 15, modifier: 2 },
        INT: { totalScore: 8, modifier: -1 },
        WIS: { totalScore: 10, modifier: 0 },
        CHA: { totalScore: 14, modifier: 2 },
      },
      savingThrows: {
        STR: { bonus: 3, proficient: false },
        DEX: { bonus: 0, proficient: false },
        CON: { bonus: 2, proficient: false },
        INT: { bonus: -1, proficient: false },
        WIS: { bonus: 2, proficient: true },
        CHA: { bonus: 4, proficient: true },
      },
      skills: {
        acrobatics: { bonus: 0, proficient: false, expertise: false, ability: 'DEX' },
        animal_handling: { bonus: 0, proficient: false, expertise: false, ability: 'WIS' },
        arcana: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
        athletics: { bonus: 5, proficient: true, expertise: false, ability: 'STR' },
        deception: { bonus: 2, proficient: false, expertise: false, ability: 'CHA' },
        history: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
        insight: { bonus: 0, proficient: false, expertise: false, ability: 'WIS' },
        intimidation: { bonus: 4, proficient: true, expertise: false, ability: 'CHA' },
        investigation: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
        medicine: { bonus: 0, proficient: false, expertise: false, ability: 'WIS' },
        nature: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
        perception: { bonus: 2, proficient: true, expertise: false, ability: 'WIS' },
        performance: { bonus: 2, proficient: false, expertise: false, ability: 'CHA' },
        persuasion: { bonus: 4, proficient: true, expertise: false, ability: 'CHA' },
        religion: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
        sleight_of_hand: { bonus: 0, proficient: false, expertise: false, ability: 'DEX' },
        stealth: { bonus: 0, proficient: false, expertise: false, ability: 'DEX' },
        survival: { bonus: 0, proficient: false, expertise: false, ability: 'WIS' },
      },
      passiveSenses: {
        perception: 12,
        investigation: 9,
        insight: 10,
      },
      spellSaveDc: 12,
      spellAttackBonus: 4,
      spellSlotsMax: { '1': 2 } as Record<string, number>,
    },
    createdAt: '2026-12-12T08:00:00.000Z',
    updatedAt: '2026-12-12T10:00:00.000Z',
  };
}

function computeTierBonus(pb: number, level: string): number {
  if (level === 'half') return Math.floor(pb / 2);
  if (level === 'proficient') return pb;
  if (level === 'expertise') return pb * 2;
  return 0;
}

function recomputeDerived(char: ReturnType<typeof createRowanState>) {
  const pb = Math.ceil(char.level / 4) + 1;
  const maxHp = 10 + 2 + (char.level - 1) * (6 + 2);
  char.derived.proficiencyBonus = pb;
  char.derived.maxHp = maxHp;
  char.derived.spellSlotsMax = char.level >= 5 ? { '1': 4, '2': 2 } : { '1': 2 };

  const baseProfs = new Set(['WIS', 'CHA']);
  for (const key of ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'] as const) {
    const override = char.liveState.savingThrowProficiencyOverrides[key];
    const level =
      override === undefined
        ? baseProfs.has(key)
          ? 'proficient'
          : 'none'
        : typeof override === 'boolean'
          ? override
            ? 'proficient'
            : 'none'
          : override;
    const mod = char.derived.abilities[key].modifier;
    const savingThrowsMap = char.derived.savingThrows as Record<
      string,
      {
        bonus: number;
        proficient: boolean;
        halfProficient?: boolean;
        expertise?: boolean;
        proficiencyLevel?: string;
      }
    >;
    savingThrowsMap[key] = {
      proficient: level === 'proficient' || level === 'expertise',
      halfProficient: level === 'half',
      expertise: level === 'expertise',
      proficiencyLevel: level,
      bonus: mod + computeTierBonus(pb, level),
    };
  }

  const baseSkillProfs = new Set(['athletics', 'intimidation', 'perception', 'persuasion']);
  const skillsMap = char.derived.skills as Record<
    string,
    {
      bonus: number;
      proficient: boolean;
      halfProficient?: boolean;
      expertise: boolean;
      proficiencyLevel?: string;
      ability: 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA';
    }
  >;
  for (const [skillId, existingSkill] of Object.entries(skillsMap)) {
    const override = char.liveState.skillProficiencyOverrides[skillId];
    const level = override ?? (baseSkillProfs.has(skillId) ? 'proficient' : 'none');
    const mod = char.derived.abilities[existingSkill.ability].modifier;
    skillsMap[skillId] = {
      ...existingSkill,
      proficient: level === 'proficient' || level === 'expertise',
      halfProficient: level === 'half',
      expertise: level === 'expertise',
      proficiencyLevel: level,
      bonus: mod + computeTierBonus(pb, level),
    };
  }

  char.derived.passiveSenses = {
    perception: 10 + skillsMap.perception.bonus,
    investigation: 10 + skillsMap.investigation.bonus,
    insight: 10 + skillsMap.insight.bonus,
  };
}

async function setupStatefulSheetRoutes(
  page: Page,
  initialState = createRowanState(),
): Promise<ReturnType<typeof createRowanState>> {
  const state = initialState;

  await page.route('**/api/auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(DEMO_USER),
    });
  });

  await page.route('**/api/rules/species', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_SPECIES),
    });
  });

  await page.route('**/api/rules/classes', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_CLASSES),
    });
  });

  await page.route('**/api/rules/backgrounds', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_BACKGROUNDS),
    });
  });

  await page.route('**/api/rules/spells**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_SPELLS),
    });
  });

  await page.route('**/api/rules/items**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_ITEMS),
    });
  });

  await page.route(`**/api/characters/${ROWAN_ID}`, async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(state),
      });
      return;
    }
    await route.continue();
  });

  await page.route(`**/api/characters/${ROWAN_ID}/live-state`, async (route) => {
    if (route.request().method() === 'PATCH') {
      const body = route.request().postDataJSON() as Record<string, unknown>;
      if (typeof body.level === 'number') {
        state.level = body.level;
      }
      if (Array.isArray(body.equipment)) {
        state.equipment = body.equipment as typeof state.equipment;
      }
      if (body.spells && typeof body.spells === 'object') {
        const sp = body.spells as { knownSpellIds?: string[]; preparedSpellIds?: string[] };
        state.spells = {
          knownSpellIds: sp.knownSpellIds ?? state.spells.knownSpellIds,
          preparedSpellIds: sp.preparedSpellIds ?? state.spells.preparedSpellIds,
        };
      }
      if (body.liveState && typeof body.liveState === 'object') {
        const ls = body.liveState as Record<string, unknown>;
        if (typeof ls.currentHp === 'number') {
          state.liveState.currentHp = Math.max(0, Math.min(state.derived.maxHp, ls.currentHp));
          if (state.liveState.currentHp > 0) {
            state.liveState.deathSaves = { successes: 0, failures: 0 };
          }
        }
        if (typeof ls.tempHp === 'number') {
          state.liveState.tempHp = Math.max(0, ls.tempHp);
        }
        if (ls.deathSaves && typeof ls.deathSaves === 'object') {
          state.liveState.deathSaves = {
            ...state.liveState.deathSaves,
            ...(ls.deathSaves as { successes?: number; failures?: number }),
          };
        }
        if (
          ls.savingThrowProficiencyOverrides &&
          typeof ls.savingThrowProficiencyOverrides === 'object'
        ) {
          state.liveState.savingThrowProficiencyOverrides = {
            ...state.liveState.savingThrowProficiencyOverrides,
            ...(ls.savingThrowProficiencyOverrides as Record<string, boolean | string>),
          };
        }
        if (ls.skillProficiencyOverrides && typeof ls.skillProficiencyOverrides === 'object') {
          state.liveState.skillProficiencyOverrides = {
            ...state.liveState.skillProficiencyOverrides,
            ...(ls.skillProficiencyOverrides as Record<string, string>),
          };
        }
        if (ls.expendedSpellSlots && typeof ls.expendedSpellSlots === 'object') {
          state.liveState.expendedSpellSlots = {
            ...state.liveState.expendedSpellSlots,
            ...(ls.expendedSpellSlots as Record<string, number>),
          };
        }
        if (ls.expendedFeatures && typeof ls.expendedFeatures === 'object') {
          state.liveState.expendedFeatures = {
            ...state.liveState.expendedFeatures,
            ...(ls.expendedFeatures as Record<string, number>),
          };
        }
        if (ls.currency && typeof ls.currency === 'object') {
          state.liveState.currency = ls.currency as typeof state.liveState.currency;
        }
        if (ls.creatureFavorites && typeof ls.creatureFavorites === 'object') {
          state.liveState.creatureFavorites = {
            ...state.liveState.creatureFavorites,
            ...(ls.creatureFavorites as Record<string, boolean>),
          };
        }
      }
      recomputeDerived(state);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(state),
      });
      return;
    }
    await route.continue();
  });

  await page.route(`**/api/characters/${ROWAN_ID}/rest`, async (route) => {
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON() as {
        restType: 'short' | 'long';
        hitDiceSpent?: number;
        hitDiceHealed?: number;
      };
      if (body.restType === 'short') {
        state.liveState.expendedHitDice = Math.min(
          state.level,
          state.liveState.expendedHitDice + (body.hitDiceSpent ?? 0),
        );
        state.liveState.currentHp = Math.min(
          state.derived.maxHp,
          state.liveState.currentHp + (body.hitDiceHealed ?? 0),
        );
        if (state.liveState.currentHp > 0) {
          state.liveState.deathSaves = { successes: 0, failures: 0 };
        }
      } else {
        state.liveState.currentHp = state.derived.maxHp;
        state.liveState.tempHp = 0;
        state.liveState.expendedHitDice = 0;
        state.liveState.deathSaves = { successes: 0, failures: 0 };
        state.liveState.expendedSpellSlots = {};
        state.liveState.expendedFeatures = {};
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(state),
      });
      return;
    }
    await route.continue();
  });

  return state;
}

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

test.describe('MH-301 / MH-302 / MH-303 / MH-401 — Live Character Sheet (1280×840)', () => {
  test('renders Hoard Dark Gold Tab 1, keeps Saving Throws non-clickable, persists HP/Death Saves across reload, renders 18-skill table, and scales Level 1 -> 5', async ({
    page,
  }) => {
    const state = await setupStatefulSheetRoutes(page);

    await page.goto(`/characters/${ROWAN_ID}`);

    // Hoard Dark Gold canvas (#12151A -> rgb(18, 21, 26))
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bodyBg).toBe('rgb(18, 21, 26)');

    // Character identity & Level 1 selector
    await expect(page.getByText('Rowan Halstead').first()).toBeVisible();
    const levelSelect = page.getByRole('combobox', { name: /Level/i }).first();
    await expect(levelSelect).toBeVisible();

    // All 6 compact ability labels visible
    for (const ability of ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA']) {
      await expect(page.getByText(ability, { exact: true }).first()).toBeVisible();
    }

    // Scrollable 18-skill table contains SRD skills
    for (const skill of [
      'Acrobatics',
      'Athletics',
      'Perception',
      'Persuasion',
      'Stealth',
      'Survival',
    ]) {
      await expect(page.getByText(skill, { exact: false }).first()).toBeVisible();
    }

    // Saving Throws are read-only display pills in normal view (clicking does not toggle proficiency)
    const strSavePill = page.locator('[data-testid="save-toggle-STR"]').first();
    await expect(strSavePill).toBeVisible();
    await strSavePill.click();
    expect(state.liveState.savingThrowProficiencyOverrides.STR).toBeUndefined();
    await expect(strSavePill).not.toHaveClass(/mh-save-toggle--active/);

    // Manage Proficiencies view lets player set Half Proficient (moon) & Expertise (sun) on saves & skills
    const manageProfBtn = page.locator('[data-testid="manage-proficiencies-btn"]');
    await expect(manageProfBtn).toHaveText('Manage Proficiencies');
    await manageProfBtn.click();
    await expect(manageProfBtn).toHaveText('Done');

    // Set STR Saving Throw to Half proficient (+3 STR + floor(2/2)=1 -> +4)
    await page.locator('[data-testid="proficiency-btn-save-STR"]').click();
    await page.locator('[data-testid="proficiency-option-save-STR-half"]').click();
    expect(state.liveState.savingThrowProficiencyOverrides.STR).toBe('half');
    await expect(strSavePill).toContainText('+4');
    await expect(strSavePill.locator('[data-proficiency-icon="half"]')).toBeVisible();

    // Set Stealth skill to Expertise (+0 DEX + 2*2=4 -> +4)
    await page.locator('[data-testid="proficiency-btn-skill-stealth"]').click();
    await page.locator('[data-testid="proficiency-option-skill-stealth-expertise"]').click();
    expect(state.liveState.skillProficiencyOverrides.stealth).toBe('expertise');
    await expect(page.locator('[data-testid="skill-bonus-stealth"]')).toHaveText('+4');
    await expect(
      page.locator('[data-testid="skill-row-stealth"] [data-proficiency-icon="expertise"]'),
    ).toBeVisible();

    await manageProfBtn.click();
    await expect(manageProfBtn).toHaveText('Manage Proficiencies');

    // Edit HP down to 0 and click a Death Save circle
    const hpInput = page
      .getByLabel(/Current HP|Hit Points/i)
      .or(page.locator('[data-testid="hp-current-input"]'))
      .first();
    await expect(hpInput).toBeVisible();
    await hpInput.fill('0');
    await hpInput.blur();

    const deathSaveSuccess1 = page
      .getByRole('button', { name: /Death Save Success 1/i })
      .or(page.locator('[data-testid="death-save-success-1"]'))
      .first();
    await expect(deathSaveSuccess1).toBeVisible();
    await deathSaveSuccess1.click();

    // Reload page and confirm HP=0 and Death Saves persisted in the DOM
    await page.reload();
    await expect(page.getByText('Rowan Halstead').first()).toBeVisible();
    await expect(
      page
        .getByLabel(/Current HP|Hit Points/i)
        .or(page.locator('[data-testid="hp-current-input"]'))
        .first(),
    ).toHaveValue('0');
    await expect(page.locator('[data-testid="death-save-success-1"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(state.liveState.deathSaves.successes).toBe(1);

    // Level scaling: Level 1 -> Level 5 updates Max HP (12 -> 44) and PB (+2 -> +3)
    // Half proficiency on STR Save stays +3 STR + floor(3/2)=1 = +4; Stealth Expertise scales to +0 DEX + 2*3 = +6
    const levelSelectAfter = page.getByRole('combobox', { name: /Level/i }).first();
    await levelSelectAfter.selectOption('5');
    await expect(page.locator('[data-testid="hp-max-value"]')).toHaveText('44');
    await expect(page.locator('[data-testid="combat-stat-prof"]')).toContainText('+3');
    await expect(page.locator('[data-testid="save-toggle-STR"]')).toContainText('+4');
    await expect(page.locator('[data-testid="skill-bonus-stealth"]')).toHaveText('+6');

    await assertNoDigitalDiceControls(page);
  });

  test('navigates all 7 octagonal rail tabs cleanly and enforces zero digital dice rollers on every single tab', async ({
    page,
  }) => {
    const state = await setupStatefulSheetRoutes(page);
    await page.goto(`/characters/${ROWAN_ID}`);

    const rail = page
      .getByRole('tablist')
      .or(page.locator('[data-testid="octagonal-rail"]'))
      .first();
    await expect(rail).toBeVisible();

    // Tab 1 — Abilities, Senses & Saves
    await expect(page.getByText(/Passive/i).first()).toBeVisible();
    await assertNoDigitalDiceControls(page);

    // Tab 2 — Inventory (Equipped: vs Backpack: + GP/SP/CP)
    await rail
      .getByRole('tab', { name: /Inventory/i })
      .or(page.locator('[data-testid="rail-tab-2"]'))
      .first()
      .click();
    await expect(page.getByText(/Equipped:/i).first()).toBeVisible();
    await expect(page.getByText(/Backpack:/i).first()).toBeVisible();
    await expect(page.getByText('Chain Mail').first()).toBeVisible();
    await expect(page.getByText(/PP/i).first()).toBeVisible();
    await expect(page.getByText(/GP/i).first()).toBeVisible();
    await expect(page.getByText(/SP/i).first()).toBeVisible();
    await expect(page.getByText(/CP/i).first()).toBeVisible();
    const coinLabels = await page
      .locator('.mh-coin-purse--v8 .mh-coin-field span')
      .allTextContents();
    expect(coinLabels).toEqual(['PP', 'GP', 'SP', 'CP']);
    await assertNoDigitalDiceControls(page);

    // Tab 3 — Spells (filter & slot pips)
    await rail
      .getByRole('tab', { name: /Spells/i })
      .or(page.locator('[data-testid="rail-tab-3"]'))
      .first()
      .click();
    await expect(page.getByText('Bless').first()).toBeVisible();
    await expect(page.getByText('Cure Wounds').first()).toBeVisible();
    const slotPip = page
      .getByRole('button', { name: /Level 1.*Slot 1|Spell Slot 1-1/i })
      .or(page.locator('[data-testid="spell-slot-1-1"]'))
      .first();
    await expect(slotPip).toBeVisible();
    await slotPip.click();
    expect(state.liveState.expendedSpellSlots['1']).toBe(1);
    await assertNoDigitalDiceControls(page);

    // Tab 4 — Actions (Actions: vs Bonus Actions:, zero roll buttons)
    await rail
      .getByRole('tab', { name: /Actions/i })
      .or(page.locator('[data-testid="rail-tab-4"]'))
      .first()
      .click();
    await expect(page.getByText(/^Actions:$/i).first()).toBeVisible();
    await expect(page.getByText(/Bonus Actions:/i).first()).toBeVisible();
    await expect(page.getByText('Longsword').first()).toBeVisible();
    await assertNoDigitalDiceControls(page);

    // Tab 5 — Feats, Traits & Proficiencies (seamless inline collapsibles)
    await rail
      .getByRole('tab', { name: /Feats/i })
      .or(page.locator('[data-testid="rail-tab-5"]'))
      .first()
      .click();
    const featCollapsible = page.locator('button[aria-expanded]').first();
    await expect(featCollapsible).toBeVisible();
    await featCollapsible.click();
    await expect(featCollapsible).toHaveAttribute('aria-expanded', 'true');
    await assertNoDigitalDiceControls(page);

    // Tab 6 — Background (Character Bio & Story)
    await rail
      .getByRole('tab', { name: /Background/i })
      .or(page.locator('[data-testid="rail-tab-6"]'))
      .first()
      .click();
    await expect(page.getByText('Dark brown').first()).toBeVisible();
    await expect(page.getByText(/garrison sentinel/i).first()).toBeVisible();
    await assertNoDigitalDiceControls(page);

    // Tab 7 — Extra (Your Creatures inline-collapsible + Mark as fav / Unmark toggle)
    await rail
      .getByRole('tab', { name: /Extra|Creatures/i })
      .or(page.locator('[data-testid="rail-tab-7"]'))
      .first()
      .click();
    const creatureToggle = page.locator('button[aria-expanded]').first();
    await expect(creatureToggle).toBeVisible();
    await creatureToggle.click();
    await expect(creatureToggle).toHaveAttribute('aria-expanded', 'true');

    const favButton = page.getByRole('button', { name: /Mark as fav/i }).first();
    await expect(favButton).toBeVisible();
    await favButton.click();
    await expect(page.getByRole('button', { name: /Unmark/i }).first()).toBeVisible();
    await assertNoDigitalDiceControls(page);
  });

  test('Rest modal supports Short Rest physical-die healing input and Long Rest full recovery across reload', async ({
    page,
  }) => {
    const injured = createRowanState();
    injured.liveState.currentHp = 4;
    injured.liveState.expendedSpellSlots = { '1': 2 };

    await setupStatefulSheetRoutes(page, injured);
    await page.goto(`/characters/${ROWAN_ID}`);

    // Open Rest modal
    const restTrigger = page.getByRole('button', { name: /Rest/i }).first();
    await expect(restTrigger).toBeVisible();
    await restTrigger.click();

    const modal = page.getByRole('dialog').first();
    await expect(modal).toBeVisible();

    // Short Rest with manual physical-die inputs (no roll button!)
    const diceSpentInput = modal.getByLabel(/Hit Dice Spent/i).first();
    const hpHealedInput = modal.getByLabel(/Hit Points Healed|Physical.*Healed|HP Healed/i).first();
    await expect(diceSpentInput).toBeVisible();
    await expect(hpHealedInput).toBeVisible();

    await diceSpentInput.fill('1');
    await hpHealedInput.fill('5');

    const shortRestBtn = modal.getByRole('button', { name: /Short Rest/i }).first();
    await shortRestBtn.click();

    // HP updated from 4 + 5 = 9
    await expect(
      page
        .getByLabel(/Current HP|Hit Points/i)
        .or(page.locator('[data-testid="hp-current-input"]'))
        .first(),
    ).toHaveValue('9');

    // Re-open Rest modal and take a Long Rest -> full recovery to 12/12
    await restTrigger.click();
    await expect(modal).toBeVisible();
    await assertNoDigitalDiceControls(page);

    const longRestBtn = modal.getByRole('button', { name: /Long Rest/i }).first();
    await longRestBtn.click();

    await expect(
      page
        .getByLabel(/Current HP|Hit Points/i)
        .or(page.locator('[data-testid="hp-current-input"]'))
        .first(),
    ).toHaveValue('12');

    // Reload confirms full HP & cleared spell slots persisted
    await page.reload();
    await expect(
      page
        .getByLabel(/Current HP|Hit Points/i)
        .or(page.locator('[data-testid="hp-current-input"]'))
        .first(),
    ).toHaveValue('12');
    expect(injured.liveState.expendedSpellSlots).toEqual({});

    await assertNoDigitalDiceControls(page);
  });

  test('supports Temp HP damage absorption, quick Damage/Heal, safe empty HP input, learning Level-gated spells, and casting spells to expend slots', async ({
    page,
  }) => {
    const state = await setupStatefulSheetRoutes(page);
    await page.goto(`/characters/${ROWAN_ID}`);

    const hpInput = page.locator('[data-testid="hp-current-input"]');
    const tempInput = page.getByLabel(/Temporary HP/i);
    const deltaInput = page.locator('[data-testid="hp-delta-input"]');

    // Clearing the Current HP input and blurring must restore 12 (never drop to 0)
    await hpInput.fill('');
    await hpInput.blur();
    await expect(hpInput).toHaveValue('12');
    expect(state.liveState.currentHp).toBe(12);

    // Set 4 Temp HP, then apply 6 Damage -> Temp HP drops to 0 and Current HP drops 12 -> 10
    await tempInput.fill('4');
    await tempInput.blur();
    await expect(tempInput).toHaveValue('4');

    await deltaInput.fill('6');
    await page.locator('[data-testid="hp-damage-btn"]').click();
    await expect(tempInput).toHaveValue('0');
    await expect(hpInput).toHaveValue('10');

    // Heal 5 -> clamps cleanly to Max HP (12)
    await deltaInput.fill('5');
    await page.locator('[data-testid="hp-heal-btn"]').click();
    await expect(hpInput).toHaveValue('12');

    // Open Tab 3 — Spells -> Manage spells
    await page.locator('[data-testid="rail-tab-3"]').click();
    await page.getByRole('button', { name: /Manage spells/i }).click();

    // Level 1 Paladin can learn Level 1 Divine Smite, while Level 2 Aid is gated out at Level 1
    await expect(page.locator('[data-testid="learn-spell-divine-smite"]')).toBeVisible();
    await expect(page.locator('[data-testid="learn-spell-aid"]')).toHaveCount(0);

    // Learn Divine Smite -> unprepared spell cannot be cast until prepared
    await page.locator('[data-testid="learn-spell-divine-smite"]').click();
    await page.getByRole('button', { name: /^Done$/i }).click();
    await expect(page.locator('[data-testid="cast-spell-divine-smite"]')).toBeDisabled();
    await expect(page.locator('[data-testid="cast-spell-divine-smite"]')).toHaveText('Unprepared');

    // Prepare Divine Smite -> Cast button unlocks and expends 1st Level 1 spell slot (2/2 -> 1/2)
    await page.getByRole('button', { name: /Manage spells/i }).click();
    await expect(page.locator('[data-testid="prepare-spell-divine-smite"]')).toBeVisible();
    await page.locator('[data-testid="prepare-spell-divine-smite"]').click();
    await page.getByRole('button', { name: /^Done$/i }).click();
    await expect(page.getByText('Slots (2/2)')).toBeVisible();
    await page.locator('[data-testid="cast-spell-divine-smite"]').click();
    await expect(page.getByText('Slots (1/2)')).toBeVisible();
    expect(state.liveState.expendedSpellSlots['1']).toBe(1);

    // Tab 2 Inventory: clearing GP input and blurring restores 23 instead of dropping to 0; PP edits persist
    await page.locator('[data-testid="rail-tab-2"]').click();
    const ppInput = page.getByLabel('Platinum Pieces (PP)');
    await expect(ppInput).toHaveValue('0');
    await ppInput.fill('7');
    await ppInput.blur();
    await expect(ppInput).toHaveValue('7');
    expect(state.liveState.currency.pp).toBe(7);

    const gpInput = page.getByLabel('Gold Pieces (GP)');
    await gpInput.fill('');
    await gpInput.blur();
    await expect(gpInput).toHaveValue('23');
    expect(state.liveState.currency.gp).toBe(23);

    // Tab 4 Actions: toggle Lay on Hands limited-use pip (1/1 -> 0/1)
    await page.locator('[data-testid="rail-tab-4"]').click();
    await expect(page.getByText('Uses (1/1)')).toBeVisible();
    await page.locator('[data-testid="feature-use-paladin-lay-on-hands-1"]').click();
    await expect(page.getByText('Uses (0/1)')).toBeVisible();
    expect(state.liveState.expendedFeatures['paladin-lay-on-hands']).toBe(1);

    // Reload and confirm learned/prepared spell, expended slot, PP currency, and expended feature persisted
    await page.reload();
    await page.locator('[data-testid="rail-tab-2"]').click();
    await expect(page.getByLabel('Platinum Pieces (PP)')).toHaveValue('7');
    await page.locator('[data-testid="rail-tab-3"]').click();
    await expect(page.getByText('Divine Smite').first()).toBeVisible();
    await expect(page.getByText('Slots (1/2)')).toBeVisible();
    await page.locator('[data-testid="rail-tab-4"]').click();
    await expect(page.getByText('Uses (0/1)')).toBeVisible();

    await assertNoDigitalDiceControls(page);
  });

  test('Tab 2 Inventory coin purse keeps PP/GP/SP/CP within bounds across desktop, tablet, and mobile viewports and disables inputs in read-only mode', async ({
    page,
  }) => {
    const state = await setupStatefulSheetRoutes(page);
    await page.goto(`/characters/${ROWAN_ID}`);

    await page.locator('[data-testid="rail-tab-2"]').click();
    const ppInput = page.getByLabel('Platinum Pieces (PP)');
    await expect(ppInput).toBeVisible();

    // Clearing PP restores existing value; overflow value clamps to 32-bit INT max
    await ppInput.fill('11');
    await ppInput.press('Enter');
    await expect(ppInput).toHaveValue('11');
    expect(state.liveState.currency.pp).toBe(11);

    await ppInput.fill('');
    await ppInput.blur();
    await expect(ppInput).toHaveValue('11');

    await ppInput.fill('9999999999');
    await ppInput.blur();
    await expect(ppInput).toHaveValue('2147483647');
    expect(state.liveState.currency.pp).toBe(2147483647);

    // Multi-field sequential edits (PP -> GP -> SP -> CP) persist atomically without losing values
    const gpInput = page.getByLabel('Gold Pieces (GP)');
    const spInput = page.getByLabel('Silver Pieces (SP)');
    const cpInput = page.getByLabel('Copper Pieces (CP)');
    await ppInput.fill('1234');
    await gpInput.fill('5678');
    await spInput.fill('90');
    await cpInput.fill('12');
    await cpInput.blur();
    await expect(ppInput).toHaveValue('1234');
    await expect(gpInput).toHaveValue('5678');
    await expect(spInput).toHaveValue('90');
    await expect(cpInput).toHaveValue('12');
    expect(state.liveState.currency).toEqual({ pp: 1234, gp: 5678, sp: 90, cp: 12 });

    // Responsive check: coin purse must not overflow center column at desktop, tablet, or mobile
    // even with 10-digit max platinum value
    await ppInput.fill('2147483647');
    await ppInput.blur();
    await expect(ppInput).toHaveValue('2147483647');
    const ppClipped = await ppInput.evaluate((el) => el.scrollWidth > el.clientWidth + 2);
    expect(ppClipped).toBe(false);

    for (const vp of [
      { width: 1280, height: 840 },
      { width: 1024, height: 840 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp);
      const overflow = await page.evaluate(() => {
        const center = document.querySelector('.mh-sheet-center');
        const purse = document.querySelector('.mh-coin-purse--v8');
        if (!center || !purse) return true;
        return purse.getBoundingClientRect().right > center.getBoundingClientRect().right + 1;
      });
      expect(overflow, `Coin purse overflowed at ${vp.width}x${vp.height}`).toBe(false);
    }

    // Failed PATCH reverts coin input to the last persisted value and supports Retry recovery
    await page.setViewportSize({ width: 1280, height: 840 });
    let failOnce = true;
    await page.route(`**/api/characters/${ROWAN_ID}/live-state`, async (route) => {
      if (failOnce) {
        failOnce = false;
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Temporary save error' }),
        });
        return;
      }
      await route.fallback();
    });
    await ppInput.fill('999');
    await ppInput.blur();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(ppInput).toHaveValue('2147483647');
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(ppInput).toHaveValue('999');
    expect(state.liveState.currency.pp).toBe(999);

    // Read-only campaign viewer mode: viewing another player's character disables PP/GP/SP/CP inputs
    state.userId = '00000000-0000-4000-8000-0000000000bb';
    await page.reload();
    await page.locator('[data-testid="rail-tab-2"]').click();
    await expect(page.getByLabel('Platinum Pieces (PP)')).toBeDisabled();
    await expect(page.getByLabel('Gold Pieces (GP)')).toBeDisabled();
    await expect(page.getByLabel('Silver Pieces (SP)')).toBeDisabled();
    await expect(page.getByLabel('Copper Pieces (CP)')).toBeDisabled();
  });
});
