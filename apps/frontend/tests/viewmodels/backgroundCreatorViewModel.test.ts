import { describe, expect, it, vi } from 'vitest';
import type { CreateHomebrewRequest, HomebrewEntryDto } from '@magpies-hoard/domain';
import type { IWriteHomebrewModel } from '../../src/models/homebrewModel.js';
import { BackgroundCreatorViewModel } from '../../src/viewmodels/backgroundCreatorViewModel.js';

const BACKGROUND_ATTACHMENT_CATEGORIES = ['modifiers', 'options', 'spells'] as const;

function createMockWriteModel(
  overrides: Partial<IWriteHomebrewModel> = {},
): IWriteHomebrewModel {
  return {
    create: vi.fn().mockImplementation(
      async (input: CreateHomebrewRequest): Promise<HomebrewEntryDto> => ({
        ...input,
        id: 'hb-background-1',
        ownerUserId: 'user-1',
        source: 'homebrew',
        createdAt: '2026-12-14T00:00:00.000Z',
        updatedAt: '2026-12-14T00:00:00.000Z',
      }),
    ),
    ...overrides,
  };
}

describe('BackgroundCreatorViewModel — HB-07 / HB-07f / HB-07b', () => {
  it('initializes with empty background draft and default transient state in getSnapshot()', () => {
    const vm = new BackgroundCreatorViewModel(createMockWriteModel());
    const snapshot = vm.getSnapshot();

    expect(snapshot.draft).toEqual({
      name: '',
      originFeat: '',
      abilityBonuses: [],
      skills: [],
      toolProficiency: '',
      lore: '',
      equipmentPackageA: '',
      equipmentPackageB: '50 GP',
      features: [],
    });
    expect(snapshot.canContinueToOverview).toBe(false);
    expect(vm.canContinueToOverview).toBe(false);
    expect(snapshot.featureDraft).toBeNull();
    expect(snapshot.activeAttachmentModal).toBeNull();
    expect(snapshot.editingAttachment).toBeNull();
    expect(snapshot.isSaving).toBe(false);
    expect(snapshot.error).toBeNull();
    expect(snapshot.savedEntry).toBeNull();
  });

  it('updateIdentity() updates background fields, notifies listeners, and sets canContinueToOverview only when name, originFeat, abilityBonuses, skills, and lore are all populated', () => {
    const vm = new BackgroundCreatorViewModel(createMockWriteModel());
    const listener = vi.fn();
    const unsubscribe = vm.subscribe(listener);

    // Whitespace-only values should not enable continue
    vm.updateIdentity({ name: '   ', originFeat: '   ', lore: '   ' });
    expect(vm.canContinueToOverview).toBe(false);
    expect(vm.getSnapshot().canContinueToOverview).toBe(false);

    // Missing abilityBonuses and skills
    vm.updateIdentity({
      name: 'Guild Archivist',
      originFeat: 'Skilled',
      lore: 'Keeper of ledgers, charters, and forgotten seals.',
    });
    expect(vm.canContinueToOverview).toBe(false);

    // Add ability bonus, still missing skills
    vm.addAbilityBonus('Intelligence');
    expect(vm.canContinueToOverview).toBe(false);

    // Add skill — now all 5 required fields are populated
    vm.addSkill('History');
    expect(vm.canContinueToOverview).toBe(true);
    expect(vm.getSnapshot().canContinueToOverview).toBe(true);

    // Update optional fields
    vm.updateIdentity({
      toolProficiency: "Calligrapher's Supplies",
      equipmentPackageA: 'Ledger, ink bottle, quill, guild signet, 15 GP',
      equipmentPackageB: '50 GP',
    });

    expect(listener).toHaveBeenCalledTimes(5);
    expect(vm.getSnapshot().draft).toMatchObject({
      name: 'Guild Archivist',
      originFeat: 'Skilled',
      abilityBonuses: ['Intelligence'],
      skills: ['History'],
      toolProficiency: "Calligrapher's Supplies",
      lore: 'Keeper of ledgers, charters, and forgotten seals.',
      equipmentPackageA: 'Ledger, ink bottle, quill, guild signet, 15 GP',
      equipmentPackageB: '50 GP',
    });

    // Clearing lore disables continue
    vm.updateIdentity({ lore: '   ' });
    expect(vm.canContinueToOverview).toBe(false);

    // Unsubscribe stops notifications
    unsubscribe();
    vm.updateIdentity({ lore: 'Restored lore hook.' });
    expect(listener).toHaveBeenCalledTimes(6);
    expect(vm.canContinueToOverview).toBe(true);
  });

  it('addAbilityBonus()/removeAbilityBonus() enforces max 3 unique bonuses and addSkill()/removeSkill() enforces max 2 unique skills', () => {
    const vm = new BackgroundCreatorViewModel(createMockWriteModel());
    const listener = vi.fn();
    vm.subscribe(listener);

    // Ability bonuses: max 3, no duplicates
    expect(vm.addAbilityBonus('Intelligence')).toBe(true);
    expect(vm.addAbilityBonus('Intelligence')).toBe(false);
    expect(vm.addAbilityBonus('Wisdom')).toBe(true);
    expect(vm.addAbilityBonus('Charisma')).toBe(true);
    expect(vm.addAbilityBonus('Dexterity')).toBe(false);
    expect(vm.getSnapshot().draft.abilityBonuses).toEqual([
      'Intelligence',
      'Wisdom',
      'Charisma',
    ]);

    // Removing one frees a slot
    vm.removeAbilityBonus('Wisdom');
    expect(vm.getSnapshot().draft.abilityBonuses).toEqual(['Intelligence', 'Charisma']);
    expect(vm.addAbilityBonus('Dexterity')).toBe(true);
    expect(vm.getSnapshot().draft.abilityBonuses).toEqual([
      'Intelligence',
      'Charisma',
      'Dexterity',
    ]);

    // Skills: max 2, no duplicates
    expect(vm.addSkill('History')).toBe(true);
    expect(vm.addSkill('History')).toBe(false);
    expect(vm.addSkill('Investigation')).toBe(true);
    expect(vm.addSkill('Arcana')).toBe(false);
    expect(vm.getSnapshot().draft.skills).toEqual(['History', 'Investigation']);

    // Removing one frees a slot
    vm.removeSkill('History');
    expect(vm.getSnapshot().draft.skills).toEqual(['Investigation']);
    expect(vm.addSkill('Arcana')).toBe(true);
    expect(vm.getSnapshot().draft.skills).toEqual(['Investigation', 'Arcana']);

    expect(listener.mock.calls.length).toBeGreaterThanOrEqual(8);
  });

  it('feature CRUD rejects blank names, preserves modifiers/options/spells attachments, and supports editing and removing features', () => {
    const vm = new BackgroundCreatorViewModel(createMockWriteModel());

    vm.startNewFeature();
    const initialDraft = vm.getSnapshot().featureDraft;
    expect(initialDraft).not.toBeNull();
    expect(initialDraft!.name).toBe('');
    expect(initialDraft!.description).toBe('');
    for (const category of BACKGROUND_ATTACHMENT_CATEGORIES) {
      expect(initialDraft!.attachments[category]).toEqual([]);
    }

    // Reject blank feature name
    vm.updateFeatureDraft({ name: '   ', description: 'Should be rejected' });
    expect(vm.saveFeatureDraft()).toBe(false);
    expect(vm.getSnapshot().draft.features).toHaveLength(0);

    // Populate valid feature and attach all 3 background attachment categories
    vm.updateFeatureDraft({
      name: "Archivist's Recall",
      description: 'You know where to locate rare guild charters and historical records.',
    });

    for (const category of BACKGROUND_ATTACHMENT_CATEGORIES) {
      vm.openAttachmentModal(category);
      expect(vm.getSnapshot().activeAttachmentModal).toBe(category);
      expect(vm.getSnapshot().editingAttachment).toBeNull();

      vm.addAttachmentToDraft(
        category,
        `${category} label`,
        `${category} detail`,
      );

      expect(vm.getSnapshot().activeAttachmentModal).toBeNull();
      const items = vm.getSnapshot().featureDraft!.attachments[category];
      expect(items).toHaveLength(1);
      expect(items[0]).toMatchObject({
        label: `${category} label`,
        detail: `${category} detail`,
      });
    }

    // Edit an existing attachment
    const modifierId = vm.getSnapshot().featureDraft!.attachments.modifiers[0].id;
    vm.openEditAttachmentModal('modifiers', modifierId);
    expect(vm.getSnapshot().activeAttachmentModal).toBe('modifiers');
    expect(vm.getSnapshot().editingAttachment?.id).toBe(modifierId);

    vm.updateAttachmentInDraft(
      'modifiers',
      modifierId,
      'History Bonus +2',
      'Advantage on archive lookups',
    );
    expect(vm.getSnapshot().activeAttachmentModal).toBeNull();
    expect(vm.getSnapshot().editingAttachment).toBeNull();
    expect(vm.getSnapshot().featureDraft!.attachments.modifiers[0]).toMatchObject({
      id: modifierId,
      label: 'History Bonus +2',
      detail: 'Advantage on archive lookups',
    });

    // Remove one attachment without affecting others
    const optionId = vm.getSnapshot().featureDraft!.attachments.options[0].id;
    vm.removeAttachmentFromDraft('options', optionId);
    expect(vm.getSnapshot().featureDraft!.attachments.options).toEqual([]);
    expect(vm.getSnapshot().featureDraft!.attachments.spells).toHaveLength(1);

    // Save feature and verify attachments are preserved
    expect(vm.saveFeatureDraft()).toBe(true);
    expect(vm.getSnapshot().featureDraft).toBeNull();

    const savedFeatures = vm.getSnapshot().draft.features;
    expect(savedFeatures).toHaveLength(1);
    expect(savedFeatures[0]).toMatchObject({
      name: "Archivist's Recall",
      description: 'You know where to locate rare guild charters and historical records.',
    });
    expect(savedFeatures[0].attachments.modifiers).toHaveLength(1);
    expect(savedFeatures[0].attachments.modifiers[0].label).toBe('History Bonus +2');
    expect(savedFeatures[0].attachments.options).toHaveLength(0);
    expect(savedFeatures[0].attachments.spells).toHaveLength(1);

    // Edit saved feature in place
    const featureId = savedFeatures[0].id;
    vm.startEditFeature(featureId);
    expect(vm.getSnapshot().featureDraft?.name).toBe("Archivist's Recall");
    vm.updateFeatureDraft({
      name: 'Master Archivist Recall',
      description: 'Updated description for guild vault access.',
    });
    expect(vm.saveFeatureDraft()).toBe(true);
    expect(vm.getSnapshot().draft.features).toHaveLength(1);
    expect(vm.getSnapshot().draft.features[0]).toMatchObject({
      id: featureId,
      name: 'Master Archivist Recall',
      description: 'Updated description for guild vault access.',
    });

    // Remove feature
    vm.removeFeature(featureId);
    expect(vm.getSnapshot().draft.features).toEqual([]);
  });

  it('buildCreateRequest() constructs a valid CreateHomebrewRequest with type background and expected payload fields', () => {
    const vm = new BackgroundCreatorViewModel(createMockWriteModel());
    vm.updateIdentity({
      name: '  Guild Archivist  ',
      originFeat: 'Skilled',
      toolProficiency: "Calligrapher's Supplies",
      lore: '  Keeper of ancient guild ledgers and sealed charters.  ',
      equipmentPackageA: 'Ledger, ink bottle, quill, guild signet, 15 GP',
      equipmentPackageB: '50 GP',
    });
    vm.addAbilityBonus('Intelligence');
    vm.addAbilityBonus('Wisdom');
    vm.addSkill('History');
    vm.addSkill('Investigation');

    vm.startNewFeature();
    vm.updateFeatureDraft({
      name: "Archivist's Recall",
      description: 'Recall where historical documents are stored.',
    });
    vm.saveFeatureDraft();

    const req = vm.buildCreateRequest();
    expect(req.type).toBe('background');
    expect(req.name).toBe('Guild Archivist');
    expect(typeof req.shortDescription).toBe('string');
    expect(req.shortDescription.length).toBeGreaterThan(0);
    expect(req.description).toBe('Keeper of ancient guild ledgers and sealed charters.');
    expect(req.payload).toMatchObject({
      originFeat: 'Skilled',
      abilityBonuses: ['Intelligence', 'Wisdom'],
      skills: ['History', 'Investigation'],
      toolProficiency: "Calligrapher's Supplies",
      equipmentPackageA: 'Ledger, ink bottle, quill, guild signet, 15 GP',
      equipmentPackageB: '50 GP',
    });
    expect(Array.isArray(req.payload.features)).toBe(true);
    expect(req.payload.features as unknown[]).toHaveLength(1);
  });

  it('saveBackground() calls writeModel.create(), tracks isSaving, stores savedEntry, and handles errors cleanly without throwing', async () => {
    let resolveCreate!: (entry: HomebrewEntryDto) => void;
    const createMock = vi.fn().mockImplementation(
      () =>
        new Promise<HomebrewEntryDto>((resolve) => {
          resolveCreate = resolve;
        }),
    );
    const vm = new BackgroundCreatorViewModel(createMockWriteModel({ create: createMock }));
    vm.updateIdentity({
      name: 'Guild Archivist',
      originFeat: 'Skilled',
      lore: 'Keeper of guild ledgers.',
    });
    vm.addAbilityBonus('Intelligence');
    vm.addSkill('History');

    const savePromise = vm.saveBackground();
    expect(vm.getSnapshot().isSaving).toBe(true);
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(createMock).toHaveBeenCalledWith(vm.buildCreateRequest());

    const createdEntry: HomebrewEntryDto = {
      ...vm.buildCreateRequest(),
      id: 'hb-guild-archivist',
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

    // Error handling without throwing
    const failingCreate = vi.fn().mockRejectedValue(new Error('Database unavailable'));
    const failingVm = new BackgroundCreatorViewModel(
      createMockWriteModel({ create: failingCreate }),
    );
    failingVm.updateIdentity({
      name: 'Guild Archivist',
      originFeat: 'Skilled',
      lore: 'Keeper of guild ledgers.',
    });
    failingVm.addAbilityBonus('Intelligence');
    failingVm.addSkill('History');

    const failedResult = await failingVm.saveBackground();
    expect(failedResult).toBeNull();
    expect(failingVm.getSnapshot().isSaving).toBe(false);
    expect(failingVm.getSnapshot().savedEntry).toBeNull();
    expect(failingVm.getSnapshot().error).toBeTruthy();
  });

  it('reset() restores initial state and notifies listeners', async () => {
    const vm = new BackgroundCreatorViewModel(createMockWriteModel());
    vm.updateIdentity({
      name: 'Guild Archivist',
      originFeat: 'Skilled',
      toolProficiency: "Calligrapher's Supplies",
      lore: 'Keeper of guild ledgers.',
      equipmentPackageA: 'Ledger, ink, quill',
      equipmentPackageB: '75 GP',
    });
    vm.addAbilityBonus('Intelligence');
    vm.addSkill('History');
    vm.startNewFeature();
    vm.updateFeatureDraft({
      name: "Archivist's Recall",
      description: 'Locate rare guild records.',
    });
    vm.saveFeatureDraft();
    await vm.saveBackground();

    const listener = vi.fn();
    vm.subscribe(listener);

    vm.reset();

    expect(listener).toHaveBeenCalledTimes(1);
    const snapshot = vm.getSnapshot();
    expect(snapshot.draft).toEqual({
      name: '',
      originFeat: '',
      abilityBonuses: [],
      skills: [],
      toolProficiency: '',
      lore: '',
      equipmentPackageA: '',
      equipmentPackageB: '50 GP',
      features: [],
    });
    expect(snapshot.canContinueToOverview).toBe(false);
    expect(snapshot.featureDraft).toBeNull();
    expect(snapshot.activeAttachmentModal).toBeNull();
    expect(snapshot.editingAttachment).toBeNull();
    expect(snapshot.isSaving).toBe(false);
    expect(snapshot.error).toBeNull();
    expect(snapshot.savedEntry).toBeNull();
  });
});
