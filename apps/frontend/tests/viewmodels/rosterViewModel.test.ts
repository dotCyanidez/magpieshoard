import { describe, expect, it, vi } from 'vitest';
import type { CharacterSummaryDto } from '@magpies-hoard/domain';
import type { ICharacterModel } from '../../src/models/characterModel.js';
import { RosterViewModel } from '../../src/viewmodels/rosterViewModel.js';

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
    updatedAt: '2026-12-12T11:00:00.000Z',
  },
];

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
