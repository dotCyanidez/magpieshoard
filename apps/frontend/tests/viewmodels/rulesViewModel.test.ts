import { describe, expect, it, vi } from 'vitest';
import type {
  RulesActionDto,
  RulesConditionDto,
  RulesReferenceDto,
  RulesTopicDto,
} from '@magpies-hoard/domain';
import type { IRulesReferenceModel } from '../../src/models/rulesReferenceModel.js';
import {
  ALL_CHAPTER_ID,
  POPULAR_SEARCHES,
  RulesViewModel,
  type RulesSnapshot,
} from '../../src/viewmodels/rulesViewModel.js';

/*
 * RED tests for spec 002 — Rules Reference Page, ViewModel contract
 * (specs/002-rules-reference/spec.md → "ViewModel — apps/frontend/src/viewmodels/rulesViewModel.ts").
 *
 * The fixture is a trimmed, spec-consistent RulesReferenceDto: the 6 chapters and 6 topics of
 * FR-R02/FR-R03, plus a subset of the FR-R04 conditions and FR-R05 actions. Search tests use words
 * that occur in exactly one searchable field of the fixture.
 */

const ADVANTAGE: RulesTopicDto = {
  id: 'advantage',
  chapterId: 'basics',
  name: 'Advantage',
  keyValue: '2d20',
  summary: 'Use two d20s and keep the higher result. Disadvantage means you keep the lower.',
  details: [
    'If you have both Advantage and Disadvantage on the same d20 test, they cancel out.',
    'Several sources of Advantage still only give you one extra d20.',
  ],
};

const DIFFICULTY_CLASS: RulesTopicDto = {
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
};

const DEATH_SAVES: RulesTopicDto = {
  id: 'death-saves',
  chapterId: 'combat',
  name: 'Death saves',
  keyValue: 'DC 10',
  summary: 'At 0 hit points you make a d20 save at the start of each of your turns.',
  details: [
    'Three successes and you become stable; three failures and you are dead.',
    'A natural 20 brings you back with 1 hit point.',
  ],
};

const CONCENTRATION: RulesTopicDto = {
  id: 'concentration',
  chapterId: 'spellcasting',
  name: 'Concentration',
  keyValue: 'CON',
  summary: 'Some spells last only as long as you keep your focus on them.',
  details: ['Taking damage forces a Constitution saving throw against half the damage taken.'],
};

const COVER: RulesTopicDto = {
  id: 'cover',
  chapterId: 'combat',
  name: 'Cover',
  keyValue: '+2 / +5',
  summary: 'Obstacles between you and an attacker make you harder to hit.',
  details: [
    'Half cover gives +2 to AC and Dexterity saving throws; three-quarters cover gives +5.',
    'Total cover means you cannot be targeted directly.',
  ],
};

const RESTING: RulesTopicDto = {
  id: 'resting',
  chapterId: 'resting',
  name: 'Resting',
  keyValue: '1 h / 8 h',
  summary: 'A Short Rest takes 1 hour; a Long Rest takes 8 hours.',
  details: [
    'During a Short Rest you can spend Hit Point Dice to heal.',
    'A Long Rest restores all lost hit points.',
  ],
};

const BLINDED: RulesConditionDto = {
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
};

const GRAPPLED: RulesConditionDto = {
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
      text: 'The grappler can drag or carry you when it moves, but every foot costs it 1 extra foot.',
    },
    {
      label: 'Escape',
      text: 'Use an action to make a Strength or Dexterity check against the escape DC.',
    },
  ],
  howItEnds: 'The grappler is Incapacitated, or you are moved out of its reach.',
};

const PRONE: RulesConditionDto = {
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
};

const STUNNED: RulesConditionDto = {
  id: 'stunned',
  name: 'Stunned',
  summary: 'You are reeling and can barely act.',
  effects: [
    { label: 'Incapacitated', text: 'You have the Incapacitated condition.' },
    { label: 'Saves', text: 'You automatically fail Strength and Dexterity saving throws.' },
  ],
  howItEnds: 'At the end of the effect that stunned you.',
};

const ATTACK: RulesActionDto = {
  id: 'attack',
  name: 'Attack',
  summary: 'Make one attack with a weapon or an Unarmed Strike.',
};
const DASH: RulesActionDto = {
  id: 'dash',
  name: 'Dash',
  summary: 'Gain extra movement equal to your Speed for this turn.',
};
const DODGE: RulesActionDto = {
  id: 'dodge',
  name: 'Dodge',
  summary: 'Until your next turn, attacks against you have Disadvantage.',
};
const HELP: RulesActionDto = {
  id: 'help',
  name: 'Help',
  summary: 'Give an ally Advantage on their next ability check.',
};
const SEARCH: RulesActionDto = {
  id: 'search',
  name: 'Search',
  summary: 'Make a Wisdom check to notice something hidden.',
};

const ALL_TOPICS = [ADVANTAGE, DIFFICULTY_CLASS, DEATH_SAVES, CONCENTRATION, COVER, RESTING];
const ALL_CONDITIONS = [BLINDED, GRAPPLED, PRONE, STUNNED];
const ALL_ACTIONS = [ATTACK, DASH, DODGE, HELP, SEARCH];

const REFERENCE: RulesReferenceDto = {
  source: 'srd-2024',
  chapters: [
    { id: 'conditions', name: 'Conditions' },
    { id: 'actions', name: 'Actions' },
    { id: 'combat', name: 'Combat' },
    { id: 'resting', name: 'Resting' },
    { id: 'spellcasting', name: 'Spellcasting' },
    { id: 'basics', name: 'The basics' },
  ],
  topics: ALL_TOPICS,
  conditions: ALL_CONDITIONS,
  actions: ALL_ACTIONS,
};

const ALL_TOPIC_IDS = ALL_TOPICS.map((topic) => topic.id);
const ALL_CONDITION_IDS = ALL_CONDITIONS.map((condition) => condition.id);
const ALL_ACTION_IDS = ALL_ACTIONS.map((action) => action.id);
const TOTAL_ITEMS = ALL_TOPICS.length + ALL_CONDITIONS.length + ALL_ACTIONS.length;

function createFakeModel(
  getRulesReference: IRulesReferenceModel['getRulesReference'] = vi
    .fn()
    .mockResolvedValue(REFERENCE),
): IRulesReferenceModel {
  return { getRulesReference };
}

async function loadedVm(): Promise<RulesViewModel> {
  const vm = new RulesViewModel(createFakeModel());
  await vm.load();
  return vm;
}

function deferred<T>(): {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: unknown) => void;
} {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function snap(vm: RulesViewModel): RulesSnapshot {
  return vm.getSnapshot();
}

function topicIds(vm: RulesViewModel): string[] {
  return snap(vm).topics.map((topic) => topic.id);
}

function conditionIds(vm: RulesViewModel): string[] {
  return snap(vm).conditions.map((chip) => chip.id);
}

function actionIds(vm: RulesViewModel): string[] {
  return snap(vm).actions.map((action) => action.id);
}

function selectedChipIds(vm: RulesViewModel): string[] {
  return snap(vm)
    .conditions.filter((chip) => chip.isSelected)
    .map((chip) => chip.id);
}

function visibleIds(vm: RulesViewModel): {
  topics: string[];
  conditions: string[];
  actions: string[];
} {
  return { topics: topicIds(vm), conditions: conditionIds(vm), actions: actionIds(vm) };
}

describe('RulesViewModel (spec 002 — Rules Reference Page)', () => {
  describe('exported constants', () => {
    it("exports ALL_CHAPTER_ID = 'all'", () => {
      expect(ALL_CHAPTER_ID).toBe('all');
    });

    it('exports the four popular searches in order', () => {
      expect(POPULAR_SEARCHES).toEqual([
        'Grappled',
        'Opportunity Attack',
        'Short Rest',
        'Concentration',
      ]);
    });
  });

  describe('initial snapshot (before load)', () => {
    it('starts on the Quick reference chapter with nothing loaded', () => {
      const vm = new RulesViewModel(createFakeModel());
      const state = vm.getSnapshot();

      expect(state.hasLoaded).toBe(false);
      expect(state.error).toBeNull();
      expect(state.searchQuery).toBe('');
      expect(state.activeChapterId).toBe('all');
      expect(state.topicsHeading).toBe('Quick reference');
      expect(state.chapters[0]).toEqual({ id: 'all', name: 'Quick reference', isActive: true });
      expect(state.topics).toEqual([]);
      expect(state.conditions).toEqual([]);
      expect(state.actions).toEqual([]);
      expect(state.selectedCondition).toBeNull();
      expect(state.resultCount).toBe(0);
    });

    it('exposes POPULAR_SEARCHES and expands the condition detail by default', () => {
      const vm = new RulesViewModel(createFakeModel());
      const state = vm.getSnapshot();

      expect(state.popularSearches).toEqual([
        'Grappled',
        'Opportunity Attack',
        'Short Rest',
        'Concentration',
      ]);
      expect(state.popularSearches).toEqual(POPULAR_SEARCHES);
      expect(state.isConditionExpanded).toBe(true);
    });
  });

  describe('load()', () => {
    it('sets isLoading while fetching and hasLoaded on success', async () => {
      const pending = deferred<RulesReferenceDto>();
      const getRulesReference = vi.fn(() => pending.promise);
      const vm = new RulesViewModel(createFakeModel(getRulesReference));

      const loading = vm.load();
      expect(vm.getSnapshot().isLoading).toBe(true);
      expect(vm.getSnapshot().hasLoaded).toBe(false);

      pending.resolve(REFERENCE);
      await loading;

      const state = vm.getSnapshot();
      expect(getRulesReference).toHaveBeenCalledTimes(1);
      expect(state.isLoading).toBe(false);
      expect(state.hasLoaded).toBe(true);
      expect(state.error).toBeNull();
    });

    it('builds the chapter navigation as Quick reference followed by the API chapters', async () => {
      const vm = await loadedVm();

      expect(vm.getSnapshot().chapters).toEqual([
        { id: 'all', name: 'Quick reference', isActive: true },
        { id: 'conditions', name: 'Conditions', isActive: false },
        { id: 'actions', name: 'Actions', isActive: false },
        { id: 'combat', name: 'Combat', isActive: false },
        { id: 'resting', name: 'Resting', isActive: false },
        { id: 'spellcasting', name: 'Spellcasting', isActive: false },
        { id: 'basics', name: 'The basics', isActive: false },
      ]);
    });

    it("stores the thrown Error's message on failure", async () => {
      const vm = new RulesViewModel(
        createFakeModel(vi.fn().mockRejectedValue(new Error('Rules service unavailable'))),
      );

      await vm.load();

      const state = vm.getSnapshot();
      expect(state.error).toBe('Rules service unavailable');
      expect(state.isLoading).toBe(false);
      expect(state.hasLoaded).toBe(false);
    });

    it("falls back to 'Failed to load rules' when the rejection is not an Error", async () => {
      const vm = new RulesViewModel(createFakeModel(vi.fn().mockRejectedValue('boom')));

      await vm.load();

      expect(vm.getSnapshot().error).toBe('Failed to load rules');
      expect(vm.getSnapshot().isLoading).toBe(false);
    });

    it('can retry after a failure, clearing the error', async () => {
      const getRulesReference = vi
        .fn<IRulesReferenceModel['getRulesReference']>()
        .mockRejectedValueOnce(new Error('Network down'))
        .mockResolvedValueOnce(REFERENCE);
      const vm = new RulesViewModel(createFakeModel(getRulesReference));

      await vm.load();
      expect(vm.getSnapshot().error).toBe('Network down');

      await vm.load();

      const state = vm.getSnapshot();
      expect(getRulesReference).toHaveBeenCalledTimes(2);
      expect(state.error).toBeNull();
      expect(state.hasLoaded).toBe(true);
      expect(state.isLoading).toBe(false);
      expect(conditionIds(vm)).toEqual(ALL_CONDITION_IDS);
    });
  });

  describe('subscribe()', () => {
    it('notifies listeners after state changes', async () => {
      const vm = new RulesViewModel(createFakeModel());
      const listener = vi.fn();
      vm.subscribe(listener);

      await vm.load();
      expect(listener).toHaveBeenCalled();

      const actions: Array<() => void> = [
        () => vm.setSearchQuery('grappled'),
        () => vm.clearSearch(),
        () => vm.selectChapter('combat'),
        () => vm.selectChapter('all'),
        () => vm.selectCondition('prone'),
        () => vm.toggleConditionExpanded(),
        () => vm.toggleTopic('cover'),
      ];
      for (const act of actions) {
        listener.mockClear();
        act();
        expect(listener).toHaveBeenCalled();
      }
    });

    it('stops notifying after the returned unsubscribe function is called', async () => {
      const vm = new RulesViewModel(createFakeModel());
      const listener = vi.fn();
      const unsubscribe = vm.subscribe(listener);

      unsubscribe();
      await vm.load();
      vm.setSearchQuery('dash');
      vm.selectChapter('actions');
      vm.toggleTopic('cover');

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('chapter filtering — selectChapter()', () => {
    it("'all' shows every topic, condition and action", async () => {
      const vm = await loadedVm();

      const state = vm.getSnapshot();
      expect(state.activeChapterId).toBe('all');
      expect(state.topicsHeading).toBe('Quick reference');
      expect(state.topics).toEqual(ALL_TOPICS.map((topic) => ({ ...topic, isExpanded: false })));
      expect(conditionIds(vm)).toEqual(ALL_CONDITION_IDS);
      expect(state.actions).toEqual(ALL_ACTIONS);
      expect(state.resultCount).toBe(TOTAL_ITEMS);
    });

    it("'conditions' shows only conditions", async () => {
      const vm = await loadedVm();

      vm.selectChapter('conditions');

      const state = vm.getSnapshot();
      expect(state.activeChapterId).toBe('conditions');
      expect(state.topicsHeading).toBe('Conditions');
      expect(visibleIds(vm)).toEqual({ topics: [], conditions: ALL_CONDITION_IDS, actions: [] });
      expect(state.resultCount).toBe(ALL_CONDITIONS.length);
    });

    it("'actions' shows only actions and leaves no selected condition", async () => {
      const vm = await loadedVm();

      vm.selectChapter('actions');

      const state = vm.getSnapshot();
      expect(state.activeChapterId).toBe('actions');
      expect(state.topicsHeading).toBe('Actions');
      expect(visibleIds(vm)).toEqual({ topics: [], conditions: [], actions: ALL_ACTION_IDS });
      expect(state.selectedCondition).toBeNull();
      expect(state.resultCount).toBe(ALL_ACTIONS.length);
    });

    it('a topic chapter shows only that chapter’s topics and uses its name as topicsHeading', async () => {
      const vm = await loadedVm();

      vm.selectChapter('combat');
      expect(vm.getSnapshot().topicsHeading).toBe('Combat');
      expect(visibleIds(vm)).toEqual({
        topics: ['death-saves', 'cover'],
        conditions: [],
        actions: [],
      });
      expect(vm.getSnapshot().resultCount).toBe(2);

      vm.selectChapter('basics');
      expect(vm.getSnapshot().topicsHeading).toBe('The basics');
      expect(topicIds(vm)).toEqual(['advantage', 'difficulty-class']);
    });

    it('marks only the active chapter as isActive', async () => {
      const vm = await loadedVm();

      vm.selectChapter('resting');

      const active = vm
        .getSnapshot()
        .chapters.filter((chapter) => chapter.isActive)
        .map((chapter) => chapter.id);
      expect(active).toEqual(['resting']);
    });

    it("'all' shows everything again after picking a chapter", async () => {
      const vm = await loadedVm();

      vm.selectChapter('spellcasting');
      expect(topicIds(vm)).toEqual(['concentration']);

      vm.selectChapter('all');
      expect(vm.getSnapshot().activeChapterId).toBe('all');
      expect(vm.getSnapshot().topicsHeading).toBe('Quick reference');
      expect(visibleIds(vm)).toEqual({
        topics: ALL_TOPIC_IDS,
        conditions: ALL_CONDITION_IDS,
        actions: ALL_ACTION_IDS,
      });
    });

    it('ignores unknown chapter ids', async () => {
      const vm = await loadedVm();

      vm.selectChapter('not-a-chapter');
      expect(vm.getSnapshot().activeChapterId).toBe('all');
      expect(vm.getSnapshot().resultCount).toBe(TOTAL_ITEMS);

      vm.selectChapter('combat');
      vm.selectChapter('also-not-a-chapter');
      expect(vm.getSnapshot().activeChapterId).toBe('combat');
      expect(topicIds(vm)).toEqual(['death-saves', 'cover']);
    });
  });

  describe('search — setSearchQuery() / clearSearch()', () => {
    it('stores the query in the snapshot', async () => {
      const vm = await loadedVm();

      vm.setSearchQuery('grappled');

      expect(vm.getSnapshot().searchQuery).toBe('grappled');
    });

    it.each([
      ['topic name', 'death saves', { topics: ['death-saves'], conditions: [], actions: [] }],
      ['topic keyValue', '2d20', { topics: ['advantage'], conditions: [], actions: [] }],
      [
        'topic summary',
        'meet or beat',
        { topics: ['difficulty-class'], conditions: [], actions: [] },
      ],
      ['topic details', 'natural 20', { topics: ['death-saves'], conditions: [], actions: [] }],
      [
        'topic scale label',
        'nearly impossible',
        { topics: ['difficulty-class'], conditions: [], actions: [] },
      ],
      ['condition name', 'prone', { topics: [], conditions: ['prone'], actions: [] }],
      [
        'condition summary',
        'holding on to you',
        { topics: [], conditions: ['grappled'], actions: [] },
      ],
      ['condition effect label', 'movable', { topics: [], conditions: ['grappled'], actions: [] }],
      ['condition effect text', 'crawl', { topics: [], conditions: ['prone'], actions: [] }],
      [
        'condition howItEnds',
        'out of its reach',
        { topics: [], conditions: ['grappled'], actions: [] },
      ],
      ['action name', 'dash', { topics: [], conditions: [], actions: ['dash'] }],
      [
        'action summary',
        'notice something hidden',
        { topics: [], conditions: [], actions: ['search'] },
      ],
    ])('matches a %s (%j)', async (_field, query, expected) => {
      const vm = await loadedVm();

      vm.setSearchQuery(query);

      expect(visibleIds(vm)).toEqual(expected);
      expect(vm.getSnapshot().resultCount).toBe(
        expected.topics.length + expected.conditions.length + expected.actions.length,
      );
    });

    it('is case-insensitive and ignores surrounding whitespace', async () => {
      const vm = await loadedVm();

      vm.setSearchQuery('  GRAPPLED  ');

      expect(visibleIds(vm)).toEqual({ topics: [], conditions: ['grappled'], actions: [] });
      expect(vm.getSnapshot().resultCount).toBe(1);
    });

    it('treats a whitespace-only query as no filter', async () => {
      const vm = await loadedVm();

      vm.setSearchQuery('   ');

      expect(visibleIds(vm)).toEqual({
        topics: ALL_TOPIC_IDS,
        conditions: ALL_CONDITION_IDS,
        actions: ALL_ACTION_IDS,
      });
      expect(vm.getSnapshot().resultCount).toBe(TOTAL_ITEMS);
    });

    it('returns nothing (resultCount 0) when no text matches', async () => {
      const vm = await loadedVm();

      vm.setSearchQuery('xyzzy');

      expect(visibleIds(vm)).toEqual({ topics: [], conditions: [], actions: [] });
      expect(vm.getSnapshot().selectedCondition).toBeNull();
      expect(vm.getSnapshot().resultCount).toBe(0);
    });

    it('is AND-ed with the active chapter', async () => {
      const vm = await loadedVm();

      vm.setSearchQuery('hit points');
      expect(topicIds(vm)).toEqual(['death-saves', 'resting']);
      expect(vm.getSnapshot().resultCount).toBe(2);

      vm.selectChapter('combat');
      expect(visibleIds(vm)).toEqual({ topics: ['death-saves'], conditions: [], actions: [] });
      expect(vm.getSnapshot().resultCount).toBe(1);

      vm.selectChapter('actions');
      vm.setSearchQuery('advantage');
      expect(visibleIds(vm)).toEqual({ topics: [], conditions: [], actions: ['dodge', 'help'] });
      expect(vm.getSnapshot().resultCount).toBe(2);
    });

    it('clearSearch() empties the query and shows everything for the active chapter again', async () => {
      const vm = await loadedVm();

      vm.setSearchQuery('dash');
      expect(vm.getSnapshot().resultCount).toBe(1);

      vm.clearSearch();

      expect(vm.getSnapshot().searchQuery).toBe('');
      expect(visibleIds(vm)).toEqual({
        topics: ALL_TOPIC_IDS,
        conditions: ALL_CONDITION_IDS,
        actions: ALL_ACTION_IDS,
      });
      expect(vm.getSnapshot().resultCount).toBe(TOTAL_ITEMS);
    });
  });

  describe('conditions — selectedCondition / selectCondition()', () => {
    it('defaults to the first visible condition with exactly that chip selected', async () => {
      const vm = await loadedVm();

      const state = vm.getSnapshot();
      expect(state.selectedCondition).toEqual(BLINDED);
      expect(state.conditions).toEqual([
        { id: 'blinded', name: 'Blinded', isSelected: true },
        { id: 'grappled', name: 'Grappled', isSelected: false },
        { id: 'prone', name: 'Prone', isSelected: false },
        { id: 'stunned', name: 'Stunned', isSelected: false },
      ]);
    });

    it('selectCondition() shows the chosen condition and selects exactly its chip', async () => {
      const vm = await loadedVm();

      vm.selectCondition('grappled');

      expect(vm.getSnapshot().selectedCondition).toEqual(GRAPPLED);
      expect(selectedChipIds(vm)).toEqual(['grappled']);
    });

    it('falls back to the first visible condition when the selected one is filtered out', async () => {
      const vm = await loadedVm();
      vm.selectCondition('grappled');

      vm.setSearchQuery('stunned');

      expect(conditionIds(vm)).toEqual(['stunned']);
      expect(vm.getSnapshot().selectedCondition).toEqual(STUNNED);
      expect(selectedChipIds(vm)).toEqual(['stunned']);
    });

    it('returns to the last selected condition once it is visible again', async () => {
      const vm = await loadedVm();
      vm.selectCondition('grappled');
      vm.setSearchQuery('sight');
      expect(vm.getSnapshot().selectedCondition).toEqual(BLINDED);

      vm.clearSearch();

      expect(vm.getSnapshot().selectedCondition).toEqual(GRAPPLED);
      expect(selectedChipIds(vm)).toEqual(['grappled']);
    });

    it('is null when no condition is visible', async () => {
      const vm = await loadedVm();

      vm.selectChapter('combat');

      expect(vm.getSnapshot().conditions).toEqual([]);
      expect(vm.getSnapshot().selectedCondition).toBeNull();
    });

    it('toggleConditionExpanded() collapses and expands the condition detail', async () => {
      const vm = await loadedVm();
      expect(vm.getSnapshot().isConditionExpanded).toBe(true);

      vm.toggleConditionExpanded();
      expect(vm.getSnapshot().isConditionExpanded).toBe(false);

      vm.toggleConditionExpanded();
      expect(vm.getSnapshot().isConditionExpanded).toBe(true);
    });

    it('selectCondition() re-expands a collapsed condition detail', async () => {
      const vm = await loadedVm();
      vm.toggleConditionExpanded();
      expect(vm.getSnapshot().isConditionExpanded).toBe(false);

      vm.selectCondition('prone');

      expect(vm.getSnapshot().isConditionExpanded).toBe(true);
      expect(vm.getSnapshot().selectedCondition).toEqual(PRONE);
    });
  });

  describe('topics — toggleTopic()', () => {
    function expandedIds(vm: RulesViewModel): string[] {
      return vm
        .getSnapshot()
        .topics.filter((topic) => topic.isExpanded)
        .map((topic) => topic.id);
    }

    it('starts with every topic collapsed', async () => {
      const vm = await loadedVm();

      expect(expandedIds(vm)).toEqual([]);
    });

    it('expands and collapses only the toggled topic', async () => {
      const vm = await loadedVm();

      vm.toggleTopic('cover');
      expect(expandedIds(vm)).toEqual(['cover']);

      vm.toggleTopic('advantage');
      expect(expandedIds(vm)).toEqual(['advantage', 'cover']);

      vm.toggleTopic('cover');
      expect(expandedIds(vm)).toEqual(['advantage']);
    });

    it('keeps the topic DTO fields on the topic view', async () => {
      const vm = await loadedVm();

      vm.toggleTopic('difficulty-class');

      const dc = vm.getSnapshot().topics.find((topic) => topic.id === 'difficulty-class');
      expect(dc).toEqual({ ...DIFFICULTY_CLASS, isExpanded: true });
    });
  });
});
