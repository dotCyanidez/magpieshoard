import type {
  CharacterDetailDto,
  ClassDto,
  RulesChoiceGroupDto,
  RulesChoiceOptionDto,
} from '@magpies-hoard/domain';
import { describe, expect, it, vi } from 'vitest';
import type { IBuilderCharacterModel } from '../../src/models/characterModel.js';
import {
  BUILDER_DRAFT_STORAGE_KEY,
  DraftStorageModel,
  type StorageLike,
} from '../../src/models/draftStorageModel.js';
import type { IRulesModel } from '../../src/models/rulesModel.js';
import { BuilderViewModel } from '../../src/viewmodels/builderViewModel.js';

/**
 * Spec 004 FR-003 — BuilderViewModel class features, subclass and level-gated choices.
 */

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      store.delete(key);
    }),
  };
}

const SKILL_OPTIONS: RulesChoiceOptionDto[] = [
  { id: 'animal-handling', label: 'Animal Handling', tooltip: 'Calm and read animals.' },
  { id: 'athletics', label: 'Athletics', tooltip: 'Climb, jump and swim.' },
  { id: 'intimidation', label: 'Intimidation', tooltip: 'Frighten others.' },
  { id: 'perception', label: 'Perception', tooltip: 'Notice things.' },
];

const MASTERY_OPTIONS: RulesChoiceOptionDto[] = [
  { id: 'greataxe', label: 'Greataxe (Cleave)', tooltip: 'Hit a second creature.' },
  { id: 'handaxe', label: 'Handaxe (Vex)', tooltip: 'Gain Advantage on your next attack.' },
  { id: 'javelin', label: 'Javelin (Slow)', tooltip: 'Reduce the target Speed.' },
];

const FEAT_OPTIONS: RulesChoiceOptionDto[] = [
  {
    id: 'ability-score-improvement',
    label: 'Ability Score Improvement',
    tooltip: 'Increase ability scores.',
    repeatable: true,
  },
  { id: 'tough', label: 'Tough', tooltip: '+2 Hit Points per level.' },
  { id: 'alert', label: 'Alert', tooltip: 'Add Proficiency Bonus to Initiative.' },
  { id: 'boon-of-fate', label: 'Boon of Fate', tooltip: 'Epic only.', levelRequired: 19 },
];

const SKILL_1: RulesChoiceGroupDto = {
  id: 'barbarian-skill',
  label: 'Skill Proficiency 1',
  count: 1,
  poolId: 'barbarian-skill',
  sourceFeature: 'Skill Proficiencies',
  options: SKILL_OPTIONS,
};

// Deliberately unsorted: the ViewModel must order visible groups by level.
const BARBARIAN_CHOICES: RulesChoiceGroupDto[] = [
  SKILL_1,
  {
    id: 'barbarian-weapon-mastery-2',
    label: 'Weapon Mastery 2',
    count: 1,
    levelRequired: 4,
    poolId: 'barbarian-weapon-mastery',
    sourceFeature: 'Weapon Mastery',
    options: MASTERY_OPTIONS,
  },
  {
    id: 'barbarian-skill-2',
    label: 'Skill Proficiency 2',
    count: 1,
    levelRequired: 1,
    poolId: 'barbarian-skill',
    sourceFeature: 'Skill Proficiencies',
    options: SKILL_OPTIONS,
  },
  {
    id: 'barbarian-weapon-mastery',
    label: 'Weapon Mastery 1',
    count: 1,
    poolId: 'barbarian-weapon-mastery',
    sourceFeature: 'Weapon Mastery',
    options: MASTERY_OPTIONS,
  },
  {
    id: 'barbarian-primal-knowledge',
    label: 'Primal Knowledge',
    count: 1,
    levelRequired: 3,
    poolId: 'barbarian-skill',
    sourceFeature: 'Primal Knowledge',
    options: SKILL_OPTIONS,
  },
  {
    id: 'barbarian-feat-4',
    label: 'Ability Score Improvement (Level 4)',
    count: 1,
    levelRequired: 4,
    poolId: 'barbarian-feat',
    sourceFeature: 'Ability Score Improvement',
    options: FEAT_OPTIONS,
  },
  {
    id: 'barbarian-feat-8',
    label: 'Ability Score Improvement (Level 8)',
    count: 1,
    levelRequired: 8,
    poolId: 'barbarian-feat',
    sourceFeature: 'Ability Score Improvement',
    options: FEAT_OPTIONS,
  },
];

function feature(id: string, name: string, levelRequired?: number) {
  return {
    id,
    name,
    summary: `${name} summary.`,
    description: `${name} description.`,
    ...(levelRequired !== undefined ? { levelRequired } : {}),
  };
}

const BARBARIAN: ClassDto = {
  id: 'barbarian',
  name: 'Barbarian',
  source: 'srd-2024',
  hitDie: 12,
  keyStats: ['STR', 'CON'],
  savingThrowProficiencies: ['STR', 'CON'],
  spellcastingAbility: null,
  spellSlotRecovery: 'none',
  unarmoredDefenseAbility: 'CON',
  lore: 'Fury made flesh.',
  artworkKey: null,
  features: [
    feature('barbarian-extra-attack', 'Extra Attack', 5),
    feature('barbarian-rage', 'Rage', 1),
    feature('barbarian-unarmored-defense', 'Unarmored Defense'),
    feature('barbarian-danger-sense', 'Danger Sense', 2),
    feature('barbarian-primal-knowledge', 'Primal Knowledge', 3),
    feature('barbarian-asi-4', 'Ability Score Improvement', 4),
  ],
  subclasses: [
    {
      id: 'path-of-the-berserker',
      name: 'Path of the Berserker',
      unlockLevel: 3,
      summary: 'Channel rage into violent fury.',
      features: [
        feature('berserker-mindless-rage', 'Mindless Rage', 6),
        feature('berserker-frenzy', 'Frenzy'),
      ],
    },
    {
      id: 'path-of-the-wild-heart',
      name: 'Path of the Wild Heart',
      unlockLevel: 3,
      summary: 'Walk in community with the animal world.',
      features: [feature('wild-heart-rage-of-the-wilds', 'Rage of the Wilds', 3)],
      choices: [
        {
          id: 'wild-heart-animal',
          label: 'Rage of the Wilds',
          count: 1,
          sourceFeature: 'Rage of the Wilds',
          options: [
            { id: 'bear', label: 'Bear', tooltip: 'Resistance while raging.' },
            { id: 'eagle', label: 'Eagle', tooltip: 'Dash and Disengage.' },
            { id: 'wolf', label: 'Wolf', tooltip: 'Allies gain Advantage.' },
          ],
        },
      ],
    },
  ],
  choices: BARBARIAN_CHOICES,
};

const WIZARD: ClassDto = {
  id: 'wizard',
  name: 'Wizard',
  source: 'srd-2024',
  hitDie: 6,
  keyStats: ['INT'],
  savingThrowProficiencies: ['INT', 'WIS'],
  spellcastingAbility: null,
  spellSlotRecovery: 'long_rest',
  unarmoredDefenseAbility: null,
  lore: 'Scholar of magic.',
  artworkKey: null,
  features: [feature('wizard-arcane-recovery', 'Arcane Recovery', 1)],
  subclasses: [],
  choices: [],
};

function createMockRulesModel(): IRulesModel {
  return {
    getSpecies: vi.fn().mockResolvedValue([]),
    getClasses: vi.fn().mockResolvedValue([BARBARIAN, WIZARD]),
    getSpells: vi.fn().mockResolvedValue([]),
    getBackgrounds: vi.fn().mockResolvedValue([]),
    getItems: vi.fn().mockResolvedValue([]),
  };
}

async function createVm(
  storage: StorageLike = createMemoryStorage(),
  characterModel: IBuilderCharacterModel = { create: vi.fn() },
): Promise<BuilderViewModel> {
  const vm = new BuilderViewModel(
    createMockRulesModel(),
    characterModel,
    new DraftStorageModel(storage),
  );
  await vm.loadClasses();
  return vm;
}

const groupIds = (groups: ReadonlyArray<{ id: string }>): string[] => groups.map((g) => g.id);
const optionIdsOf = (vm: BuilderViewModel, groupId: string): string[] =>
  (vm.getSnapshot().visibleClassChoiceGroups.find((g) => g.id === groupId)?.options ?? []).map(
    (o) => o.id,
  );
const skillProficient = (vm: BuilderViewModel, skillId: string): boolean =>
  vm.characterSummary.skills.find((s) => s.id === skillId)?.proficient ?? false;

function fillLevelOneChoices(vm: BuilderViewModel): void {
  vm.setClassChoice('barbarian-skill', 'athletics');
  vm.setClassChoice('barbarian-skill-2', 'perception');
  vm.setClassChoice('barbarian-weapon-mastery', 'greataxe');
}

describe('Spec 004 FR-003 — BuilderViewModel class features & choices', () => {
  describe('snapshot fields', () => {
    it('are empty/null before a class is selected', async () => {
      const vm = await createVm();
      const snap = vm.getSnapshot();
      expect(snap.selectedSubclassId).toBeNull();
      expect(snap.activeSubclass).toBeNull();
      expect(snap.subclassUnlockLevel).toBeNull();
      expect(snap.unlockedClassFeatures).toEqual([]);
      expect(snap.visibleClassChoiceGroups).toEqual([]);
      expect(snap.missingClassChoiceLabels).toEqual([]);
      expect(snap.canContinueFromClass).toBe(false);
    });

    it('at Level 1 expose level-1 features, the subclass unlock level and only level-1 groups', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      const snap = vm.getSnapshot();

      expect(snap.selectedSubclassId).toBeNull();
      expect(snap.subclassUnlockLevel).toBe(3);
      expect(snap.activeSubclass).toBeNull();
      expect(snap.unlockedClassFeatures.map((e) => [e.feature.id, e.source, e.level])).toEqual([
        ['barbarian-rage', 'class', 1],
        ['barbarian-unarmored-defense', 'class', 1],
      ]);
      expect(groupIds(snap.visibleClassChoiceGroups)).toEqual([
        'barbarian-skill',
        'barbarian-skill-2',
        'barbarian-weapon-mastery',
      ]);
      expect(snap.missingClassChoiceLabels).toEqual([
        'Skill Proficiency 1',
        'Skill Proficiency 2',
        'Weapon Mastery 1',
      ]);
      expect(snap.canContinueFromClass).toBe(false);
    });

    it('at Level 3 activate the first subclass and list its features after class features of the same level', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      vm.setPreviewLevel(3);
      const snap = vm.getSnapshot();

      expect(snap.selectedSubclassId).toBeNull();
      expect(snap.activeSubclass?.id).toBe('path-of-the-berserker');
      expect(snap.unlockedClassFeatures.map((e) => [e.feature.id, e.source, e.level])).toEqual([
        ['barbarian-rage', 'class', 1],
        ['barbarian-unarmored-defense', 'class', 1],
        ['barbarian-danger-sense', 'class', 2],
        ['barbarian-primal-knowledge', 'class', 3],
        ['berserker-frenzy', 'subclass', 3],
      ]);
    });

    it('order visible groups by level (class before subclass at the same level)', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      vm.setSubclass('path-of-the-wild-heart');
      vm.setPreviewLevel(8);
      expect(groupIds(vm.getSnapshot().visibleClassChoiceGroups)).toEqual([
        'barbarian-skill',
        'barbarian-skill-2',
        'barbarian-weapon-mastery',
        'barbarian-primal-knowledge',
        'wild-heart-animal',
        'barbarian-weapon-mastery-2',
        'barbarian-feat-4',
        'barbarian-feat-8',
      ]);
    });

    it('visible groups are copies whose options exclude non-repeatable picks of the same pool', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      vm.setClassChoice('barbarian-skill', 'athletics');
      const snap = vm.getSnapshot();

      const skill2 = snap.visibleClassChoiceGroups.find((g) => g.id === 'barbarian-skill-2');
      expect(skill2).toMatchObject({
        id: 'barbarian-skill-2',
        label: 'Skill Proficiency 2',
        poolId: 'barbarian-skill',
        sourceFeature: 'Skill Proficiencies',
      });
      expect(skill2?.options.map((o) => o.id)).toEqual([
        'animal-handling',
        'intimidation',
        'perception',
      ]);
      // own pick stays available in its own group
      expect(optionIdsOf(vm, 'barbarian-skill')).toContain('athletics');

      // copies: the class data is untouched
      const original = vm.selectedClass!.choices.find((g) => g.id === 'barbarian-skill-2')!;
      expect(skill2).not.toBe(original);
      expect(original.options.map((o) => o.id)).toEqual(SKILL_OPTIONS.map((o) => o.id));
    });

    it('options respect level prerequisites and repeatable options stay available', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      vm.setPreviewLevel(8);
      expect(optionIdsOf(vm, 'barbarian-feat-4')).not.toContain('boon-of-fate');

      vm.setClassChoice('barbarian-feat-4', 'ability-score-improvement');
      expect(optionIdsOf(vm, 'barbarian-feat-8')).toContain('ability-score-improvement');

      vm.setClassChoice('barbarian-feat-4', 'tough');
      expect(optionIdsOf(vm, 'barbarian-feat-8')).not.toContain('tough');
      expect(optionIdsOf(vm, 'barbarian-feat-8')).toContain('alert');
    });

    it('a class without subclasses or choices has no unlock level, no groups and can continue', async () => {
      const vm = await createVm();
      vm.selectClass('wizard');
      const snap = vm.getSnapshot();
      expect(snap.subclassUnlockLevel).toBeNull();
      expect(snap.activeSubclass).toBeNull();
      expect(snap.unlockedClassFeatures.map((e) => e.feature.id)).toEqual([
        'wizard-arcane-recovery',
      ]);
      expect(snap.visibleClassChoiceGroups).toEqual([]);
      expect(snap.missingClassChoiceLabels).toEqual([]);
      expect(snap.canContinueFromClass).toBe(true);
    });
  });

  describe('canContinueFromClass', () => {
    it('requires every visible group and ignores hidden groups', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      fillLevelOneChoices(vm);
      expect(vm.getSnapshot().missingClassChoiceLabels).toEqual([]);
      expect(vm.canContinueFromClass).toBe(true);
      expect(vm.getSnapshot().canContinueFromClass).toBe(true);

      vm.setPreviewLevel(4);
      expect(vm.canContinueFromClass).toBe(false);
      expect(vm.getSnapshot().missingClassChoiceLabels).toEqual([
        'Primal Knowledge',
        'Weapon Mastery 2',
        'Ability Score Improvement (Level 4)',
      ]);

      vm.setClassChoice('barbarian-primal-knowledge', 'intimidation');
      vm.setClassChoice('barbarian-weapon-mastery-2', 'handaxe');
      vm.setClassChoice('barbarian-feat-4', 'alert');
      expect(vm.getSnapshot().missingClassChoiceLabels).toEqual([]);
      expect(vm.canContinueFromClass).toBe(true);

      // Lowering the level hides groups again; they must not block.
      vm.setPreviewLevel(1);
      expect(vm.canContinueFromClass).toBe(true);
      expect(groupIds(vm.getSnapshot().visibleClassChoiceGroups)).toHaveLength(3);
    });

    it('does not count an invalid pick or a duplicate pick in the same pool', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      fillLevelOneChoices(vm);

      vm.setClassChoice('barbarian-skill', 'arcana'); // not offered by the group
      expect(vm.canContinueFromClass).toBe(false);
      expect(vm.getSnapshot().missingClassChoiceLabels).toEqual(['Skill Proficiency 1']);

      vm.setClassChoice('barbarian-skill', 'perception'); // duplicates skill-2's pick
      expect(vm.canContinueFromClass).toBe(false);
      expect(vm.getSnapshot().missingClassChoiceLabels).toEqual(['Skill Proficiency 2']);

      vm.setClassChoice('barbarian-skill-2', 'animal-handling');
      expect(vm.canContinueFromClass).toBe(true);
    });

    it('requires the active subclass groups once the subclass is unlocked', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      fillLevelOneChoices(vm);
      vm.setClassChoice('barbarian-primal-knowledge', 'intimidation');
      vm.setSubclass('path-of-the-wild-heart');

      vm.setPreviewLevel(2);
      expect(vm.canContinueFromClass).toBe(true);

      vm.setPreviewLevel(3);
      expect(vm.canContinueFromClass).toBe(false);
      expect(vm.getSnapshot().missingClassChoiceLabels).toEqual(['Rage of the Wilds']);

      vm.setClassChoice('wild-heart-animal', 'wolf');
      expect(vm.canContinueFromClass).toBe(true);
    });
  });

  describe('setClassChoice keeps raw picks across level changes', () => {
    it('restores an earlier pick when the level is raised again', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      fillLevelOneChoices(vm);
      vm.setPreviewLevel(4);
      vm.setClassChoice('barbarian-feat-4', 'alert');

      vm.setPreviewLevel(1);
      expect(vm.getSnapshot().classChoices['barbarian-feat-4']).toBe('alert');
      expect(vm.buildCreatePayload().choices?.classChoices).not.toHaveProperty('barbarian-feat-4');

      vm.setPreviewLevel(4);
      expect(vm.getSnapshot().missingClassChoiceLabels).not.toContain(
        'Ability Score Improvement (Level 4)',
      );
      expect(vm.buildCreatePayload().choices?.classChoices['barbarian-feat-4']).toEqual(['alert']);
    });
  });

  describe('setSubclass', () => {
    it('stores a subclass id of the selected class and notifies listeners', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      const listener = vi.fn();
      vm.subscribe(listener);

      vm.setSubclass('path-of-the-wild-heart');
      expect(listener).toHaveBeenCalled();
      const atOne = vm.getSnapshot();
      expect(atOne.selectedSubclassId).toBe('path-of-the-wild-heart');
      expect(atOne.activeSubclass).toBeNull(); // still below the unlock level

      vm.setPreviewLevel(3);
      const atThree = vm.getSnapshot();
      expect(atThree.activeSubclass?.id).toBe('path-of-the-wild-heart');
      const featureIds = atThree.unlockedClassFeatures.map((e) => e.feature.id);
      expect(featureIds).toContain('wild-heart-rage-of-the-wilds');
      expect(featureIds).not.toContain('berserker-frenzy');
      expect(
        atThree.unlockedClassFeatures.find((e) => e.feature.id === 'wild-heart-rage-of-the-wilds'),
      ).toMatchObject({ source: 'subclass', level: 3 });
      expect(groupIds(atThree.visibleClassChoiceGroups)).toContain('wild-heart-animal');
    });

    it('ignores ids that do not belong to the selected class', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      vm.setSubclass('champion');
      expect(vm.getSnapshot().selectedSubclassId).toBeNull();

      vm.setSubclass('path-of-the-wild-heart');
      vm.setSubclass('not-a-subclass');
      expect(vm.getSnapshot().selectedSubclassId).toBe('path-of-the-wild-heart');
    });

    it('is ignored when no class is selected', async () => {
      const vm = await createVm();
      vm.setSubclass('path-of-the-berserker');
      expect(vm.getSnapshot().selectedSubclassId).toBeNull();
    });

    it('selectClass(other) resets the subclass; re-selecting the same class keeps it', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      vm.setSubclass('path-of-the-wild-heart');
      vm.selectClass('barbarian');
      expect(vm.getSnapshot().selectedSubclassId).toBe('path-of-the-wild-heart');

      vm.selectClass('wizard');
      expect(vm.getSnapshot().selectedSubclassId).toBeNull();
      expect(vm.getSnapshot().activeSubclass).toBeNull();

      vm.selectClass('barbarian');
      vm.setPreviewLevel(3);
      expect(vm.getSnapshot().selectedSubclassId).toBeNull();
      expect(vm.getSnapshot().activeSubclass?.id).toBe('path-of-the-berserker');
    });
  });

  describe('buildCreatePayload', () => {
    it('carries the active subclass at Level 3+ and null below the unlock level', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      vm.setSubclass('path-of-the-wild-heart');

      vm.setPreviewLevel(2);
      let payload = vm.buildCreatePayload();
      expect(payload.subclassIndex).toBeNull();
      expect(payload.choices?.subclassId).toBeNull();

      vm.setPreviewLevel(3);
      payload = vm.buildCreatePayload();
      expect(payload.subclassIndex).toBe('path-of-the-wild-heart');
      expect(payload.choices?.subclassId).toBe('path-of-the-wild-heart');
    });

    it('uses the default (first) subclass when none was chosen', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      vm.setPreviewLevel(5);
      const payload = vm.buildCreatePayload();
      expect(payload.subclassIndex).toBe('path-of-the-berserker');
      expect(payload.choices?.subclassId).toBe('path-of-the-berserker');
    });

    it('saves only the effective picks of visible groups, each wrapped as [optionId]', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      vm.setClassChoice('barbarian-skill', 'athletics');
      vm.setClassChoice('barbarian-skill-2', 'athletics'); // duplicate in pool -> dropped
      vm.setClassChoice('barbarian-weapon-mastery', 'greataxe');
      vm.setClassChoice('barbarian-primal-knowledge', 'perception'); // hidden at L1
      vm.setClassChoice('barbarian-feat-4', 'tough'); // hidden at L1
      vm.setClassChoice('wild-heart-animal', 'bear'); // subclass not active
      vm.setClassChoice('unknown-group', 'whatever'); // not a group of the class

      expect(vm.buildCreatePayload().choices?.classChoices).toEqual({
        'barbarian-skill': ['athletics'],
        'barbarian-weapon-mastery': ['greataxe'],
      });

      vm.setSubclass('path-of-the-wild-heart');
      vm.setPreviewLevel(4);
      expect(vm.buildCreatePayload().choices?.classChoices).toEqual({
        'barbarian-skill': ['athletics'],
        'barbarian-weapon-mastery': ['greataxe'],
        'barbarian-primal-knowledge': ['perception'],
        'wild-heart-animal': ['bear'],
        'barbarian-feat-4': ['tough'],
      });
    });
  });

  describe('characterSummary uses effective class picks', () => {
    it('counts a skill from a visible group but not from a hidden group', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      vm.setClassChoice('barbarian-skill', 'intimidation');
      vm.setClassChoice('barbarian-primal-knowledge', 'perception'); // hidden at L1

      expect(skillProficient(vm, 'intimidation')).toBe(true);
      expect(skillProficient(vm, 'perception')).toBe(false);

      vm.setPreviewLevel(3);
      expect(skillProficient(vm, 'perception')).toBe(true);
    });

    it('does not count an invalid pick as a skill proficiency', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      vm.setClassChoice('barbarian-skill', 'stealth'); // not offered by the group
      expect(skillProficient(vm, 'stealth')).toBe(false);
    });

    it('adds Tough (+2 HP per level) only when the feat group is visible', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      vm.setPreviewLevel(4);
      vm.setClassChoice('barbarian-feat-4', 'alert');
      const baselineAt4 = vm.characterSummary.maxHp;

      vm.setClassChoice('barbarian-feat-4', 'tough');
      expect(vm.characterSummary.maxHp).toBe(baselineAt4 + 8);
      expect(vm.getSnapshot().characterSummary.maxHp).toBe(baselineAt4 + 8);

      vm.setPreviewLevel(3); // feat group hidden -> no Tough
      const atThree = vm.characterSummary.maxHp;
      vm.setClassChoice('barbarian-feat-4', 'alert');
      expect(vm.characterSummary.maxHp).toBe(atThree);
    });
  });

  describe('editing an existing character', () => {
    function savedBarbarian(): CharacterDetailDto {
      return {
        id: '22222222-2222-4222-8222-222222222222',
        userId: 'user-1',
        name: 'Grukka',
        speciesId: 'human',
        classId: 'barbarian',
        level: 4,
        backgroundId: 'soldier',
        choices: {
          speciesChoices: {},
          classChoices: {
            'barbarian-skill': ['athletics'],
            'barbarian-skill-2': ['perception'],
            'barbarian-weapon-mastery': ['greataxe'],
            'barbarian-primal-knowledge': ['intimidation'],
            'barbarian-weapon-mastery-2': ['handaxe'],
            'barbarian-feat-4': ['tough'],
            'wild-heart-animal': ['wolf'],
          },
          backgroundChoices: {},
          subclassId: 'path-of-the-wild-heart',
        },
        abilityScores: {
          STR: { base: 15, bonus: 0, otherModifier: 0, overrideScore: null },
          DEX: { base: 14, bonus: 0, otherModifier: 0, overrideScore: null },
          CON: { base: 13, bonus: 0, otherModifier: 0, overrideScore: null },
          INT: { base: 12, bonus: 0, otherModifier: 0, overrideScore: null },
          WIS: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
          CHA: { base: 8, bonus: 0, otherModifier: 0, overrideScore: null },
        },
        story: {
          useAlignment: false,
          alignment: null,
          hair: '',
          skin: '',
          eyes: '',
          height: '',
          age: '',
          gender: '',
          backstory: '',
        },
        equipment: [],
        spells: { knownSpellIds: [], preparedSpellIds: [] },
        liveState: {
          currentHp: 40,
          tempHp: 0,
          expendedHitDice: 0,
          deathSaves: { successes: 0, failures: 0 },
          expendedSpellSlots: {},
          expendedFeatures: {},
          savingThrowProficiencyOverrides: {},
          currency: { gp: 10, sp: 0, cp: 0 },
        },
        derived: {} as CharacterDetailDto['derived'],
        createdAt: '2026-12-29T00:00:00.000Z',
        updatedAt: '2026-12-29T00:00:00.000Z',
      };
    }

    it('restores the saved subclass and class choices', async () => {
      const saved = savedBarbarian();
      const characterModel: IBuilderCharacterModel = {
        create: vi.fn(),
        getById: vi.fn().mockResolvedValue(saved),
      };
      const vm = await createVm(createMemoryStorage(), characterModel);

      await vm.loadCharacterForEdit(saved.id);
      const snap = vm.getSnapshot();

      expect(snap.selectedSubclassId).toBe('path-of-the-wild-heart');
      expect(snap.activeSubclass?.id).toBe('path-of-the-wild-heart');
      expect(snap.classChoices['wild-heart-animal']).toBe('wolf');
      expect(snap.missingClassChoiceLabels).toEqual([]);
      expect(snap.canContinueFromClass).toBe(true);

      const payload = vm.buildCreatePayload();
      expect(payload.subclassIndex).toBe('path-of-the-wild-heart');
      expect(payload.choices?.subclassId).toBe('path-of-the-wild-heart');
      expect(payload.choices?.classChoices['wild-heart-animal']).toEqual(['wolf']);
      expect(vm.buildUpdateRequest().choices.subclassId).toBe('path-of-the-wild-heart');
    });

    it('lets the user switch subclass while editing (dropping the old subclass choices)', async () => {
      const saved = savedBarbarian();
      const characterModel: IBuilderCharacterModel = {
        create: vi.fn(),
        getById: vi.fn().mockResolvedValue(saved),
      };
      const vm = await createVm(createMemoryStorage(), characterModel);
      await vm.loadCharacterForEdit(saved.id);

      vm.setSubclass('path-of-the-berserker');
      const request = vm.buildUpdateRequest();
      expect(request.choices.subclassId).toBe('path-of-the-berserker');
      expect(request.choices.classChoices).not.toHaveProperty('wild-heart-animal');
      expect(vm.buildCreatePayload().subclassIndex).toBe('path-of-the-berserker');
    });
  });

  describe('session draft persistence', () => {
    it('persists selectedSubclassId and restores it in a fresh ViewModel', async () => {
      const storage = createMemoryStorage();
      const vm = await createVm(storage);
      vm.selectClass('barbarian');
      vm.setPreviewLevel(3);
      vm.setSubclass('path-of-the-wild-heart');

      const draft = new DraftStorageModel(storage).load();
      expect(
        (draft?.builderState as { selectedSubclassId?: string | null } | undefined)
          ?.selectedSubclassId,
      ).toBe('path-of-the-wild-heart');

      const restored = await createVm(storage);
      const snap = restored.getSnapshot();
      expect(snap.selectedSubclassId).toBe('path-of-the-wild-heart');
      expect(snap.previewLevel).toBe(3);
      expect(snap.activeSubclass?.id).toBe('path-of-the-wild-heart');
    });

    it('restores null from an old draft without selectedSubclassId', async () => {
      const storage = createMemoryStorage();
      storage.setItem(
        BUILDER_DRAFT_STORAGE_KEY,
        JSON.stringify({
          payload: {
            name: 'Old Draft',
            level: 3,
            speciesIndex: 'human',
            subspeciesIndex: null,
            classIndex: 'barbarian',
            subclassIndex: null,
            backgroundIndex: 'soldier',
            bio: {
              useAlignment: false,
              alignmentIndex: null,
              hair: null,
              skin: null,
              eyes: null,
              height: null,
              age: null,
              gender: null,
              backstory: null,
            },
            abilityScores: [],
          },
          pendingAutoSave: false,
          savedAt: '2026-12-01T00:00:00.000Z',
          builderState: {
            selectedSpeciesId: null,
            speciesChoices: {},
            selectedClassId: 'barbarian',
            previewLevel: 3,
            classChoices: { 'barbarian-skill': 'athletics' },
            selectedSpellIds: [],
            selectedBackgroundId: null,
            backgroundChoices: {},
            characterName: 'Old Draft',
            story: {
              useAlignment: false,
              alignment: null,
              hair: '',
              skin: '',
              eyes: '',
              height: '',
              age: '',
              gender: '',
              backstory: '',
            },
            abilityMode: 'point-buy',
            classEquipmentOption: 'A',
            backgroundEquipmentOption: 'A',
            customInventoryItemIds: [],
          },
        }),
      );

      const vm = await createVm(storage);
      const snap = vm.getSnapshot();
      expect(snap.selectedClassId).toBe('barbarian');
      expect(snap.selectedSubclassId).toBeNull();
      expect(snap.activeSubclass?.id).toBe('path-of-the-berserker');
    });

    it('resetDraft clears the selected subclass', async () => {
      const vm = await createVm();
      vm.selectClass('barbarian');
      vm.setSubclass('path-of-the-wild-heart');
      vm.resetDraft();
      expect(vm.getSnapshot().selectedSubclassId).toBeNull();
    });
  });
});
