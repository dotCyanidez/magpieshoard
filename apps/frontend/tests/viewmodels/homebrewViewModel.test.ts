import { describe, expect, it, vi } from 'vitest';
import type { IHomebrewModel } from '../../src/models/homebrewModel.js';
import { HomebrewViewModel } from '../../src/viewmodels/homebrewViewModel.js';

const MOCK_HOMEBREW_ENTRIES = [
  {
    id: 'hb-species-001',
    ownerUserId: '11111111-2222-3333-4444-555555555555',
    source: 'homebrew' as const,
    type: 'species' as const,
    name: 'Clockwork Magpie',
    shortDescription: 'Gilded avian constructs drawn to arcane curios.',
    description: 'Forged in brass and silver, Clockwork Magpies hoard trinkets and spells.',
    templateSourceId: null,
    payload: { speedFt: 30, size: 'Small' },
    createdAt: '2026-12-14T00:00:00.000Z',
    updatedAt: '2026-12-14T00:00:00.000Z',
  },
  {
    id: 'hb-class-002',
    ownerUserId: '11111111-2222-3333-4444-555555555555',
    source: 'homebrew' as const,
    type: 'class' as const,
    name: 'Runesmith',
    shortDescription: 'Armored crafter who etches wards into steel.',
    description: 'A frontline martial artisan who channels carved runes.',
    templateSourceId: null,
    payload: { hitDie: 10 },
    createdAt: '2026-12-14T01:00:00.000Z',
    updatedAt: '2026-12-14T01:00:00.000Z',
  },
  {
    id: 'hb-item-003',
    ownerUserId: '11111111-2222-3333-4444-555555555555',
    source: 'homebrew' as const,
    type: 'item' as const,
    name: 'Gilded Lantern',
    shortDescription: 'Reveals hidden illusions within 30 feet.',
    description: 'A warm amber lantern forged for dungeon delvers.',
    templateSourceId: null,
    payload: { rarity: 'uncommon' },
    createdAt: '2026-12-14T02:00:00.000Z',
    updatedAt: '2026-12-14T02:00:00.000Z',
  },
];

function createMockHomebrewModel(overrides: Partial<IHomebrewModel> = {}): IHomebrewModel {
  return {
    list: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

describe('HomebrewViewModel (MVVM + SOLID DIP)', () => {
  it('initializes with empty state and exposes consistent getSnapshot() values', () => {
    const vm = new HomebrewViewModel(createMockHomebrewModel());

    expect(vm.items).toEqual([]);
    expect(vm.filteredItems).toEqual([]);
    expect(vm.activeTypeFilter).toBe('all');
    expect(vm.searchQuery).toBe('');
    expect(vm.isLoading).toBe(false);
    expect(vm.error).toBeNull();

    expect(vm.getSnapshot()).toMatchObject({
      items: [],
      filteredItems: [],
      activeTypeFilter: 'all',
      searchQuery: '',
      isLoading: false,
      error: null,
    });
  });

  it('loadHomebrew() calls homebrewModel.list(), manages isLoading, sets items, clears error, and notifies listeners', async () => {
    let resolveList!: (value: typeof MOCK_HOMEBREW_ENTRIES) => void;
    const pendingList = new Promise<typeof MOCK_HOMEBREW_ENTRIES>((resolve) => {
      resolveList = resolve;
    });

    const homebrewModel = createMockHomebrewModel({
      list: vi
        .fn()
        .mockRejectedValueOnce(new Error('Temporary network outage'))
        .mockReturnValueOnce(pendingList),
    });
    const vm = new HomebrewViewModel(homebrewModel);

    // Seed an error first to verify a subsequent successful load clears it
    await vm.loadHomebrew();
    expect(vm.error).toBeTruthy();

    const loadingStatesObserved: boolean[] = [];
    const listener = vi.fn(() => {
      loadingStatesObserved.push(vm.isLoading);
    });
    vm.subscribe(listener);

    const loadPromise = vm.loadHomebrew();
    expect(vm.isLoading).toBe(true);

    resolveList(MOCK_HOMEBREW_ENTRIES);
    await loadPromise;

    expect(homebrewModel.list).toHaveBeenCalledTimes(2);
    expect(vm.items).toEqual(MOCK_HOMEBREW_ENTRIES);
    expect(vm.filteredItems).toEqual(MOCK_HOMEBREW_ENTRIES);
    expect(vm.isLoading).toBe(false);
    expect(vm.error).toBeNull();
    expect(listener).toHaveBeenCalled();
    expect(loadingStatesObserved).toContain(true);
    expect(loadingStatesObserved[loadingStatesObserved.length - 1]).toBe(false);
  });

  it('loadHomebrew() keeps items empty and error null when vault is empty', async () => {
    const homebrewModel = createMockHomebrewModel({
      list: vi.fn().mockResolvedValue([]),
    });
    const vm = new HomebrewViewModel(homebrewModel);

    await vm.loadHomebrew();

    expect(homebrewModel.list).toHaveBeenCalledTimes(1);
    expect(vm.items).toEqual([]);
    expect(vm.filteredItems).toEqual([]);
    expect(vm.isLoading).toBe(false);
    expect(vm.error).toBeNull();
  });

  it('loadHomebrew() sets items to [] and populates error without throwing when homebrewModel.list() rejects', async () => {
    const homebrewModel = createMockHomebrewModel({
      list: vi
        .fn()
        .mockResolvedValueOnce(MOCK_HOMEBREW_ENTRIES)
        .mockRejectedValueOnce(new Error('Failed to load homebrew vault')),
    });
    const vm = new HomebrewViewModel(homebrewModel);

    await vm.loadHomebrew();
    expect(vm.items).toHaveLength(3);

    const listener = vi.fn();
    vm.subscribe(listener);

    await expect(vm.loadHomebrew()).resolves.not.toThrow();

    expect(vm.items).toEqual([]);
    expect(vm.filteredItems).toEqual([]);
    expect(vm.isLoading).toBe(false);
    expect(vm.error).toContain('Failed to load homebrew vault');
    expect(listener).toHaveBeenCalled();
  });

  it('setTypeFilter() updates activeTypeFilter, filters filteredItems by type, and notifies listeners', async () => {
    const homebrewModel = createMockHomebrewModel({
      list: vi.fn().mockResolvedValue(MOCK_HOMEBREW_ENTRIES),
    });
    const vm = new HomebrewViewModel(homebrewModel);
    await vm.loadHomebrew();

    const listener = vi.fn();
    vm.subscribe(listener);

    vm.setTypeFilter('species');
    expect(vm.activeTypeFilter).toBe('species');
    expect(vm.filteredItems).toEqual([MOCK_HOMEBREW_ENTRIES[0]]);
    expect(listener).toHaveBeenCalledTimes(1);

    vm.setTypeFilter('feat');
    expect(vm.activeTypeFilter).toBe('feat');
    expect(vm.filteredItems).toEqual([]);
    expect(listener).toHaveBeenCalledTimes(2);

    vm.setTypeFilter('all');
    expect(vm.activeTypeFilter).toBe('all');
    expect(vm.filteredItems).toEqual(MOCK_HOMEBREW_ENTRIES);
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it('setSearchQuery() filters filteredItems case-insensitively by name or type and notifies listeners', async () => {
    const homebrewModel = createMockHomebrewModel({
      list: vi.fn().mockResolvedValue(MOCK_HOMEBREW_ENTRIES),
    });
    const vm = new HomebrewViewModel(homebrewModel);
    await vm.loadHomebrew();

    const listener = vi.fn();
    vm.subscribe(listener);

    // Match by name (case-insensitive)
    vm.setSearchQuery('MAGPIE');
    expect(vm.searchQuery).toBe('MAGPIE');
    expect(vm.filteredItems).toEqual([MOCK_HOMEBREW_ENTRIES[0]]);
    expect(listener).toHaveBeenCalledTimes(1);

    // Match by type (case-insensitive)
    vm.setSearchQuery('ItEm');
    expect(vm.searchQuery).toBe('ItEm');
    expect(vm.filteredItems).toEqual([MOCK_HOMEBREW_ENTRIES[2]]);
    expect(listener).toHaveBeenCalledTimes(2);

    // Combine with activeTypeFilter
    vm.setTypeFilter('class');
    vm.setSearchQuery('rune');
    expect(vm.filteredItems).toEqual([MOCK_HOMEBREW_ENTRIES[1]]);

    vm.setSearchQuery('lantern');
    expect(vm.filteredItems).toEqual([]);
  });

  it('subscribe() returns an unsubscribe function that stops further notifications', () => {
    const vm = new HomebrewViewModel(createMockHomebrewModel());
    const listener = vi.fn();

    const unsubscribe = vm.subscribe(listener);
    vm.setSearchQuery('relic');
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    vm.setSearchQuery('feat');
    vm.setTypeFilter('feat');
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
