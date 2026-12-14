import { describe, expect, it, vi } from 'vitest';
import type { CreateHomebrewRequest, HomebrewEntryDto } from '@magpies-hoard/domain';
import type { IWriteHomebrewModel } from '../../src/models/homebrewModel.js';
import { ItemCreatorViewModel } from '../../src/viewmodels/itemCreatorViewModel.js';

const ITEM_ATTACHMENT_CATEGORIES = ['modifiers', 'spells', 'actions'] as const;

function createMockWriteModel(
  overrides: Partial<IWriteHomebrewModel> = {},
): IWriteHomebrewModel {
  return {
    create: vi.fn().mockImplementation(
      async (input: CreateHomebrewRequest): Promise<HomebrewEntryDto> => ({
        ...input,
        id: 'hb-item-1',
        ownerUserId: 'user-1',
        source: 'homebrew',
        createdAt: '2026-12-14T00:00:00.000Z',
        updatedAt: '2026-12-14T00:00:00.000Z',
      }),
    ),
    ...overrides,
  };
}

describe('ItemCreatorViewModel — HB-05 / HB-05b', () => {
  it('initializes with empty item draft and default transient state in getSnapshot()', () => {
    const vm = new ItemCreatorViewModel(createMockWriteModel());
    const snapshot = vm.getSnapshot();

    expect(snapshot.draft).toEqual({
      name: '',
      itemCategory: '',
      baseItem: '',
      damageDiceSource: 'base',
      damageDiceOverride: '',
      rarity: '',
      costGp: '',
      weightLb: '',
      requiresAttunement: false,
      isCursed: false,
      attunementPrerequisite: '',
      description: '',
      maxCharges: '',
      resetType: '',
      recoveryFormula: '',
      attachments: {
        modifiers: [],
        spells: [],
        actions: [],
      },
    });
    expect(snapshot.canContinueToOverview).toBe(false);
    expect(vm.canContinueToOverview).toBe(false);
    expect(snapshot.activeAttachmentModal).toBeNull();
    expect(snapshot.editingAttachment).toBeNull();
    expect(snapshot.isSaving).toBe(false);
    expect(snapshot.error).toBeNull();
    expect(snapshot.savedEntry).toBeNull();
  });

  it('updateIdentity() updates item fields, notifies listeners, and sets canContinueToOverview only when name, itemCategory, rarity, and description are all non-empty', () => {
    const vm = new ItemCreatorViewModel(createMockWriteModel());
    const listener = vi.fn();
    const unsubscribe = vm.subscribe(listener);

    // Whitespace-only values must not enable continue
    vm.updateIdentity({
      name: '   ',
      itemCategory: '   ',
      rarity: '   ',
      description: '   ',
    });
    expect(vm.canContinueToOverview).toBe(false);
    expect(vm.getSnapshot().canContinueToOverview).toBe(false);

    // Missing description
    vm.updateIdentity({
      name: 'Sunforged Longsword',
      itemCategory: 'Weapon',
      rarity: 'Rare',
    });
    expect(vm.canContinueToOverview).toBe(false);

    // All 4 required fields populated
    vm.updateIdentity({
      description: 'A radiant blade forged in the embers of a fallen star.',
    });
    expect(vm.canContinueToOverview).toBe(true);
    expect(vm.getSnapshot().canContinueToOverview).toBe(true);

    // Update optional fields
    vm.updateIdentity({
      baseItem: 'Longsword',
      damageDiceSource: 'override',
      damageDiceOverride: '1d10',
      costGp: '2500',
      weightLb: '3',
      requiresAttunement: true,
      isCursed: false,
      attunementPrerequisite: 'by a Paladin or Cleric',
      maxCharges: '5',
      resetType: 'Dawn',
      recoveryFormula: '1d4 + 1',
    });

    expect(listener).toHaveBeenCalledTimes(4);
    expect(vm.getSnapshot().draft).toMatchObject({
      name: 'Sunforged Longsword',
      itemCategory: 'Weapon',
      baseItem: 'Longsword',
      damageDiceSource: 'override',
      damageDiceOverride: '1d10',
      rarity: 'Rare',
      costGp: '2500',
      weightLb: '3',
      requiresAttunement: true,
      isCursed: false,
      attunementPrerequisite: 'by a Paladin or Cleric',
      description: 'A radiant blade forged in the embers of a fallen star.',
      maxCharges: '5',
      resetType: 'Dawn',
      recoveryFormula: '1d4 + 1',
    });

    // Clearing any required field disables continue
    vm.updateIdentity({ rarity: '' });
    expect(vm.canContinueToOverview).toBe(false);
    expect(vm.getSnapshot().canContinueToOverview).toBe(false);

    // Unsubscribe stops notifications
    unsubscribe();
    vm.updateIdentity({ rarity: 'Rare' });
    expect(listener).toHaveBeenCalledTimes(5);
    expect(vm.canContinueToOverview).toBe(true);
  });

  it('supports attachment CRUD across modifiers, spells, and actions while ignoring blank labels and notifying listeners', () => {
    const vm = new ItemCreatorViewModel(createMockWriteModel());
    const listener = vi.fn();
    vm.subscribe(listener);

    for (const category of ITEM_ATTACHMENT_CATEGORIES) {
      vm.openAttachmentModal(category);
      expect(vm.getSnapshot().activeAttachmentModal).toBe(category);
      expect(vm.getSnapshot().editingAttachment).toBeNull();

      // Blank label is ignored
      vm.addAttachment(category, '   ', 'Ignored detail');
      expect(vm.getSnapshot().draft.attachments[category]).toEqual([]);

      // Valid add
      vm.addAttachment(category, `${category} label`, `${category} detail`);
      expect(vm.getSnapshot().activeAttachmentModal).toBeNull();
      expect(vm.getSnapshot().editingAttachment).toBeNull();

      const items = vm.getSnapshot().draft.attachments[category];
      expect(items).toHaveLength(1);
      expect(items[0]).toMatchObject({
        label: `${category} label`,
        detail: `${category} detail`,
      });
      expect(items[0].id).toBeTruthy();
    }

    // Open and close modal without mutating attachments
    vm.openAttachmentModal('spells');
    expect(vm.getSnapshot().activeAttachmentModal).toBe('spells');
    vm.closeAttachmentModal();
    expect(vm.getSnapshot().activeAttachmentModal).toBeNull();
    expect(vm.getSnapshot().editingAttachment).toBeNull();

    // Edit an existing modifier attachment
    const modifierId = vm.getSnapshot().draft.attachments.modifiers[0].id;
    vm.openEditAttachmentModal('modifiers', modifierId);
    expect(vm.getSnapshot().activeAttachmentModal).toBe('modifiers');
    expect(vm.getSnapshot().editingAttachment?.id).toBe(modifierId);

    // Blank label on update is ignored
    vm.updateAttachment('modifiers', modifierId, '   ', 'Should not overwrite');
    expect(vm.getSnapshot().draft.attachments.modifiers[0].label).toBe('modifiers label');

    // Valid update
    vm.updateAttachment('modifiers', modifierId, '+2 Attack & Damage', 'Radiant bonus vs undead');
    expect(vm.getSnapshot().activeAttachmentModal).toBeNull();
    expect(vm.getSnapshot().editingAttachment).toBeNull();
    expect(vm.getSnapshot().draft.attachments.modifiers[0]).toMatchObject({
      id: modifierId,
      label: '+2 Attack & Damage',
      detail: 'Radiant bonus vs undead',
    });

    // Remove one attachment without affecting other categories
    const spellId = vm.getSnapshot().draft.attachments.spells[0].id;
    vm.removeAttachment('spells', spellId);
    expect(vm.getSnapshot().draft.attachments.spells).toEqual([]);
    expect(vm.getSnapshot().draft.attachments.modifiers).toHaveLength(1);
    expect(vm.getSnapshot().draft.attachments.actions).toHaveLength(1);

    expect(listener.mock.calls.length).toBeGreaterThanOrEqual(10);
  });

  it('buildCreateRequest() constructs a valid CreateHomebrewRequest with type item and expected payload fields', () => {
    const vm = new ItemCreatorViewModel(createMockWriteModel());
    vm.updateIdentity({
      name: '  Sunforged Longsword  ',
      itemCategory: 'Weapon',
      baseItem: 'Longsword',
      damageDiceSource: 'base',
      rarity: 'Rare',
      costGp: '2500',
      weightLb: '3',
      requiresAttunement: true,
      isCursed: false,
      attunementPrerequisite: 'by a creature of good alignment',
      description: '  A radiant blade forged in the embers of a fallen star.  ',
      maxCharges: '5',
      resetType: 'Dawn',
      recoveryFormula: '1d4 + 1',
    });

    vm.addAttachment('modifiers', '+1 Weapon', 'Bonus to attack and damage rolls');
    vm.addAttachment('spells', 'Daylight', 'Costs 2 charges');
    vm.addAttachment('actions', 'Solar Flare', '1 Action — 2d6 radiant burst');

    const req = vm.buildCreateRequest();
    expect(req.type).toBe('item');
    expect(req.name).toBe('Sunforged Longsword');
    expect(typeof req.shortDescription).toBe('string');
    expect(req.shortDescription.length).toBeGreaterThan(0);
    expect(req.description).toBe('A radiant blade forged in the embers of a fallen star.');

    expect(req.payload).toMatchObject({
      itemType: 'Weapon',
      baseItem: 'Longsword',
      rarity: 'Rare',
      requiresAttunement: true,
      isCursed: false,
      resetType: 'Dawn',
      recoveryFormula: '1d4 + 1',
    });
    expect(req.payload).toHaveProperty('charges');
    expect(String(req.payload.charges)).toBe('5');
    expect(Array.isArray(req.payload.modifiers)).toBe(true);
    expect(req.payload.modifiers as unknown[]).toHaveLength(1);
    expect(Array.isArray(req.payload.spells)).toBe(true);
    expect(req.payload.spells as unknown[]).toHaveLength(1);
    expect(Array.isArray(req.payload.actions)).toBe(true);
    expect(req.payload.actions as unknown[]).toHaveLength(1);
  });

  it('saveItem() calls writeModel.create(), tracks isSaving, stores savedEntry, and handles errors cleanly without throwing', async () => {
    let resolveCreate!: (entry: HomebrewEntryDto) => void;
    const createMock = vi.fn().mockImplementation(
      () =>
        new Promise<HomebrewEntryDto>((resolve) => {
          resolveCreate = resolve;
        }),
    );
    const vm = new ItemCreatorViewModel(createMockWriteModel({ create: createMock }));
    vm.updateIdentity({
      name: 'Sunforged Longsword',
      itemCategory: 'Weapon',
      rarity: 'Rare',
      description: 'A radiant blade forged in the embers of a fallen star.',
    });

    const savePromise = vm.saveItem();
    expect(vm.getSnapshot().isSaving).toBe(true);
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(createMock).toHaveBeenCalledWith(vm.buildCreateRequest());

    const createdEntry: HomebrewEntryDto = {
      ...vm.buildCreateRequest(),
      id: 'hb-sunforged-longsword',
      ownerUserId: 'user-1',
      source: 'homebrew',
      createdAt: '2026-12-14T00:00:00.000Z',
      updatedAt: '2026-12-14T00:00:00.000Z',
    };
    resolveCreate(createdEntry);

    const result = await savePromise;
    expect(result).toEqual(createdEntry);
    expect(vm.getSnapshot().isSaving).toBe(false);
    expect(vm.getSnapshot().savedEntry).toEqual(createdEntry);
    expect(vm.getSnapshot().error).toBeNull();

    // Rejection is handled cleanly without throwing
    const failingCreate = vi.fn().mockRejectedValue(new Error('Database unavailable'));
    const failingVm = new ItemCreatorViewModel(createMockWriteModel({ create: failingCreate }));
    failingVm.updateIdentity({
      name: 'Sunforged Longsword',
      itemCategory: 'Weapon',
      rarity: 'Rare',
      description: 'A radiant blade forged in the embers of a fallen star.',
    });

    const failedResult = await failingVm.saveItem();
    expect(failedResult).toBeNull();
    expect(failingVm.getSnapshot().isSaving).toBe(false);
    expect(failingVm.getSnapshot().savedEntry).toBeNull();
    expect(failingVm.getSnapshot().error).toBeTruthy();
  });

  it('reset() restores initial state and notifies listeners', async () => {
    const vm = new ItemCreatorViewModel(createMockWriteModel());
    vm.updateIdentity({
      name: 'Sunforged Longsword',
      itemCategory: 'Weapon',
      baseItem: 'Longsword',
      damageDiceSource: 'override',
      damageDiceOverride: '1d10',
      rarity: 'Rare',
      costGp: '2500',
      weightLb: '3',
      requiresAttunement: true,
      isCursed: true,
      attunementPrerequisite: 'by a Paladin',
      description: 'A radiant blade.',
      maxCharges: '5',
      resetType: 'Dawn',
      recoveryFormula: '1d4 + 1',
    });
    vm.addAttachment('modifiers', '+1 Weapon', 'Bonus to attack and damage');
    vm.openAttachmentModal('spells');
    await vm.saveItem();

    const listener = vi.fn();
    vm.subscribe(listener);

    vm.reset();

    expect(listener).toHaveBeenCalledTimes(1);
    const snapshot = vm.getSnapshot();
    expect(snapshot.draft).toEqual({
      name: '',
      itemCategory: '',
      baseItem: '',
      damageDiceSource: 'base',
      damageDiceOverride: '',
      rarity: '',
      costGp: '',
      weightLb: '',
      requiresAttunement: false,
      isCursed: false,
      attunementPrerequisite: '',
      description: '',
      maxCharges: '',
      resetType: '',
      recoveryFormula: '',
      attachments: {
        modifiers: [],
        spells: [],
        actions: [],
      },
    });
    expect(snapshot.canContinueToOverview).toBe(false);
    expect(snapshot.activeAttachmentModal).toBeNull();
    expect(snapshot.editingAttachment).toBeNull();
    expect(snapshot.isSaving).toBe(false);
    expect(snapshot.error).toBeNull();
    expect(snapshot.savedEntry).toBeNull();
  });
});
