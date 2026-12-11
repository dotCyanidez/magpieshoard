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
    gp: 23,
    sp: 0,
    cp: 0,
  },
} as const;
