import { describe, expect, it, vi } from 'vitest';
import type { CharacterSummaryDto } from '@magpies-hoard/domain';
import type { ICharacterModel } from '../../src/models/characterModel.js';
import { RosterViewModel, type RosterCardView } from '../../src/viewmodels/rosterViewModel.js';

const MOCK_SUMMARIES: CharacterSummaryDto[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    name: 'Rowan Halstead',
    speciesId: 'human',
    speciesName: 'Human',
    classId: 'paladin',
    className: 'Paladin',
    level: 1,
    backgroundId: 'soldier',
    backgroundName: 'Soldier',
    createdAt: '2026-12-12T10:00:00.000Z',
    updatedAt: '2026-12-12T10:00:00.000Z',
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    name: 'Sylvara Moonwhisper',
    speciesId: 'elf',
    speciesName: 'Elf',
    classId: 'wizard',
    className: 'Wizard',
    level: 5,
    backgroundId: 'sage',
    backgroundName: 'Sage',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-12T11:00:00.000Z',
  },
];

/** Middle dot (U+00B7) used by the Figma V8 card meta line and activity label. */
const DOT = '·';
const ACTIVITY_PREFIX = `Magpies Hoard ${DOT} `;

const FIXED_NOW_MS = Date.parse('2026-12-14T12:00:00.000Z');
function clockAt(ms: number): () => Date {
  return () => new Date(ms);
}
const fixedClock = clockAt(FIXED_NOW_MS);

const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** ISO timestamp `ms` milliseconds before the fixed clock's "now". */
function ago(ms: number): string {
  return new Date(FIXED_NOW_MS - ms).toISOString();
}

interface ActivityCase {
  scenario: string;
  createdAt: string;
  updatedAt: string;
  expected: string;
}

function buildSummary(overrides: Partial<CharacterSummaryDto> = {}): CharacterSummaryDto {
  return {
    id: '00000000-0000-4000-8000-0000000000f1',
    name: 'Test Hero',
    speciesId: 'human',
    speciesName: 'Human',
    classId: 'fighter',
    className: 'Fighter',
    level: 1,
    backgroundId: 'soldier',
    backgroundName: 'Soldier',
    createdAt: ago(10 * DAY),
    updatedAt: ago(10 * DAY),
    ...overrides,
  };
}

const BRAMBLE_GNOME: CharacterSummaryDto = {
  id: '00000000-0000-4000-8000-000000000003',
  name: 'Bramble',
  speciesId: 'gnome',
  speciesName: 'Gnome',
  classId: 'fighter',
  className: 'Fighter',
  level: 3,
  backgroundId: 'criminal',
  backgroundName: 'Criminal',
  createdAt: '2026-12-05T08:00:00.000Z',
  updatedAt: '2026-12-06T08:00:00.000Z',
};

function createMockCharacterModel(overrides: Partial<ICharacterModel> = {}): ICharacterModel {
  return {
    list: vi.fn().mockResolvedValue(MOCK_SUMMARIES),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn().mockResolvedValue(undefined),
    patchLiveState: vi.fn(),
    applyRest: vi.fn(),
    ...overrides,
  };
}

async function loadVm(
  summaries: CharacterSummaryDto[],
  clock: () => Date = fixedClock,
): Promise<{ vm: RosterViewModel; model: ICharacterModel }> {
  const model = createMockCharacterModel({ list: vi.fn().mockResolvedValue(summaries) });
  const vm = new RosterViewModel(model, clock);
  await vm.loadCharacters();
  return { vm, model };
}

async function cardFor(summary: CharacterSummaryDto): Promise<RosterCardView> {
  const { vm } = await loadVm([summary]);
  const cards = vm.getSnapshot().cards;
  expect(cards).toHaveLength(1);
  return cards[0]!;
}

function visibleNames(vm: RosterViewModel): string[] {
  return vm.getSnapshot().cards.map((card) => card.name);
}

describe('RosterViewModel (MH-203 — My Characters Roster)', () => {
  it('loadCharacters() fetches saved characters, updates snapshot, and notifies subscribers', async () => {
    const model = createMockCharacterModel();
    const vm = new RosterViewModel(model);
    const listener = vi.fn();
    const unsubscribe = vm.subscribe(listener);

    await vm.loadCharacters();

    expect(model.list).toHaveBeenCalledTimes(1);
    expect(vm.characters).toEqual(MOCK_SUMMARIES);
    expect(vm.isLoading).toBe(false);
    expect(vm.error).toBeNull();
    expect(vm.getSnapshot().characters).toHaveLength(2);
    expect(listener).toHaveBeenCalled();

    unsubscribe();
  });

  it('loadCharacters() supports empty hoard state and handles fetch errors gracefully', async () => {
    const emptyModel = createMockCharacterModel({
      list: vi.fn().mockResolvedValue([]),
    });
    const emptyVm = new RosterViewModel(emptyModel);
    await emptyVm.loadCharacters();
    expect(emptyVm.characters).toEqual([]);
    expect(emptyVm.error).toBeNull();

    const failModel = createMockCharacterModel({
      list: vi.fn().mockRejectedValue(new Error('Network unavailable')),
    });
    const failVm = new RosterViewModel(failModel);
    await expect(failVm.loadCharacters()).resolves.not.toThrow();
    expect(failVm.error).toContain('Network unavailable');
    expect(failVm.isLoading).toBe(false);
  });

  it('requestDelete(id) and cancelDelete() manage confirmation state without deleting', async () => {
    const model = createMockCharacterModel();
    const vm = new RosterViewModel(model);
    await vm.loadCharacters();

    vm.requestDelete(MOCK_SUMMARIES[0]!.id);
    expect(vm.pendingDeleteId).toBe(MOCK_SUMMARIES[0]!.id);

    vm.cancelDelete();
    expect(vm.pendingDeleteId).toBeNull();
    expect(model.delete).not.toHaveBeenCalled();
    expect(vm.characters).toHaveLength(2);
  });

  it('confirmDelete() calls characterModel.delete(), removes character from list, and clears pendingDeleteId', async () => {
    const model = createMockCharacterModel();
    const vm = new RosterViewModel(model);
    await vm.loadCharacters();

    const targetId = MOCK_SUMMARIES[0]!.id;
    vm.requestDelete(targetId);
    await vm.confirmDelete();

    expect(model.delete).toHaveBeenCalledWith(targetId);
    expect(vm.pendingDeleteId).toBeNull();
    expect(vm.characters.map((c) => c.id)).toEqual([MOCK_SUMMARIES[1]!.id]);
    expect(vm.error).toBeNull();
  });

  it('confirmDelete() retains character and sets error when deletion fails', async () => {
    const model = createMockCharacterModel({
      delete: vi.fn().mockRejectedValue(new Error('Failed to delete character')),
    });
    const vm = new RosterViewModel(model);
    await vm.loadCharacters();

    vm.requestDelete(MOCK_SUMMARIES[0]!.id);
    await expect(vm.confirmDelete()).resolves.not.toThrow();

    expect(vm.error).toContain('Failed to delete character');
    expect(vm.characters).toHaveLength(2);
  });

  it('reset() clears loaded characters, pendingDeleteId, and error state on sign-out', async () => {
    const model = createMockCharacterModel();
    const vm = new RosterViewModel(model);
    await vm.loadCharacters();
    vm.requestDelete(MOCK_SUMMARIES[0]!.id);

    vm.reset();

    expect(vm.characters).toEqual([]);
    expect(vm.pendingDeleteId).toBeNull();
    expect(vm.error).toBeNull();
    expect(vm.isLoading).toBe(false);
  });
});

describe('RosterViewModel cards (MH-203 — Figma V8 00c saved character cards)', () => {
  it('exposes empty cards and zero counts before any characters are loaded', () => {
    const vm = new RosterViewModel(createMockCharacterModel(), fixedClock);
    const snapshot = vm.getSnapshot();

    expect(vm.searchQuery).toBe('');
    expect(snapshot.searchQuery).toBe('');
    expect(snapshot.cards).toEqual([]);
    expect(snapshot.totalCount).toBe(0);
    expect(snapshot.visibleCount).toBe(0);
  });

  it('maps every loaded summary to a RosterCardView in original order', async () => {
    const { vm } = await loadVm(MOCK_SUMMARIES);
    const snapshot = vm.getSnapshot();

    expect(snapshot.totalCount).toBe(2);
    expect(snapshot.visibleCount).toBe(2);
    expect(snapshot.cards).toHaveLength(2);

    const expectedRowan: RosterCardView = {
      id: '00000000-0000-4000-8000-000000000001',
      name: 'Rowan Halstead',
      level: 1,
      metaLine: 'Human · Paladin · Soldier',
      activityLabel: 'Magpies Hoard · Updated 2 days ago',
      portraitUrl: '/assets/species-human.png',
      initials: 'RH',
      viewHref: '/characters/00000000-0000-4000-8000-000000000001',
      editHref: '/builder/species?edit=00000000-0000-4000-8000-000000000001',
    };
    const expectedSylvara: RosterCardView = {
      id: '00000000-0000-4000-8000-000000000002',
      name: 'Sylvara Moonwhisper',
      level: 5,
      metaLine: 'Elf · Wizard · Sage',
      activityLabel: 'Magpies Hoard · Updated 2 days ago',
      portraitUrl: '/assets/species-elf.png',
      initials: 'SM',
      viewHref: '/characters/00000000-0000-4000-8000-000000000002',
      editHref: '/builder/species?edit=00000000-0000-4000-8000-000000000002',
    };

    expect(snapshot.cards[0]).toMatchObject(expectedRowan);
    expect(snapshot.cards[1]).toMatchObject(expectedSylvara);
  });

  it('builds metaLine as "Species · Class · Background" using U+00B7 with single spaces', async () => {
    const card = await cardFor(MOCK_SUMMARIES[0]!);

    expect(DOT.codePointAt(0)).toBe(0x00b7);
    expect(card.metaLine).toBe(`Human ${DOT} Paladin ${DOT} Soldier`);
    expect(card.metaLine.codePointAt('Human '.length)).toBe(0x00b7);
    expect(card.metaLine.split(` ${DOT} `)).toEqual(['Human', 'Paladin', 'Soldier']);
    expect(card.metaLine).not.toContain('  ');
  });

  it('copies id, name and level straight from the summary', async () => {
    const card = await cardFor(
      buildSummary({ id: 'custom-id-42', name: 'Grimble Stonefoot', level: 17 }),
    );

    expect(card.id).toBe('custom-id-42');
    expect(card.name).toBe('Grimble Stonefoot');
    expect(card.level).toBe(17);
  });

  describe('activityLabel', () => {
    it.each<ActivityCase>([
      {
        scenario: 'never edited, created 1h ago',
        createdAt: ago(1 * HOUR),
        updatedAt: ago(1 * HOUR),
        expected: 'Just created',
      },
      {
        scenario: 'saved 30s after creation, created 1h ago',
        createdAt: ago(1 * HOUR),
        updatedAt: ago(1 * HOUR - 30 * SECOND),
        expected: 'Just created',
      },
      {
        scenario: 'saved exactly 60s after creation (inclusive boundary)',
        createdAt: ago(2 * HOUR),
        updatedAt: ago(2 * HOUR - 60 * SECOND),
        expected: 'Just created',
      },
      {
        scenario: 'updatedAt 10s BEFORE createdAt (absolute difference)',
        createdAt: ago(1 * HOUR),
        updatedAt: ago(1 * HOUR + 10 * SECOND),
        expected: 'Just created',
      },
      {
        scenario: 'created 23h59m ago and never edited',
        createdAt: ago(23 * HOUR + 59 * MINUTE),
        updatedAt: ago(23 * HOUR + 59 * MINUTE),
        expected: 'Just created',
      },
      {
        scenario: 'edited 61s after creation within the last 24h',
        createdAt: ago(3 * HOUR),
        updatedAt: ago(3 * HOUR - 61 * SECOND),
        expected: 'Updated today',
      },
      {
        scenario: 'edited 2h ago, created 10 days ago',
        createdAt: ago(10 * DAY),
        updatedAt: ago(2 * HOUR),
        expected: 'Updated today',
      },
      {
        scenario: 'edited 23h59m ago, created 10 days ago',
        createdAt: ago(10 * DAY),
        updatedAt: ago(23 * HOUR + 59 * MINUTE),
        expected: 'Updated today',
      },
      {
        scenario: 'never edited, created exactly 24h ago (no longer "just created")',
        createdAt: ago(24 * HOUR),
        updatedAt: ago(24 * HOUR),
        expected: 'Updated yesterday',
      },
      {
        scenario: 'never edited, created 30h ago',
        createdAt: ago(30 * HOUR),
        updatedAt: ago(30 * HOUR),
        expected: 'Updated yesterday',
      },
      {
        scenario: 'edited 47h ago, created 10 days ago',
        createdAt: ago(10 * DAY),
        updatedAt: ago(47 * HOUR),
        expected: 'Updated yesterday',
      },
      {
        scenario: 'edited exactly 48h ago',
        createdAt: ago(10 * DAY),
        updatedAt: ago(48 * HOUR),
        expected: 'Updated 2 days ago',
      },
      {
        scenario: 'never edited, created 50h ago',
        createdAt: ago(50 * HOUR),
        updatedAt: ago(50 * HOUR),
        expected: 'Updated 2 days ago',
      },
      {
        scenario: 'edited 1ms short of 3 days ago (floors to 2)',
        createdAt: ago(10 * DAY),
        updatedAt: ago(3 * DAY - 1),
        expected: 'Updated 2 days ago',
      },
      {
        scenario: 'edited exactly 3 days ago',
        createdAt: ago(10 * DAY),
        updatedAt: ago(3 * DAY),
        expected: 'Updated 3 days ago',
      },
      {
        scenario: 'edited 10 days and 5 hours ago',
        createdAt: ago(30 * DAY),
        updatedAt: ago(10 * DAY + 5 * HOUR),
        expected: 'Updated 10 days ago',
      },
    ])('$scenario → "$expected"', async ({ createdAt, updatedAt, expected }) => {
      const card = await cardFor(buildSummary({ createdAt, updatedAt }));
      expect(card.activityLabel).toBe(`${ACTIVITY_PREFIX}${expected}`);
    });

    it('always starts with the "Magpies Hoard · " prefix', async () => {
      const { vm } = await loadVm([
        buildSummary({ id: 'a', createdAt: ago(5 * MINUTE), updatedAt: ago(5 * MINUTE) }),
        buildSummary({ id: 'b', createdAt: ago(9 * DAY), updatedAt: ago(1 * HOUR) }),
        buildSummary({ id: 'c', createdAt: ago(9 * DAY), updatedAt: ago(36 * HOUR) }),
        buildSummary({ id: 'd', createdAt: ago(9 * DAY), updatedAt: ago(6 * DAY) }),
      ]);

      const labels = vm.getSnapshot().cards.map((card) => card.activityLabel);
      expect(labels).toEqual([
        `${ACTIVITY_PREFIX}Just created`,
        `${ACTIVITY_PREFIX}Updated today`,
        `${ACTIVITY_PREFIX}Updated yesterday`,
        `${ACTIVITY_PREFIX}Updated 6 days ago`,
      ]);
    });

    it('uses the injected clock rather than the real system time', async () => {
      // Created and saved at the same instant, one hour before a clock pinned years in the past.
      // Against the real clock this would read "Updated N days ago"; against the injected one it
      // must read "Just created".
      const pastNowMs = Date.parse('2020-01-01T12:00:00.000Z');
      const savedAt = new Date(pastNowMs - HOUR).toISOString();
      const summary = buildSummary({ createdAt: savedAt, updatedAt: savedAt });

      const { vm } = await loadVm([summary], clockAt(pastNowMs));
      expect(vm.getSnapshot().cards[0]!.activityLabel).toBe(`${ACTIVITY_PREFIX}Just created`);

      // Same data, clock pinned exactly 5 days after the save → "Updated 5 days ago"
      const { vm: laterVm } = await loadVm([summary], clockAt(pastNowMs - HOUR + 5 * DAY));
      const laterLabel = laterVm.getSnapshot().cards[0]!.activityLabel;
      expect(laterLabel).toBe(`${ACTIVITY_PREFIX}Updated 5 days ago`);
    });

    it('defaults to the real current time when no clock is injected', async () => {
      const justNow = new Date(Date.now() - 5 * SECOND).toISOString();
      const longAgo = new Date(Date.now() - (3 * DAY + HOUR)).toISOString();
      const model = createMockCharacterModel({
        list: vi
          .fn()
          .mockResolvedValue([
            buildSummary({ id: 'fresh', createdAt: justNow, updatedAt: justNow }),
            buildSummary({ id: 'stale', createdAt: longAgo, updatedAt: longAgo }),
          ]),
      });
      const vm = new RosterViewModel(model);
      await vm.loadCharacters();

      const labels = vm.getSnapshot().cards.map((card) => card.activityLabel);
      expect(labels).toEqual([
        `${ACTIVITY_PREFIX}Just created`,
        `${ACTIVITY_PREFIX}Updated 3 days ago`,
      ]);
    });
  });

  describe('portraitUrl', () => {
    it.each(['human', 'elf', 'orc', 'dwarf', 'tiefling', 'dragonborn'])(
      'featured species "%s" uses its /assets/species-<id>.png portrait',
      async (speciesId) => {
        const card = await cardFor(buildSummary({ speciesId }));
        expect(card.portraitUrl).toBe(`/assets/species-${speciesId}.png`);
      },
    );

    it.each(['gnome', 'halfling', 'goliath', 'my-homebrew-species'])(
      'non-featured species "%s" → null (initials fallback)',
      async (speciesId) => {
        const card = await cardFor(buildSummary({ speciesId }));
        expect(card.portraitUrl).toBeNull();
      },
    );

    it('a gnome card still exposes initials for the fallback avatar', async () => {
      const card = await cardFor(BRAMBLE_GNOME);
      expect(card.portraitUrl).toBeNull();
      expect(card.initials).toBe('B');
      expect(card.metaLine).toBe('Gnome · Fighter · Criminal');
    });
  });

  describe('initials', () => {
    it.each<[string, string]>([
      ['Rowan Halstead', 'RH'],
      ['Sylvara Moonwhisper', 'SM'],
      ['Bob', 'B'],
      ['anna de la cruz', 'AD'],
      ['elric', 'E'],
    ])('"%s" → "%s"', async (name, expected) => {
      const card = await cardFor(buildSummary({ name }));
      expect(card.initials).toBe(expected);
    });
  });

  describe('viewHref / editHref', () => {
    it('links View to the live sheet and Edit to the builder species step in edit mode', async () => {
      const card = await cardFor(MOCK_SUMMARIES[0]!);

      expect(card.viewHref).toBe('/characters/00000000-0000-4000-8000-000000000001');
      expect(card.editHref).toBe('/builder/species?edit=00000000-0000-4000-8000-000000000001');
    });

    it('URI-encodes the id in editHref', async () => {
      const card = await cardFor(buildSummary({ id: 'homebrew id/7?x=1' }));

      expect(card.editHref).toBe('/builder/species?edit=homebrew%20id%2F7%3Fx%3D1');
    });
  });
});

describe('RosterViewModel search (MH-203 — "Find a character by name or class")', () => {
  it('setSearchQuery() updates searchQuery, filters cards and notifies subscribers', async () => {
    const { vm } = await loadVm(MOCK_SUMMARIES);
    const seenQueries: string[] = [];
    const listener = vi.fn(() => {
      seenQueries.push(vm.getSnapshot().searchQuery);
    });
    const unsubscribe = vm.subscribe(listener);

    vm.setSearchQuery('wizard');

    expect(listener).toHaveBeenCalled();
    expect(seenQueries).toContain('wizard');
    expect(vm.searchQuery).toBe('wizard');

    const snapshot = vm.getSnapshot();
    expect(snapshot.searchQuery).toBe('wizard');
    expect(snapshot.cards.map((c) => c.name)).toEqual(['Sylvara Moonwhisper']);
    expect(snapshot.visibleCount).toBe(1);
    expect(snapshot.totalCount).toBe(2);

    unsubscribe();
  });

  it('matches on character name (partial substring)', async () => {
    const { vm } = await loadVm(MOCK_SUMMARIES);

    vm.setSearchQuery('halst');
    expect(visibleNames(vm)).toEqual(['Rowan Halstead']);

    vm.setSearchQuery('Moon');
    expect(visibleNames(vm)).toEqual(['Sylvara Moonwhisper']);
  });

  it('matches on className', async () => {
    const { vm } = await loadVm(MOCK_SUMMARIES);

    vm.setSearchQuery('Paladin');
    expect(visibleNames(vm)).toEqual(['Rowan Halstead']);
  });

  it('matches on speciesName', async () => {
    const { vm } = await loadVm(MOCK_SUMMARIES);

    vm.setSearchQuery('Elf');
    expect(visibleNames(vm)).toEqual(['Sylvara Moonwhisper']);

    vm.setSearchQuery('human');
    expect(visibleNames(vm)).toEqual(['Rowan Halstead']);
  });

  it('does not match on backgroundName (only name, class and species are searched)', async () => {
    const { vm } = await loadVm(MOCK_SUMMARIES);

    vm.setSearchQuery('Soldier');
    expect(visibleNames(vm)).toEqual([]);
    expect(vm.getSnapshot().visibleCount).toBe(0);
  });

  it('is case-insensitive', async () => {
    const { vm } = await loadVm(MOCK_SUMMARIES);

    vm.setSearchQuery('WIZARD');
    expect(visibleNames(vm)).toEqual(['Sylvara Moonwhisper']);

    vm.setSearchQuery('pAlAdIn');
    expect(visibleNames(vm)).toEqual(['Rowan Halstead']);

    vm.setSearchQuery('ROWAN halstead');
    expect(visibleNames(vm)).toEqual(['Rowan Halstead']);
  });

  it('trims surrounding whitespace from the query before matching', async () => {
    const { vm } = await loadVm(MOCK_SUMMARIES);

    vm.setSearchQuery('   wizard  ');
    expect(visibleNames(vm)).toEqual(['Sylvara Moonwhisper']);
    expect(vm.getSnapshot().visibleCount).toBe(1);
  });

  it('treats an empty or whitespace-only query as "show all characters"', async () => {
    const { vm } = await loadVm(MOCK_SUMMARIES);

    vm.setSearchQuery('');
    expect(visibleNames(vm)).toEqual(['Rowan Halstead', 'Sylvara Moonwhisper']);

    vm.setSearchQuery('    ');
    expect(visibleNames(vm)).toEqual(['Rowan Halstead', 'Sylvara Moonwhisper']);
    expect(vm.getSnapshot().visibleCount).toBe(2);
    expect(vm.getSnapshot().totalCount).toBe(2);
  });

  it('preserves the original roster order for matching cards', async () => {
    // Deliberately non-alphabetical order: Sylvara, Bramble, Rowan
    const { vm } = await loadVm([MOCK_SUMMARIES[1]!, BRAMBLE_GNOME, MOCK_SUMMARIES[0]!]);

    expect(visibleNames(vm)).toEqual(['Sylvara Moonwhisper', 'Bramble', 'Rowan Halstead']);

    // "w" matches Sylvara (Moonwhisper / Wizard) and Rowan (name), but not Bramble / Gnome / Fighter
    vm.setSearchQuery('w');
    expect(visibleNames(vm)).toEqual(['Sylvara Moonwhisper', 'Rowan Halstead']);
  });

  it('returns no cards for a query that matches nothing, without touching totalCount', async () => {
    const { vm } = await loadVm(MOCK_SUMMARIES);

    vm.setSearchQuery('zzz');
    const snapshot = vm.getSnapshot();

    expect(snapshot.cards).toEqual([]);
    expect(snapshot.visibleCount).toBe(0);
    expect(snapshot.totalCount).toBe(2);
    expect(snapshot.characters).toHaveLength(2);
  });

  it('visibleCount always equals cards.length and totalCount always equals all loaded characters', async () => {
    const { vm } = await loadVm([...MOCK_SUMMARIES, BRAMBLE_GNOME]);

    for (const query of ['', 'fighter', 'e', 'GNOME', 'zzz', '  ']) {
      vm.setSearchQuery(query);
      const snapshot = vm.getSnapshot();
      expect(snapshot.visibleCount).toBe(snapshot.cards.length);
      expect(snapshot.totalCount).toBe(3);
    }
  });

  it('clearSearch() resets the query to "", shows all cards again and notifies subscribers', async () => {
    const { vm } = await loadVm(MOCK_SUMMARIES);
    vm.setSearchQuery('zzz');
    expect(vm.getSnapshot().visibleCount).toBe(0);

    const listener = vi.fn();
    const unsubscribe = vm.subscribe(listener);

    vm.clearSearch();

    expect(listener).toHaveBeenCalled();
    expect(vm.searchQuery).toBe('');
    const snapshot = vm.getSnapshot();
    expect(snapshot.searchQuery).toBe('');
    expect(snapshot.cards.map((c) => c.name)).toEqual(['Rowan Halstead', 'Sylvara Moonwhisper']);
    expect(snapshot.visibleCount).toBe(2);
    expect(snapshot.totalCount).toBe(2);

    unsubscribe();
  });

  it('keeps the active filter applied after characters are (re)loaded', async () => {
    const { vm } = await loadVm(MOCK_SUMMARIES);
    vm.setSearchQuery('wizard');

    await vm.loadCharacters();

    expect(vm.searchQuery).toBe('wizard');
    expect(visibleNames(vm)).toEqual(['Sylvara Moonwhisper']);
    expect(vm.getSnapshot().totalCount).toBe(2);
  });
});

describe('RosterViewModel counts after delete & reset (MH-203)', () => {
  it('confirmDelete() success removes the card and updates totalCount and visibleCount', async () => {
    const { vm, model } = await loadVm(MOCK_SUMMARIES);
    const rowanId = MOCK_SUMMARIES[0]!.id;

    vm.requestDelete(rowanId);
    await vm.confirmDelete();

    expect(model.delete).toHaveBeenCalledWith(rowanId);
    const snapshot = vm.getSnapshot();
    expect(snapshot.cards.map((c) => c.id)).toEqual([MOCK_SUMMARIES[1]!.id]);
    expect(snapshot.totalCount).toBe(1);
    expect(snapshot.visibleCount).toBe(1);
  });

  it('confirmDelete() of the last character yields the empty hoard state (0 / 0)', async () => {
    const { vm } = await loadVm([MOCK_SUMMARIES[0]!]);

    vm.requestDelete(MOCK_SUMMARIES[0]!.id);
    await vm.confirmDelete();

    const snapshot = vm.getSnapshot();
    expect(snapshot.cards).toEqual([]);
    expect(snapshot.totalCount).toBe(0);
    expect(snapshot.visibleCount).toBe(0);
  });

  it('confirmDelete() while a search is active removes the card from the filtered view too', async () => {
    const { vm } = await loadVm(MOCK_SUMMARIES);
    vm.setSearchQuery('paladin');
    expect(vm.getSnapshot().visibleCount).toBe(1);

    vm.requestDelete(MOCK_SUMMARIES[0]!.id);
    await vm.confirmDelete();

    const snapshot = vm.getSnapshot();
    expect(snapshot.searchQuery).toBe('paladin');
    expect(snapshot.cards).toEqual([]);
    expect(snapshot.visibleCount).toBe(0);
    expect(snapshot.totalCount).toBe(1);
  });

  it('failed confirmDelete() leaves cards and counts unchanged', async () => {
    const failingModel = createMockCharacterModel({
      delete: vi.fn().mockRejectedValue(new Error('Failed to delete character')),
    });
    const vm = new RosterViewModel(failingModel, fixedClock);
    await vm.loadCharacters();

    vm.requestDelete(MOCK_SUMMARIES[0]!.id);
    await vm.confirmDelete();

    const snapshot = vm.getSnapshot();
    expect(snapshot.cards.map((c) => c.id)).toEqual(MOCK_SUMMARIES.map((s) => s.id));
    expect(snapshot.totalCount).toBe(2);
    expect(snapshot.visibleCount).toBe(2);
  });

  it('reset() also clears searchQuery and empties cards / counts', async () => {
    const { vm } = await loadVm(MOCK_SUMMARIES);
    vm.setSearchQuery('wizard');

    vm.reset();

    expect(vm.searchQuery).toBe('');
    const snapshot = vm.getSnapshot();
    expect(snapshot.searchQuery).toBe('');
    expect(snapshot.cards).toEqual([]);
    expect(snapshot.totalCount).toBe(0);
    expect(snapshot.visibleCount).toBe(0);
  });

  it('reset() clears searchQuery even when no characters were ever loaded', () => {
    const vm = new RosterViewModel(createMockCharacterModel(), fixedClock);
    vm.setSearchQuery('wizard');
    expect(vm.searchQuery).toBe('wizard');

    vm.reset();

    expect(vm.searchQuery).toBe('');
    expect(vm.getSnapshot().searchQuery).toBe('');
  });
});
