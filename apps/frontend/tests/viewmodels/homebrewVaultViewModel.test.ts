import { describe, expect, it, vi } from 'vitest';
import type { IDeleteHomebrewModel, IHomebrewModel } from '../../src/models/homebrewModel.js';
import { HomebrewViewModel } from '../../src/viewmodels/homebrewViewModel.js';

const MOCK_VAULT_ENTRIES = [
  {
    id: 'hb-species-vesperian',
    ownerUserId: '11111111-2222-3333-4444-555555555555',
    source: 'homebrew' as const,
    type: 'species' as const,
    name: 'Vesperian',
    shortDescription: 'Nocturnal moth-kin with twilight echolocation.',
    description: 'Born beneath eclipsed moons, Vesperians glide silently across cavern canopies.',
    templateSourceId: null,
    payload: { speedFt: 30, size: 'Medium' },
    createdAt: '2026-12-14T00:00:00.000Z',
    updatedAt: '2026-12-14T00:00:00.000Z',
  },
  {
    id: 'hb-class-chronomancer',
    ownerUserId: '11111111-2222-3333-4444-555555555555',
    source: 'homebrew' as const,
    type: 'class' as const,
    name: 'Chronomancer',
    shortDescription: 'Temporal arcanist bending initiative and echo turns.',
    description: 'Masters of hourglass fractures who borrow moments from parallel timelines.',
    templateSourceId: null,
    payload: { hitDie: 6 },
    createdAt: '2026-12-14T01:00:00.000Z',
    updatedAt: '2026-12-14T01:00:00.000Z',
  },
  {
    id: 'hb-subclass-gilded-wing',
    ownerUserId: '11111111-2222-3333-4444-555555555555',
    source: 'homebrew' as const,
    type: 'subclass' as const,
    name: 'Oath of the Gilded Wing',
    shortDescription: 'Paladin archetype sworn to guard ancient reliquaries.',
    description: 'Channel radiant feathers to shield allies and punish hoard-breakers.',
    templateSourceId: null,
    payload: { parentClass: 'Paladin' },
    createdAt: '2026-12-14T02:00:00.000Z',
    updatedAt: '2026-12-14T02:00:00.000Z',
  },
  {
    id: 'hb-background-archivist',
    ownerUserId: '11111111-2222-3333-4444-555555555555',
    source: 'homebrew' as const,
    type: 'background' as const,
    name: 'Vault Archivist',
    shortDescription: 'Keeper of forgotten ledgers and ciphered maps.',
    description: 'Trained in dusty scriptoriums to catalog cursed artifacts safely.',
    templateSourceId: null,
    payload: { originFeat: 'Skilled' },
    createdAt: '2026-12-14T03:00:00.000Z',
    updatedAt: '2026-12-14T03:00:00.000Z',
  },
  {
    id: 'hb-item-sunforged-longsword',
    ownerUserId: '11111111-2222-3333-4444-555555555555',
    source: 'homebrew' as const,
    type: 'item' as const,
    name: 'Sunforged Longsword',
    shortDescription: 'Solar blade that flares with golden daylight.',
    description: 'Tempered in phoenix embers, this relic sheds bright light on command.',
    templateSourceId: null,
    payload: { rarity: 'rare' },
    createdAt: '2026-12-14T04:00:00.000Z',
    updatedAt: '2026-12-14T04:00:00.000Z',
  },
  {
    id: 'hb-feat-magpies-keen-eye',
    ownerUserId: '11111111-2222-3333-4444-555555555555',
    source: 'homebrew' as const,
    type: 'feat' as const,
    name: "Magpie's Keen Eye",
    shortDescription: 'Spot hidden compartments and gleaming traps effortlessly.',
    description: 'Grants keen appraisal of gemstones, secret catches, and subtle illusions.',
    templateSourceId: null,
    payload: { category: 'General' },
    createdAt: '2026-12-14T05:00:00.000Z',
    updatedAt: '2026-12-14T05:00:00.000Z',
  },
];

function createMockReadModel(overrides: Partial<IHomebrewModel> = {}): IHomebrewModel {
  return {
    list: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

function createMockDeleteModel(
  overrides: Partial<IDeleteHomebrewModel> = {},
): IDeleteHomebrewModel {
  return {
    delete: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe('HomebrewViewModel — Saved Vault (HB-00b)', () => {
  it('supports ISP constructor (readModel, deleteModel) and initializes typeCounts to all zeros and deletingId to null', () => {
    const readModel = createMockReadModel();
    const deleteModel = createMockDeleteModel();
    const vm = new HomebrewViewModel(readModel, deleteModel);

    const expectedEmptyCounts = {
      species: 0,
      class: 0,
      subclass: 0,
      background: 0,
      item: 0,
      feat: 0,
    };

    expect(vm.typeCounts).toEqual(expectedEmptyCounts);
    expect(vm.deletingId).toBeNull();
    expect(vm.getSnapshot()).toMatchObject({
      typeCounts: expectedEmptyCounts,
      deletingId: null,
    });
  });

  it('computes typeCounts and getSnapshot().typeCounts accurately across all six HomebrewType values after loadHomebrew()', async () => {
    const secondSpecies = {
      ...MOCK_VAULT_ENTRIES[0],
      id: 'hb-species-starling',
      name: 'Starlingfolk',
    };
    const entries = [...MOCK_VAULT_ENTRIES, secondSpecies];

    const readModel = createMockReadModel({
      list: vi.fn().mockResolvedValue(entries),
    });
    const vm = new HomebrewViewModel(readModel, createMockDeleteModel());

    await vm.loadHomebrew();

    const expectedCounts = {
      species: 2,
      class: 1,
      subclass: 1,
      background: 1,
      item: 1,
      feat: 1,
    };

    expect(vm.typeCounts).toEqual(expectedCounts);
    expect(vm.getSnapshot().typeCounts).toEqual(expectedCounts);
  });

  it('setSearchQuery() matches case-insensitively across name, type, shortDescription, and description, combined with activeTypeFilter', async () => {
    const readModel = createMockReadModel({
      list: vi.fn().mockResolvedValue(MOCK_VAULT_ENTRIES),
    });
    const vm = new HomebrewViewModel(readModel, createMockDeleteModel());
    await vm.loadHomebrew();

    // Match by name
    vm.setSearchQuery('VESPERIAN');
    expect(vm.filteredItems).toEqual([MOCK_VAULT_ENTRIES[0]]);

    // Match by type
    vm.setSearchQuery('SuBcLaSs');
    expect(vm.filteredItems).toEqual([MOCK_VAULT_ENTRIES[2]]);

    // Match by shortDescription
    vm.setSearchQuery('TEMPORAL ARCANIST');
    expect(vm.filteredItems).toEqual([MOCK_VAULT_ENTRIES[1]]);

    // Match by description
    vm.setSearchQuery('phoenix embers');
    expect(vm.filteredItems).toEqual([MOCK_VAULT_ENTRIES[4]]);

    // Combined with activeTypeFilter: matching type includes entry
    vm.setTypeFilter('item');
    vm.setSearchQuery('phoenix embers');
    expect(vm.filteredItems).toEqual([MOCK_VAULT_ENTRIES[4]]);

    // Combined with activeTypeFilter: non-matching type excludes entry
    vm.setTypeFilter('feat');
    vm.setSearchQuery('phoenix embers');
    expect(vm.filteredItems).toEqual([]);

    // Clearing search while keeping type filter returns entries of that type
    vm.setSearchQuery('');
    expect(vm.filteredItems).toEqual([MOCK_VAULT_ENTRIES[5]]);
  });

  it('deleteHomebrew(id) tracks deletingId in-flight, removes entry, updates typeCounts, clears error, notifies listeners, and returns true', async () => {
    let resolveDelete!: () => void;
    const pendingDelete = new Promise<void>((resolve) => {
      resolveDelete = resolve;
    });

    const readModel = createMockReadModel({
      list: vi.fn().mockResolvedValue(MOCK_VAULT_ENTRIES),
    });
    const deleteModel = createMockDeleteModel({
      delete: vi
        .fn()
        .mockRejectedValueOnce(new Error('Transient delete failure'))
        .mockReturnValueOnce(pendingDelete),
    });
    const vm = new HomebrewViewModel(readModel, deleteModel);
    await vm.loadHomebrew();

    // Seed an error first to confirm a subsequent successful delete clears it
    const failedResult = await vm.deleteHomebrew('hb-species-vesperian');
    expect(failedResult).toBe(false);
    expect(vm.error).toBeTruthy();

    const deletingIdsObserved: Array<string | null> = [];
    const listener = vi.fn(() => {
      deletingIdsObserved.push(vm.deletingId);
    });
    vm.subscribe(listener);

    const deletePromise = vm.deleteHomebrew('hb-species-vesperian');
    expect(vm.deletingId).toBe('hb-species-vesperian');
    expect(vm.getSnapshot().deletingId).toBe('hb-species-vesperian');

    resolveDelete();
    const result = await deletePromise;

    expect(result).toBe(true);
    expect(deleteModel.delete).toHaveBeenCalledWith('hb-species-vesperian');
    expect(vm.items.some((entry) => entry.id === 'hb-species-vesperian')).toBe(false);
    expect(vm.filteredItems.some((entry) => entry.id === 'hb-species-vesperian')).toBe(false);
    expect(vm.items).toHaveLength(MOCK_VAULT_ENTRIES.length - 1);
    expect(vm.typeCounts.species).toBe(0);
    expect(vm.getSnapshot().typeCounts.species).toBe(0);
    expect(vm.deletingId).toBeNull();
    expect(vm.getSnapshot().deletingId).toBeNull();
    expect(vm.error).toBeNull();
    expect(listener).toHaveBeenCalled();
    expect(deletingIdsObserved).toContain('hb-species-vesperian');
    expect(deletingIdsObserved[deletingIdsObserved.length - 1]).toBeNull();
  });

  it('deleteHomebrew(id) keeps items and typeCounts unchanged, sets error, clears deletingId, notifies listeners, and returns false on rejection', async () => {
    const readModel = createMockReadModel({
      list: vi.fn().mockResolvedValue(MOCK_VAULT_ENTRIES),
    });
    const deleteModel = createMockDeleteModel({
      delete: vi.fn().mockRejectedValue(new Error('Vault deletion rejected')),
    });
    const vm = new HomebrewViewModel(readModel, deleteModel);
    await vm.loadHomebrew();

    const listener = vi.fn();
    vm.subscribe(listener);

    const result = await vm.deleteHomebrew('hb-item-sunforged-longsword');

    expect(result).toBe(false);
    expect(deleteModel.delete).toHaveBeenCalledWith('hb-item-sunforged-longsword');
    expect(vm.items).toEqual(MOCK_VAULT_ENTRIES);
    expect(vm.filteredItems).toEqual(MOCK_VAULT_ENTRIES);
    expect(vm.typeCounts.item).toBe(1);
    expect(vm.error).toContain('Vault deletion rejected');
    expect(vm.deletingId).toBeNull();
    expect(vm.getSnapshot().deletingId).toBeNull();
    expect(listener).toHaveBeenCalled();
  });
});
