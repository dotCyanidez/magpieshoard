import { describe, expect, it, vi } from 'vitest';
import type { CreateHomebrewRequest, HomebrewEntryDto } from '@magpies-hoard/domain';
import type { IWriteHomebrewModel } from '../../src/models/homebrewModel.js';
import { FeatCreatorViewModel } from '../../src/viewmodels/featCreatorViewModel.js';

const FEAT_ATTACHMENT_CATEGORIES = [
  'prerequisites',
  'options',
  'modifiers',
  'spells',
  'actions',
  'creatures',
] as const;

function createMockWriteModel(
  overrides: Partial<IWriteHomebrewModel> = {},
): IWriteHomebrewModel {
  return {
    create: vi.fn().mockImplementation(
      async (input: CreateHomebrewRequest): Promise<HomebrewEntryDto> => ({
        ...input,
        id: 'hb-feat-1',
        ownerUserId: 'user-1',
        source: 'homebrew',
        createdAt: '2026-12-14T00:00:00.000Z',
        updatedAt: '2026-12-14T00:00:00.000Z',
      }),
    ),
    ...overrides,
  };
}

describe('FeatCreatorViewModel — 10 / 10b', () => {
  it('initializes with empty feat draft and default transient state in getSnapshot()', () => {
    const vm = new FeatCreatorViewModel(createMockWriteModel());
    const snapshot = vm.getSnapshot();

    expect(snapshot.draft).toEqual({
      name: '',
      description: '',
      attachments: {
        prerequisites: [],
        options: [],
        modifiers: [],
        spells: [],
        actions: [],
        creatures: [],
      },
    });
    expect(snapshot.activeAttachmentModal).toBeNull();
    expect(snapshot.editingAttachment).toBeNull();
    expect(snapshot.isSaving).toBe(false);
    expect(snapshot.error).toBeNull();
    expect(snapshot.savedEntry).toBeNull();
    expect(snapshot.canContinueToOverview).toBe(false);
  });

  it('updateIdentity() updates name and description, notifies listeners, and enables canContinueToOverview only when both are non-empty', () => {
    const vm = new FeatCreatorViewModel(createMockWriteModel());
    const listener = vi.fn();
    const unsubscribe = vm.subscribe(listener);

    // Whitespace-only values must not enable continue
    vm.updateIdentity({ name: '   ', description: '   ' });
    expect(vm.getSnapshot().canContinueToOverview).toBe(false);

    // Only name populated
    vm.updateIdentity({ name: 'Sentinel of the Hoard' });
    expect(vm.getSnapshot().canContinueToOverview).toBe(false);

    // Both name and description populated
    vm.updateIdentity({
      description: 'You stand resolute over fallen allies, punishing foes who strike nearby.',
    });
    expect(vm.getSnapshot().canContinueToOverview).toBe(true);
    expect(vm.getSnapshot().draft).toMatchObject({
      name: 'Sentinel of the Hoard',
      description: 'You stand resolute over fallen allies, punishing foes who strike nearby.',
    });
    expect(listener).toHaveBeenCalledTimes(3);

    // Clearing name disables continue
    vm.updateIdentity({ name: '' });
    expect(vm.getSnapshot().canContinueToOverview).toBe(false);

    // Restoring name and clearing description disables continue
    vm.updateIdentity({ name: 'Sentinel of the Hoard', description: '   ' });
    expect(vm.getSnapshot().canContinueToOverview).toBe(false);

    // Unsubscribe stops listener notifications
    unsubscribe();
    vm.updateIdentity({
      description: 'You stand resolute over fallen allies, punishing foes who strike nearby.',
    });
    expect(listener).toHaveBeenCalledTimes(5);
    expect(vm.getSnapshot().canContinueToOverview).toBe(true);
  });

  it('supports attachment CRUD across all 6 categories while ignoring blank labels and notifying listeners', () => {
    const vm = new FeatCreatorViewModel(createMockWriteModel());
    const listener = vi.fn();
    vm.subscribe(listener);

    for (const category of FEAT_ATTACHMENT_CATEGORIES) {
      vm.openAttachmentModal(category);
      expect(vm.getSnapshot().activeAttachmentModal).toBe(category);
      expect(vm.getSnapshot().editingAttachment).toBeNull();

      // Blank label is ignored
      vm.addAttachment(category, '   ', 'Ignored detail');
      expect(vm.getSnapshot().draft.attachments[category]).toEqual([]);

      // Valid add
      vm.addAttachment(category, `${category} label`, `${category} detail`, 4);
      expect(vm.getSnapshot().activeAttachmentModal).toBeNull();
      expect(vm.getSnapshot().editingAttachment).toBeNull();

      const items = vm.getSnapshot().draft.attachments[category];
      expect(items).toHaveLength(1);
      expect(items[0]).toMatchObject({
        category,
        label: `${category} label`,
        detail: `${category} detail`,
        levelRequired: 4,
      });
      expect(items[0].id).toBeTruthy();
    }

    // Open and close modal without mutating attachments
    vm.openAttachmentModal('spells');
    expect(vm.getSnapshot().activeAttachmentModal).toBe('spells');
    vm.closeAttachmentModal();
    expect(vm.getSnapshot().activeAttachmentModal).toBeNull();
    expect(vm.getSnapshot().editingAttachment).toBeNull();

    // Edit an existing prerequisite attachment
    const prereqId = vm.getSnapshot().draft.attachments.prerequisites[0].id;
    vm.openEditAttachmentModal('prerequisites', prereqId);
    expect(vm.getSnapshot().activeAttachmentModal).toBe('prerequisites');
    expect(vm.getSnapshot().editingAttachment?.id).toBe(prereqId);

    // Blank label on update is ignored
    vm.updateAttachment('prerequisites', prereqId, '   ', 'Should not overwrite');
    expect(vm.getSnapshot().draft.attachments.prerequisites[0].label).toBe('prerequisites label');

    // Valid update
    vm.updateAttachment(
      'prerequisites',
      prereqId,
      'Level 4+ Character',
      'Requires Strength 13 or higher',
      4,
    );
    expect(vm.getSnapshot().activeAttachmentModal).toBeNull();
    expect(vm.getSnapshot().editingAttachment).toBeNull();
    expect(vm.getSnapshot().draft.attachments.prerequisites[0]).toMatchObject({
      id: prereqId,
      category: 'prerequisites',
      label: 'Level 4+ Character',
      detail: 'Requires Strength 13 or higher',
      levelRequired: 4,
    });

    // Remove one attachment without affecting other categories
    const creatureId = vm.getSnapshot().draft.attachments.creatures[0].id;
    vm.removeAttachment('creatures', creatureId);
    expect(vm.getSnapshot().draft.attachments.creatures).toEqual([]);
    expect(vm.getSnapshot().draft.attachments.prerequisites).toHaveLength(1);
    expect(vm.getSnapshot().draft.attachments.options).toHaveLength(1);
    expect(vm.getSnapshot().draft.attachments.modifiers).toHaveLength(1);
    expect(vm.getSnapshot().draft.attachments.spells).toHaveLength(1);
    expect(vm.getSnapshot().draft.attachments.actions).toHaveLength(1);

    expect(listener.mock.calls.length).toBeGreaterThanOrEqual(16);
  });

  it('buildCreateRequest() constructs a valid CreateHomebrewRequest with type feat, <= 160 char shortDescription, and all 6 attachment arrays', () => {
    const vm = new FeatCreatorViewModel(createMockWriteModel());
    const longDescription =
      '  You have mastered the art of deflecting incoming blows and rallying nearby companions in the heat of battle. Whenever an enemy within 5 feet of you attacks an ally, you may use your reaction to interpose your weapon and grant your ally a protective ward until the start of your next turn.  ';

    vm.updateIdentity({
      name: '  Sentinel of the Hoard  ',
      description: longDescription,
    });

    vm.addAttachment('prerequisites', 'Level 4+', 'Must be at least 4th level', 4);
    vm.addAttachment('options', 'Vanguard Stance', 'Choose defensive or retaliatory posture');
    vm.addAttachment('modifiers', '+1 Strength or Constitution', 'Ability score increase');
    vm.addAttachment('spells', 'Shield of Faith', 'Cast once per Long Rest without a spell slot');
    vm.addAttachment('actions', 'Intercept Strike', 'Reaction — reduce ally damage taken');
    vm.addAttachment('creatures', 'Spectral Aegis', 'Summon a floating ward construct');

    const req = vm.buildCreateRequest();
    expect(req.type).toBe('feat');
    expect(req.name).toBe('Sentinel of the Hoard');
    expect(typeof req.shortDescription).toBe('string');
    expect(req.shortDescription.length).toBeGreaterThan(0);
    expect(req.shortDescription.length).toBeLessThanOrEqual(160);
    expect(req.description).toBe(longDescription.trim());

    for (const category of FEAT_ATTACHMENT_CATEGORIES) {
      expect(Array.isArray(req.payload[category])).toBe(true);
      expect(req.payload[category] as unknown[]).toHaveLength(1);
    }
  });

  it('saveFeat() calls writeModel.create(), tracks isSaving, stores savedEntry, and captures error without throwing on rejection', async () => {
    let resolveCreate!: (entry: HomebrewEntryDto) => void;
    const createMock = vi.fn().mockImplementation(
      () =>
        new Promise<HomebrewEntryDto>((resolve) => {
          resolveCreate = resolve;
        }),
    );
    const vm = new FeatCreatorViewModel(createMockWriteModel({ create: createMock }));
    vm.updateIdentity({
      name: 'Sentinel of the Hoard',
      description: 'You guard your allies with unwavering tabletop vigilance.',
    });

    const savePromise = vm.saveFeat();
    expect(vm.getSnapshot().isSaving).toBe(true);
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(createMock).toHaveBeenCalledWith(vm.buildCreateRequest());

    const createdEntry: HomebrewEntryDto = {
      ...vm.buildCreateRequest(),
      id: 'hb-feat-sentinel-of-the-hoard',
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
    const failingVm = new FeatCreatorViewModel(createMockWriteModel({ create: failingCreate }));
    failingVm.updateIdentity({
      name: 'Sentinel of the Hoard',
      description: 'You guard your allies with unwavering tabletop vigilance.',
    });

    const failedResult = await failingVm.saveFeat();
    expect(failedResult).toBeNull();
    expect(failingVm.getSnapshot().isSaving).toBe(false);
    expect(failingVm.getSnapshot().savedEntry).toBeNull();
    expect(failingVm.getSnapshot().error).toBeTruthy();
  });

  it('reset() restores initial empty state and notifies listeners', async () => {
    const vm = new FeatCreatorViewModel(createMockWriteModel());
    vm.updateIdentity({
      name: 'Sentinel of the Hoard',
      description: 'You guard your allies with unwavering tabletop vigilance.',
    });
    vm.addAttachment('prerequisites', 'Level 4+', 'Requires 4th level', 4);
    vm.addAttachment('modifiers', '+1 Strength', 'Ability score bonus');
    vm.openAttachmentModal('spells');
    await vm.saveFeat();

    const listener = vi.fn();
    vm.subscribe(listener);

    vm.reset();

    expect(listener).toHaveBeenCalledTimes(1);
    const snapshot = vm.getSnapshot();
    expect(snapshot.draft).toEqual({
      name: '',
      description: '',
      attachments: {
        prerequisites: [],
        options: [],
        modifiers: [],
        spells: [],
        actions: [],
        creatures: [],
      },
    });
    expect(snapshot.activeAttachmentModal).toBeNull();
    expect(snapshot.editingAttachment).toBeNull();
    expect(snapshot.isSaving).toBe(false);
    expect(snapshot.error).toBeNull();
    expect(snapshot.savedEntry).toBeNull();
    expect(snapshot.canContinueToOverview).toBe(false);
  });
});
