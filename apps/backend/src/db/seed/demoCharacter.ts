import type {
  AbilityScoresMap,
  CharacterChoicesDto,
  CharacterCreatureDto,
  CharacterSpellsDto,
  EquipmentEntry,
  LiveStateDto,
  StoryDto,
} from '@magpies-hoard/domain';

/**
 * Demo Character Fixture — Rowan Halstead (Level 1 Human Paladin, Soldier)
 *
 * Seeded in Epic 0 (MH-001) so Dev 2 (Live Character Sheet lane) can build and
 * test all 7 Live Sheet tabs, HP/Death Saves, and Rests from Day 1 without
 * waiting for Dev 1 to finish the 6-step Character Creator.
 */
export const DEMO_USER_EMAIL = 'rowan.demo@magpieshoard.local';

export const DEMO_CHARACTER_ROWAN = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Rowan Halstead',
  level: 1,
  speciesIndex: 'human',
  classIndex: 'paladin',
  backgroundIndex: 'soldier',
  bio: {
    useAlignment: false,
    hair: 'Dark brown',
    skin: 'Weathered tan',
    eyes: 'Hazel',
    height: '5\'11"',
    age: '26',
    gender: 'Male',
    backstory:
      'A former garrison sentinel who swore an oath to protect travelers along the misty trade roads.',
  },
  abilityScores: [
    { ability: 'STR', baseScore: 15, bonus: 2, otherModifier: 0, overrideScore: null },
    { ability: 'DEX', baseScore: 10, bonus: 0, otherModifier: 0, overrideScore: null },
    { ability: 'CON', baseScore: 14, bonus: 1, otherModifier: 0, overrideScore: null },
    { ability: 'INT', baseScore: 8, bonus: 0, otherModifier: 0, overrideScore: null },
    { ability: 'WIS', baseScore: 10, bonus: 0, otherModifier: 0, overrideScore: null },
    { ability: 'CHA', baseScore: 14, bonus: 0, otherModifier: 0, overrideScore: null },
  ],
  liveState: {
    currentHp: 12,
    tempHp: 0,
    expendedHitDice: 0,
    deathSaveSuccesses: 0,
    deathSaveFailures: 0,
    pp: 0,
    gp: 23,
    sp: 0,
    cp: 0,
  },
} as const;

export const DEMO_USER_ID = '00000000-0000-4000-8000-0000000000aa';
export const DEMO_USER_DISPLAY_NAME = 'Rowan Demo';
export const DEMO_USER_PASSWORD = 'RowanDemo123!';
export const ROWAN_CHARACTER_ID = DEMO_CHARACTER_ROWAN.id;

export const DEMO_CHARACTER_ROWAN_SEED = {
  id: ROWAN_CHARACTER_ID,
  userId: DEMO_USER_ID,
  name: DEMO_CHARACTER_ROWAN.name,
  level: DEMO_CHARACTER_ROWAN.level,
  speciesId: DEMO_CHARACTER_ROWAN.speciesIndex,
  classId: DEMO_CHARACTER_ROWAN.classIndex,
  backgroundId: DEMO_CHARACTER_ROWAN.backgroundIndex,
  choices: {
    speciesChoices: { 'human-skill': ['perception'] },
    classChoices: { 'paladin-skill': ['persuasion'] },
    backgroundChoices: { 'soldier-ability-bonus': ['str-2-con-1'] },
    subclassId: null,
  } satisfies CharacterChoicesDto,
  story: {
    useAlignment: DEMO_CHARACTER_ROWAN.bio.useAlignment,
    alignment: null,
    hair: DEMO_CHARACTER_ROWAN.bio.hair,
    skin: DEMO_CHARACTER_ROWAN.bio.skin,
    eyes: DEMO_CHARACTER_ROWAN.bio.eyes,
    height: DEMO_CHARACTER_ROWAN.bio.height,
    age: DEMO_CHARACTER_ROWAN.bio.age,
    gender: DEMO_CHARACTER_ROWAN.bio.gender,
    backstory: DEMO_CHARACTER_ROWAN.bio.backstory,
  } satisfies StoryDto,
  abilityScores: {
    STR: { base: 15, bonus: 2, otherModifier: 0, overrideScore: null },
    DEX: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
    CON: { base: 14, bonus: 1, otherModifier: 0, overrideScore: null },
    INT: { base: 8, bonus: 0, otherModifier: 0, overrideScore: null },
    WIS: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
    CHA: { base: 14, bonus: 0, otherModifier: 0, overrideScore: null },
  } satisfies AbilityScoresMap,
  equipment: [
    {
      itemId: 'chain-mail',
      name: 'Chain Mail',
      quantity: 1,
      equipped: true,
      category: 'armor',
      weightLb: 55,
      acBase: 16,
      armorType: 'heavy',
      maxDexBonus: 0,
      tooltip: 'Heavy armor providing AC 16 (no Dexterity modifier; requires STR 13).',
    },
    {
      itemId: 'shield',
      name: 'Shield',
      quantity: 1,
      equipped: true,
      category: 'shield',
      weightLb: 6,
      acBase: 2,
      armorType: 'shield',
      tooltip: 'Grants +2 bonus to Armor Class while carried in one hand.',
    },
    {
      itemId: 'longsword',
      name: 'Longsword',
      quantity: 1,
      equipped: true,
      category: 'weapon',
      weightLb: 3,
      damage: '1d8 slashing',
      mastery: 'Sap',
      tooltip: 'Versatile (1d10 two-handed). Mastery — Sap.',
    },
    {
      itemId: 'javelin',
      name: 'Javelin',
      quantity: 4,
      equipped: false,
      category: 'weapon',
      weightLb: 2,
      damage: '1d6 piercing',
      mastery: 'Slow',
      tooltip: 'Thrown (range 30/120).',
    },
    {
      itemId: 'explorers-pack',
      name: "Explorer's Pack",
      quantity: 1,
      equipped: false,
      category: 'pack',
      weightLb: 10,
      tooltip: 'Backpack, bedroll, rations, rope, tinderbox, torches, and waterskin.',
    },
  ] satisfies EquipmentEntry[],
  spells: {
    knownSpellIds: ['bless', 'cure-wounds', 'divine-smite'],
    preparedSpellIds: ['bless', 'cure-wounds'],
  } satisfies CharacterSpellsDto,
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
            'Melee Attack Roll: +5 to hit, reach 5 ft. Hit: 7 (1d8 + 3) Bludgeoning damage.',
        },
      ],
    },
    {
      monsterId: 'owl',
      name: 'Owl',
      role: 'familiar',
      size: 'Tiny',
      creatureType: 'Beast',
      armorClass: 11,
      hitPoints: 1,
      speed: '5 ft., Fly 60 ft.',
      challengeRating: '0',
      isFavorite: false,
      summary: 'Keen-sighted nocturnal scout with Flyby.',
      actions: [
        {
          name: 'Talons',
          description: 'Melee Attack Roll: +3 to hit, reach 5 ft. Hit: 1 Slashing damage.',
        },
      ],
    },
  ] satisfies CharacterCreatureDto[],
  liveState: {
    currentHp: 12,
    tempHp: 0,
    expendedHitDice: 0,
    deathSaves: { successes: 0, failures: 0 },
    expendedSpellSlots: {},
    expendedFeatures: {},
    savingThrowProficiencyOverrides: {},
    currency: { pp: 0, gp: 23, sp: 0, cp: 0 },
    creatureFavorites: { 'riding-horse': false, owl: false },
  } satisfies LiveStateDto,
};
