import { describe, expect, it } from 'vitest';
import {
  CharacterDerivationEngine,
  getAvailableChoiceOptions,
  getSubclassUnlockLevel,
  getUnlockedClassFeatures,
  getUnlockedSubclass,
  getVisibleChoiceGroups,
  resolveEffectiveChoices,
  type AbilityScoresMap,
  type BackgroundDto,
  type ClassDto,
  type RulesChoiceGroupDto,
  type RulesChoiceOptionDto,
  type RulesFeatureDto,
  type SpeciesDto,
  type SubclassDto,
  type UnlockedFeatureEntry,
} from '../src/index.js';

// ---------------------------------------------------------------------------
// Fixture builders (small hand-made ClassDto shapes, FR-001)
// ---------------------------------------------------------------------------

function feature(id: string, levelRequired?: number): RulesFeatureDto {
  return {
    id,
    name: `Feature ${id}`,
    summary: `Summary of ${id}.`,
    description: `Description of ${id}.`,
    ...(levelRequired !== undefined ? { levelRequired } : {}),
  };
}

function option(
  id: string,
  extra: Partial<Pick<RulesChoiceOptionDto, 'levelRequired' | 'repeatable'>> = {},
): RulesChoiceOptionDto {
  return { id, label: `Label ${id}`, tooltip: `Tooltip ${id}.`, ...extra };
}

function group(
  id: string,
  options: RulesChoiceOptionDto[],
  extra: Partial<Pick<RulesChoiceGroupDto, 'levelRequired' | 'poolId' | 'sourceFeature'>> = {},
): RulesChoiceGroupDto {
  return { id, label: `Group ${id}`, count: 1, options, ...extra };
}

function subclass(
  id: string,
  unlockLevel: number,
  features: RulesFeatureDto[] = [],
  choices?: RulesChoiceGroupDto[],
): SubclassDto {
  return {
    id,
    name: `Subclass ${id}`,
    unlockLevel,
    summary: `Summary of ${id}.`,
    features,
    ...(choices !== undefined ? { choices } : {}),
  };
}

function makeClass(overrides: Partial<ClassDto> = {}): ClassDto {
  return {
    id: 'testclass',
    name: 'Test Class',
    source: 'srd-2024',
    hitDie: 10,
    keyStats: ['STR', 'CON'],
    savingThrowProficiencies: ['STR', 'CON'],
    spellcastingAbility: null,
    spellSlotRecovery: 'none',
    unarmoredDefenseAbility: null,
    lore: 'A class used only in tests.',
    artworkKey: null,
    features: [],
    subclasses: [],
    choices: [],
    ...overrides,
  };
}

const ids = (items: ReadonlyArray<{ id: string }>): string[] => items.map((i) => i.id);
const entryIds = (entries: readonly UnlockedFeatureEntry[]): string[] =>
  entries.map((e) => e.feature.id);

// ---------------------------------------------------------------------------
// getSubclassUnlockLevel
// ---------------------------------------------------------------------------

describe('FR-001 getSubclassUnlockLevel', () => {
  it('returns null when the class has no subclasses', () => {
    expect(getSubclassUnlockLevel(makeClass({ subclasses: [] }))).toBeNull();
  });

  it('returns the unlockLevel of a single subclass', () => {
    expect(getSubclassUnlockLevel(makeClass({ subclasses: [subclass('a', 3)] }))).toBe(3);
  });

  it('returns the lowest unlockLevel among several subclasses regardless of array order', () => {
    const cls = makeClass({
      subclasses: [subclass('late', 5), subclass('early', 2), subclass('mid', 3)],
    });
    expect(getSubclassUnlockLevel(cls)).toBe(2);
  });
});

// ---------------------------------------------------------------------------
// getUnlockedSubclass
// ---------------------------------------------------------------------------

describe('FR-001 getUnlockedSubclass', () => {
  const champion = subclass('champion', 3);
  const battleMaster = subclass('battle-master', 3);
  const eldritchKnight = subclass('eldritch-knight', 5);
  const cls = makeClass({ subclasses: [eldritchKnight, champion, battleMaster] });

  it('returns null when the class has no subclasses', () => {
    expect(getUnlockedSubclass(makeClass({ subclasses: [] }), 20)).toBeNull();
    expect(getUnlockedSubclass(makeClass({ subclasses: [] }), 20, 'champion')).toBeNull();
  });

  it('returns null below the lowest unlock level, even with a preferred id', () => {
    expect(getUnlockedSubclass(cls, 1)).toBeNull();
    expect(getUnlockedSubclass(cls, 2, 'champion')).toBeNull();
    expect(getUnlockedSubclass(cls, 2, 'eldritch-knight')).toBeNull();
  });

  it('returns the first unlocked subclass in array order when no preference is given', () => {
    // eldritch-knight is first in the array but still locked at level 3
    expect(getUnlockedSubclass(cls, 3)).toBe(champion);
    expect(getUnlockedSubclass(cls, 3, null)).toBe(champion);
    expect(getUnlockedSubclass(cls, 3, undefined)).toBe(champion);
    // at level 5 eldritch-knight is unlocked and is first in array order
    expect(getUnlockedSubclass(cls, 5)).toBe(eldritchKnight);
  });

  it('returns the preferred subclass when it is unlocked (same object, not a copy)', () => {
    expect(getUnlockedSubclass(cls, 3, 'battle-master')).toBe(battleMaster);
    expect(getUnlockedSubclass(cls, 20, 'champion')).toBe(champion);
    expect(getUnlockedSubclass(cls, 5, 'eldritch-knight')).toBe(eldritchKnight);
  });

  it('falls back to the first unlocked subclass when the preferred one is still locked', () => {
    expect(getUnlockedSubclass(cls, 3, 'eldritch-knight')).toBe(champion);
    expect(getUnlockedSubclass(cls, 4, 'eldritch-knight')).toBe(champion);
  });

  it('falls back to the first unlocked subclass when the preferred id is unknown', () => {
    expect(getUnlockedSubclass(cls, 3, 'not-a-subclass')).toBe(champion);
    expect(getUnlockedSubclass(cls, 3, '')).toBe(champion);
  });

  it('treats unlockLevel as inclusive', () => {
    const only = subclass('only', 3);
    const single = makeClass({ subclasses: [only] });
    expect(getUnlockedSubclass(single, 2)).toBeNull();
    expect(getUnlockedSubclass(single, 3)).toBe(only);
  });
});

// ---------------------------------------------------------------------------
// getUnlockedClassFeatures
// ---------------------------------------------------------------------------

describe('FR-001 getUnlockedClassFeatures', () => {
  // Deliberately unsorted to prove sorting + stable ordering.
  const c5 = feature('c5', 5);
  const c1a = feature('c1a', 1);
  const c3 = feature('c3', 3);
  const c2 = feature('c2', 2);
  const c1b = feature('c1b'); // no levelRequired -> defaults to 1
  const c6 = feature('c6', 6);
  const s6 = feature('s6', 6);
  const s3 = feature('s3'); // no levelRequired -> defaults to subclass.unlockLevel (3)
  const s3b = feature('s3b', 3);
  const s10 = feature('s10', 10);
  const sub = subclass('sub', 3, [s6, s3, s10, s3b]);
  const cls = makeClass({ features: [c5, c1a, c3, c2, c1b, c6], subclasses: [sub] });

  it('returns only class features at or below the level when no subclass is given', () => {
    const result = getUnlockedClassFeatures(cls, null, 1);
    expect(entryIds(result)).toEqual(['c1a', 'c1b']);
    expect(result.every((e) => e.source === 'class')).toBe(true);
  });

  it('defaults a class feature level to 1 and exposes it on the entry', () => {
    const result = getUnlockedClassFeatures(cls, null, 1);
    const entry = result.find((e) => e.feature.id === 'c1b');
    expect(entry).toEqual({ feature: c1b, source: 'class', level: 1 });
  });

  it('returns the original feature objects (not copies)', () => {
    const result = getUnlockedClassFeatures(cls, sub, 20);
    expect(result.find((e) => e.feature.id === 'c5')?.feature).toBe(c5);
    expect(result.find((e) => e.feature.id === 's3')?.feature).toBe(s3);
  });

  it('sorts by level ascending, keeping original order for equal levels', () => {
    const result = getUnlockedClassFeatures(cls, null, 20);
    expect(entryIds(result)).toEqual(['c1a', 'c1b', 'c2', 'c3', 'c5', 'c6']);
    expect(result.map((e) => e.level)).toEqual([1, 1, 2, 3, 5, 6]);
  });

  it('defaults a subclass feature level to the subclass unlockLevel', () => {
    const result = getUnlockedClassFeatures(cls, sub, 3);
    const entry = result.find((e) => e.feature.id === 's3');
    expect(entry).toEqual({ feature: s3, source: 'subclass', level: 3 });
  });

  it('places class entries before subclass entries at the same level', () => {
    const result = getUnlockedClassFeatures(cls, sub, 6);
    expect(entryIds(result)).toEqual(['c1a', 'c1b', 'c2', 'c3', 's3', 's3b', 'c5', 'c6', 's6']);
    expect(result.map((e) => e.source)).toEqual([
      'class',
      'class',
      'class',
      'class',
      'subclass',
      'subclass',
      'class',
      'class',
      'subclass',
    ]);
    expect(result.map((e) => e.level)).toEqual([1, 1, 2, 3, 3, 3, 5, 6, 6]);
  });

  it('filters subclass features above the level', () => {
    const atNine = getUnlockedClassFeatures(cls, sub, 9);
    expect(entryIds(atNine)).not.toContain('s10');
    const atTen = getUnlockedClassFeatures(cls, sub, 10);
    expect(entryIds(atTen)[entryIds(atTen).length - 1]).toBe('s10');
    expect(atTen.find((e) => e.feature.id === 's10')).toEqual({
      feature: s10,
      source: 'subclass',
      level: 10,
    });
  });

  it('returns an empty list for a class without features and no subclass', () => {
    expect(getUnlockedClassFeatures(makeClass(), null, 20)).toEqual([]);
  });

  it('returns only subclass features when the class has none', () => {
    const bare = subclass('bare', 3, [feature('only-sub', 3)]);
    const result = getUnlockedClassFeatures(makeClass({ subclasses: [bare] }), bare, 3);
    expect(result).toEqual([{ feature: bare.features[0], source: 'subclass', level: 3 }]);
  });
});

// ---------------------------------------------------------------------------
// getVisibleChoiceGroups
// ---------------------------------------------------------------------------

describe('FR-001 getVisibleChoiceGroups', () => {
  const opts = [option('a'), option('b')];
  // Deliberately unsorted.
  const gFeat4 = group('g-feat-4', opts, { levelRequired: 4 });
  const gSkill = group('g-skill', opts); // default level 1
  const gThree = group('g-three', opts, { levelRequired: 3 });
  const gSkill2 = group('g-skill-2', opts, { levelRequired: 1 });
  const gSeven = group('g-seven', opts, { levelRequired: 7 });
  const sDefault = group('s-default', opts); // default = unlockLevel (3)
  const sSeven = group('s-seven', opts, { levelRequired: 7 });
  const sFour = group('s-four', opts, { levelRequired: 4 });
  const sub = subclass('sub', 3, [], [sSeven, sDefault, sFour]);
  const cls = makeClass({
    choices: [gFeat4, gSkill, gThree, gSkill2, gSeven],
    subclasses: [sub],
  });

  it('defaults class group levelRequired to 1', () => {
    expect(ids(getVisibleChoiceGroups(cls, null, 1))).toEqual(['g-skill', 'g-skill-2']);
  });

  it('sorts class groups by level then original order and hides later groups', () => {
    expect(ids(getVisibleChoiceGroups(cls, null, 4))).toEqual([
      'g-skill',
      'g-skill-2',
      'g-three',
      'g-feat-4',
    ]);
    expect(ids(getVisibleChoiceGroups(cls, null, 20))).toEqual([
      'g-skill',
      'g-skill-2',
      'g-three',
      'g-feat-4',
      'g-seven',
    ]);
  });

  it('defaults subclass group levelRequired to subclass.unlockLevel', () => {
    const subLate = subclass('late', 5, [], [group('late-default', opts)]);
    const late = makeClass({ choices: [], subclasses: [subLate] });
    expect(ids(getVisibleChoiceGroups(late, subLate, 4))).toEqual([]);
    expect(ids(getVisibleChoiceGroups(late, subLate, 5))).toEqual(['late-default']);
  });

  it('places class groups before subclass groups at the same level', () => {
    expect(ids(getVisibleChoiceGroups(cls, sub, 3))).toEqual([
      'g-skill',
      'g-skill-2',
      'g-three',
      's-default',
    ]);
    expect(ids(getVisibleChoiceGroups(cls, sub, 7))).toEqual([
      'g-skill',
      'g-skill-2',
      'g-three',
      's-default',
      'g-feat-4',
      's-four',
      'g-seven',
      's-seven',
    ]);
  });

  it('ignores subclass groups when no subclass is given', () => {
    expect(ids(getVisibleChoiceGroups(cls, null, 20))).not.toContain('s-default');
  });

  it('handles a subclass without a choices property', () => {
    const noChoices = subclass('no-choices', 3, []);
    expect(noChoices.choices).toBeUndefined();
    expect(ids(getVisibleChoiceGroups(cls, noChoices, 3))).toEqual([
      'g-skill',
      'g-skill-2',
      'g-three',
    ]);
  });

  it('returns the original group objects, not copies', () => {
    const result = getVisibleChoiceGroups(cls, sub, 20);
    expect(result.find((g) => g.id === 'g-skill')).toBe(gSkill);
    expect(result.find((g) => g.id === 's-default')).toBe(sDefault);
    expect(result.find((g) => g.id === 'g-skill')?.options).toBe(opts);
  });

  it('does not mutate the class or subclass choice arrays', () => {
    getVisibleChoiceGroups(cls, sub, 20);
    expect(ids(cls.choices)).toEqual(['g-feat-4', 'g-skill', 'g-three', 'g-skill-2', 'g-seven']);
    expect(ids(sub.choices ?? [])).toEqual(['s-seven', 's-default', 's-four']);
  });

  it('returns an empty list for a class without choices', () => {
    expect(getVisibleChoiceGroups(makeClass(), null, 20)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// getAvailableChoiceOptions
// ---------------------------------------------------------------------------

describe('FR-001 getAvailableChoiceOptions', () => {
  const skillOptions = [option('athletics'), option('perception'), option('stealth')];
  const skill1 = group('x-skill', skillOptions, { poolId: 'x-skill' });
  const skill2 = group('x-skill-2', skillOptions, { poolId: 'x-skill' });
  const skill3 = group('x-skill-3', skillOptions, { poolId: 'x-skill' });
  const otherPool = group('x-expertise', skillOptions, { poolId: 'x-expertise' });
  const noPoolA = group('x-free-a', skillOptions);
  const noPoolB = group('x-free-b', skillOptions);

  it('returns every option when nothing is picked', () => {
    expect(ids(getAvailableChoiceOptions(skill1, [skill1, skill2], {}, 1))).toEqual([
      'athletics',
      'perception',
      'stealth',
    ]);
  });

  it('excludes options picked by another visible group in the same pool', () => {
    const picks = { 'x-skill': 'athletics' };
    expect(ids(getAvailableChoiceOptions(skill2, [skill1, skill2], picks, 1))).toEqual([
      'perception',
      'stealth',
    ]);
  });

  it('excludes picks from later groups in the same pool too', () => {
    const picks = { 'x-skill-2': 'stealth' };
    expect(ids(getAvailableChoiceOptions(skill1, [skill1, skill2], picks, 1))).toEqual([
      'athletics',
      'perception',
    ]);
  });

  it("never excludes the group's own pick", () => {
    const picks = { 'x-skill': 'athletics' };
    expect(ids(getAvailableChoiceOptions(skill1, [skill1, skill2], picks, 1))).toEqual([
      'athletics',
      'perception',
      'stealth',
    ]);
  });

  it('excludes picks of several pool siblings at once', () => {
    const picks = { 'x-skill': 'athletics', 'x-skill-2': 'perception' };
    expect(ids(getAvailableChoiceOptions(skill3, [skill1, skill2, skill3], picks, 1))).toEqual([
      'stealth',
    ]);
  });

  it('ignores picks from groups with a different poolId', () => {
    const picks = { 'x-expertise': 'athletics' };
    expect(ids(getAvailableChoiceOptions(skill1, [skill1, otherPool], picks, 1))).toEqual([
      'athletics',
      'perception',
      'stealth',
    ]);
  });

  it('ignores picks from same-pool groups that are not visible', () => {
    const picks = { 'x-skill-2': 'athletics' };
    // skill2 is not passed as visible (e.g. hidden by level)
    expect(ids(getAvailableChoiceOptions(skill1, [skill1], picks, 1))).toEqual([
      'athletics',
      'perception',
      'stealth',
    ]);
  });

  it('ignores picks keyed by unknown group ids', () => {
    const picks = { 'some-other-group': 'athletics' };
    expect(ids(getAvailableChoiceOptions(skill1, [skill1, skill2], picks, 1))).toEqual([
      'athletics',
      'perception',
      'stealth',
    ]);
  });

  it('never filters a group without poolId by picks', () => {
    const picks = { 'x-free-a': 'athletics', 'x-skill': 'perception' };
    expect(
      ids(getAvailableChoiceOptions(noPoolB, [noPoolA, noPoolB, skill1, skill2], picks, 1)),
    ).toEqual(['athletics', 'perception', 'stealth']);
  });

  it('does not let a group without poolId exclude options from a pooled group', () => {
    const picks = { 'x-free-a': 'athletics' };
    expect(ids(getAvailableChoiceOptions(skill1, [noPoolA, skill1], picks, 1))).toEqual([
      'athletics',
      'perception',
      'stealth',
    ]);
  });

  it('keeps repeatable options available even when picked by a same-pool group', () => {
    const featOptions = [
      option('ability-score-improvement', { repeatable: true }),
      option('tough'),
      option('alert'),
    ];
    const feat4 = group('x-feat-4', featOptions, { poolId: 'x-feat', levelRequired: 4 });
    const feat8 = group('x-feat-8', featOptions, { poolId: 'x-feat', levelRequired: 8 });
    const picks = { 'x-feat-4': 'ability-score-improvement' };
    expect(ids(getAvailableChoiceOptions(feat8, [feat4, feat8], picks, 8))).toEqual([
      'ability-score-improvement',
      'tough',
      'alert',
    ]);
    const toughPicked = { 'x-feat-4': 'tough' };
    expect(ids(getAvailableChoiceOptions(feat8, [feat4, feat8], toughPicked, 8))).toEqual([
      'ability-score-improvement',
      'alert',
    ]);
  });

  it('filters options by their levelRequired prerequisite (default 1, inclusive)', () => {
    const invocation = group('x-invocation', [
      option('pact-of-the-blade'),
      option('agonizing-blast', { levelRequired: 2 }),
      option('ascendant-step', { levelRequired: 5 }),
      option('armor-of-shadows', { levelRequired: 1 }),
    ]);
    expect(ids(getAvailableChoiceOptions(invocation, [invocation], {}, 1))).toEqual([
      'pact-of-the-blade',
      'armor-of-shadows',
    ]);
    expect(ids(getAvailableChoiceOptions(invocation, [invocation], {}, 2))).toEqual([
      'pact-of-the-blade',
      'agonizing-blast',
      'armor-of-shadows',
    ]);
    expect(ids(getAvailableChoiceOptions(invocation, [invocation], {}, 5))).toEqual([
      'pact-of-the-blade',
      'agonizing-blast',
      'ascendant-step',
      'armor-of-shadows',
    ]);
  });

  it('applies level filtering and pool exclusion together', () => {
    const invOptions = [option('pact-of-the-tome'), option('witch-sight', { levelRequired: 15 })];
    const inv1 = group('x-inv', invOptions, { poolId: 'x-inv' });
    const inv2 = group('x-inv-2', invOptions, { poolId: 'x-inv', levelRequired: 2 });
    const picks = { 'x-inv': 'pact-of-the-tome' };
    expect(ids(getAvailableChoiceOptions(inv2, [inv1, inv2], picks, 2))).toEqual([]);
    expect(ids(getAvailableChoiceOptions(inv2, [inv1, inv2], picks, 15))).toEqual(['witch-sight']);
  });

  it('returns the original option objects', () => {
    const result = getAvailableChoiceOptions(skill1, [skill1], {}, 1);
    expect(result[0]).toBe(skillOptions[0]);
  });

  it('does not mutate the group options', () => {
    getAvailableChoiceOptions(skill2, [skill1, skill2], { 'x-skill': 'athletics' }, 1);
    expect(ids(skill2.options)).toEqual(['athletics', 'perception', 'stealth']);
  });
});

// ---------------------------------------------------------------------------
// resolveEffectiveChoices
// ---------------------------------------------------------------------------

describe('FR-001 resolveEffectiveChoices', () => {
  const skillOptions = [option('athletics'), option('perception'), option('stealth')];
  const skill1 = group('y-skill', skillOptions, { poolId: 'y-skill' });
  const skill2 = group('y-skill-2', skillOptions, { poolId: 'y-skill' });
  const expertise = group('y-expertise', skillOptions, { poolId: 'y-expertise' });

  it('returns an empty record when there are no picks', () => {
    expect(resolveEffectiveChoices([skill1, skill2], {}, 1)).toEqual({});
  });

  it('returns an empty record when there are no visible groups', () => {
    expect(resolveEffectiveChoices([], { 'y-skill': 'athletics' }, 1)).toEqual({});
  });

  it('keeps valid picks of visible groups', () => {
    const picks = { 'y-skill': 'athletics', 'y-skill-2': 'stealth' };
    expect(resolveEffectiveChoices([skill1, skill2], picks, 1)).toEqual(picks);
  });

  it('omits visible groups without a pick', () => {
    expect(resolveEffectiveChoices([skill1, skill2], { 'y-skill-2': 'stealth' }, 1)).toEqual({
      'y-skill-2': 'stealth',
    });
  });

  it('drops picks of groups that are not visible (hidden or unknown)', () => {
    const picks = { 'y-skill': 'athletics', 'y-skill-2': 'stealth', 'not-a-group': 'perception' };
    expect(resolveEffectiveChoices([skill1], picks, 1)).toEqual({ 'y-skill': 'athletics' });
  });

  it('drops picks whose option does not exist in the group', () => {
    const picks = { 'y-skill': 'arcana', 'y-skill-2': '' };
    expect(resolveEffectiveChoices([skill1, skill2], picks, 1)).toEqual({});
  });

  it('drops level-ineligible picks', () => {
    const inv = group('y-invocation', [
      option('pact-of-the-chain'),
      option('agonizing-blast', { levelRequired: 2 }),
    ]);
    expect(resolveEffectiveChoices([inv], { 'y-invocation': 'agonizing-blast' }, 1)).toEqual({});
    expect(resolveEffectiveChoices([inv], { 'y-invocation': 'agonizing-blast' }, 2)).toEqual({
      'y-invocation': 'agonizing-blast',
    });
  });

  it('keeps only the earlier group when two groups in a pool pick the same option', () => {
    const picks = { 'y-skill': 'athletics', 'y-skill-2': 'athletics' };
    expect(resolveEffectiveChoices([skill1, skill2], picks, 1)).toEqual({
      'y-skill': 'athletics',
    });
  });

  it('uses visibleGroups order (not record key order) to decide which duplicate wins', () => {
    const picks = { 'y-skill': 'athletics', 'y-skill-2': 'athletics' };
    expect(resolveEffectiveChoices([skill2, skill1], picks, 1)).toEqual({
      'y-skill-2': 'athletics',
    });
  });

  it('keeps a later duplicate when the earlier pick was not kept (invalid there)', () => {
    const early = group('z-early', [option('athletics', { levelRequired: 5 })], { poolId: 'z' });
    const later = group('z-later', [option('athletics')], { poolId: 'z' });
    const picks = { 'z-early': 'athletics', 'z-later': 'athletics' };
    expect(resolveEffectiveChoices([early, later], picks, 1)).toEqual({ 'z-later': 'athletics' });
    expect(resolveEffectiveChoices([early, later], picks, 5)).toEqual({ 'z-early': 'athletics' });
  });

  it('keeps the same option in groups with different poolIds', () => {
    const picks = { 'y-skill': 'stealth', 'y-expertise': 'stealth' };
    expect(resolveEffectiveChoices([skill1, expertise], picks, 1)).toEqual(picks);
  });

  it('keeps the same option in two groups that have no poolId', () => {
    const a = group('free-a', skillOptions);
    const b = group('free-b', skillOptions);
    const picks = { 'free-a': 'perception', 'free-b': 'perception' };
    expect(resolveEffectiveChoices([a, b], picks, 1)).toEqual(picks);
  });

  it('keeps repeatable options in every group of the pool', () => {
    const featOptions = [
      option('ability-score-improvement', { repeatable: true }),
      option('tough'),
    ];
    const f4 = group('y-feat-4', featOptions, { poolId: 'y-feat', levelRequired: 4 });
    const f8 = group('y-feat-8', featOptions, { poolId: 'y-feat', levelRequired: 8 });
    const f12 = group('y-feat-12', featOptions, { poolId: 'y-feat', levelRequired: 12 });
    const picks = {
      'y-feat-4': 'ability-score-improvement',
      'y-feat-8': 'ability-score-improvement',
      'y-feat-12': 'ability-score-improvement',
    };
    expect(resolveEffectiveChoices([f4, f8, f12], picks, 12)).toEqual(picks);

    const toughTwice = { 'y-feat-4': 'tough', 'y-feat-8': 'tough' };
    expect(resolveEffectiveChoices([f4, f8], toughTwice, 8)).toEqual({ 'y-feat-4': 'tough' });
  });

  it('does not mutate the picks record', () => {
    const picks = { 'y-skill': 'athletics', 'y-skill-2': 'athletics' };
    resolveEffectiveChoices([skill1, skill2], picks, 1);
    expect(picks).toEqual({ 'y-skill': 'athletics', 'y-skill-2': 'athletics' });
  });

  it('composes with getVisibleChoiceGroups to drop picks of groups hidden by level', () => {
    const wm = group('k-weapon-mastery', [option('longsword'), option('greataxe')], {
      poolId: 'k-weapon-mastery',
    });
    const wm2 = group('k-weapon-mastery-2', [option('longsword'), option('greataxe')], {
      poolId: 'k-weapon-mastery',
      levelRequired: 4,
    });
    const sub = subclass('k-sub', 3, [], [group('k-sub-choice', [option('one'), option('two')])]);
    const cls = makeClass({ choices: [wm2, wm], subclasses: [sub] });
    const picks = {
      'k-weapon-mastery': 'longsword',
      'k-weapon-mastery-2': 'greataxe',
      'k-sub-choice': 'two',
    };

    const atOne = getVisibleChoiceGroups(cls, getUnlockedSubclass(cls, 1), 1);
    expect(resolveEffectiveChoices(atOne, picks, 1)).toEqual({ 'k-weapon-mastery': 'longsword' });

    const atThree = getVisibleChoiceGroups(cls, getUnlockedSubclass(cls, 3), 3);
    expect(resolveEffectiveChoices(atThree, picks, 3)).toEqual({
      'k-weapon-mastery': 'longsword',
      'k-sub-choice': 'two',
    });

    const atFour = getVisibleChoiceGroups(cls, getUnlockedSubclass(cls, 4), 4);
    expect(resolveEffectiveChoices(atFour, picks, 4)).toEqual(picks);
  });
});

// ---------------------------------------------------------------------------
// FR-002 Tough via class feats
// ---------------------------------------------------------------------------

describe('FR-002 CharacterDerivationEngine counts a class choice option "tough"', () => {
  const ABILITIES: AbilityScoresMap = {
    STR: { base: 15, bonus: 0, otherModifier: 0, overrideScore: null },
    DEX: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
    CON: { base: 14, bonus: 0, otherModifier: 0, overrideScore: null }, // +2
    INT: { base: 8, bonus: 0, otherModifier: 0, overrideScore: null },
    WIS: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
    CHA: { base: 12, bonus: 0, otherModifier: 0, overrideScore: null },
  };

  const SPECIES: SpeciesDto = {
    id: 'human',
    name: 'Human',
    source: 'srd-2024',
    speedFt: 30,
    size: 'Medium',
    lore: 'Adaptable.',
    artworkKey: null,
    features: [],
    choices: [],
  };

  const BACKGROUND: BackgroundDto = {
    id: 'soldier',
    name: 'Soldier',
    source: 'srd-2024',
    originFeatName: 'Savage Attacker',
    originLore: 'Trained for war.',
    features: [],
    abilityBonusOptions: ['STR', 'DEX', 'CON'],
    skillProficiencies: ['athletics', 'intimidation'],
    choices: [],
  };

  const FIGHTER = makeClass({ id: 'fighter', name: 'Fighter', hitDie: 10 });

  function maxHpAt(
    level: number,
    classChoices: Record<string, string[]>,
    background: BackgroundDto = BACKGROUND,
  ): number {
    return new CharacterDerivationEngine().derive({
      level,
      abilityScores: ABILITIES,
      species: SPECIES,
      classRules: FIGHTER,
      background,
      choices: { speciesChoices: {}, classChoices, backgroundChoices: {}, subclassId: null },
      equipment: [],
    }).maxHp;
  }

  it('adds +2 HP per level when a class feat group picked "tough"', () => {
    const without = maxHpAt(4, {});
    // d10, CON +2: 12 + 3 * (6 + 2) = 36
    expect(without).toBe(36);
    expect(maxHpAt(4, { 'fighter-feat-4': ['tough'] })).toBe(without + 2 * 4);
  });

  it('scales the Tough bonus with level', () => {
    const without = maxHpAt(8, {});
    expect(maxHpAt(8, { 'fighter-feat-4': ['tough'] }) - without).toBe(16);
  });

  it('does not add the bonus for other class feats', () => {
    expect(maxHpAt(4, { 'fighter-feat-4': ['ability-score-improvement'] })).toBe(maxHpAt(4, {}));
  });

  it('does not double the bonus when Tough is also the background origin feat', () => {
    const toughBackground: BackgroundDto = { ...BACKGROUND, originFeatName: 'Tough' };
    expect(maxHpAt(4, {}, toughBackground)).toBe(36 + 8);
    expect(maxHpAt(4, { 'fighter-feat-4': ['tough'] }, toughBackground)).toBe(36 + 8);
  });
});
