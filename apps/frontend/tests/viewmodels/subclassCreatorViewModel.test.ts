import { describe, expect, it, vi } from 'vitest';
import type { CreateHomebrewRequest, HomebrewEntryDto } from '@magpies-hoard/domain';
import type { IWriteHomebrewModel } from '../../src/models/homebrewModel.js';
import { SubclassCreatorViewModel } from '../../src/viewmodels/subclassCreatorViewModel.js';

const ATTACHMENT_CATEGORIES = [
  'prerequisites',
  'options',
  'modifiers',
  'spells',
  'actions',
  'creatures',
] as const;

function createMockWriteModel(overrides: Partial<IWriteHomebrewModel> = {}): IWriteHomebrewModel {
  return {
    create: vi
      .fn()
      .mockImplementation(async (input: CreateHomebrewRequest): Promise<HomebrewEntryDto> => ({
        ...input,
        id: 'hb-subclass-1',
        ownerUserId: 'user-1',
        source: 'homebrew',
        createdAt: '2026-12-14T00:00:00.000Z',
        updatedAt: '2026-12-14T00:00:00.000Z',
      })),
    ...overrides,
  };
}

describe('SubclassCreatorViewModel — HB-04 / HB-04f / HB-04b', () => {
  it('initializes with empty subclass draft and default transient state in getSnapshot()', () => {
    const vm = new SubclassCreatorViewModel(createMockWriteModel());
    const snapshot = vm.getSnapshot();

    expect(snapshot.draft).toEqual({
      baseClass: '',
      copyFromSubclass: '',
      name: '',
      grantsAdditionalSpellcasting: false,
      spellcastingAbility: '',
      shortDescription: '',
      lore: '',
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

  it('updateIdentity() updates subclass fields, notifies listeners, and sets canContinueToOverview only when baseClass, name, and lore are non-empty', () => {
    const vm = new SubclassCreatorViewModel(createMockWriteModel());
    const listener = vi.fn();
    const unsubscribe = vm.subscribe(listener);

    vm.updateIdentity({ baseClass: '   ', name: '   ', lore: '   ' });
    expect(vm.canContinueToOverview).toBe(false);
    expect(vm.getSnapshot().canContinueToOverview).toBe(false);

    vm.updateIdentity({ baseClass: 'Paladin', name: 'Oath of the Gilded Wing' });
    expect(vm.canContinueToOverview).toBe(false);

    vm.updateIdentity({ baseClass: '', lore: 'Sworn guardians of sacred hoards.' });
    expect(vm.canContinueToOverview).toBe(false);

    vm.updateIdentity({
      baseClass: 'Paladin',
      name: 'Oath of the Gilded Wing',
      grantsAdditionalSpellcasting: true,
      spellcastingAbility: 'Charisma',
      shortDescription: 'Radiant protectors of ancient vaults and relics.',
      lore: 'Sworn guardians of sacred hoards who channel golden aegis magic.',
    });

    expect(listener).toHaveBeenCalledTimes(4);
    expect(vm.canContinueToOverview).toBe(true);
    expect(vm.getSnapshot().canContinueToOverview).toBe(true);
    expect(vm.getSnapshot().draft).toMatchObject({
      baseClass: 'Paladin',
      name: 'Oath of the Gilded Wing',
      grantsAdditionalSpellcasting: true,
      spellcastingAbility: 'Charisma',
      shortDescription: 'Radiant protectors of ancient vaults and relics.',
      lore: 'Sworn guardians of sacred hoards who channel golden aegis magic.',
    });

    unsubscribe();
    vm.updateIdentity({ spellcastingAbility: 'Wisdom' });
    expect(listener).toHaveBeenCalledTimes(4);
    expect(vm.getSnapshot().draft.spellcastingAbility).toBe('Wisdom');
  });

  it('levelGaps getter returns authentic 2024 subclass level gaps for the chosen baseClass', () => {
    const vm = new SubclassCreatorViewModel(createMockWriteModel());

    expect(vm.levelGaps).toEqual([]);

    const expectedGaps: Array<[string, number[]]> = [
      ['Paladin', [3, 7, 15, 20]],
      ['Fighter', [3, 7, 10, 15, 18]],
      ['Wizard', [3, 6, 10, 14]],
      ['Rogue', [3, 9, 13, 17]],
      ['Cleric', [3, 6, 17]],
    ];

    for (const [baseClass, gaps] of expectedGaps) {
      vm.updateIdentity({ baseClass });
      expect(vm.levelGaps).toEqual(gaps);
    }
  });

  it('copyFromSubclassTemplate() populates editable subclass features aligned to base class level gaps and clearing removes preset features while keeping custom features', () => {
    const vm = new SubclassCreatorViewModel(createMockWriteModel());
    vm.updateIdentity({ baseClass: 'Paladin' });

    vm.copyFromSubclassTemplate('Oath of Devotion');
    const copiedFeatures = vm.getSnapshot().draft.features;
    expect(vm.getSnapshot().draft.copyFromSubclass).toBe('Oath of Devotion');
    expect(copiedFeatures.length).toBeGreaterThan(0);

    for (const feature of copiedFeatures) {
      expect(vm.levelGaps).toContain(feature.level);
    }

    // Copied features are editable
    const firstCopiedId = copiedFeatures[0].id;
    vm.startEditFeature(firstCopiedId);
    expect(vm.getSnapshot().featureDraft).not.toBeNull();
    vm.updateFeatureDraft({ name: 'Sacred Hoard Smite' });
    expect(vm.saveFeatureDraft()).toBe(true);
    expect(
      vm
        .getSnapshot()
        .draft.features.some((f) => f.id === firstCopiedId && f.name === 'Sacred Hoard Smite'),
    ).toBe(true);

    // Add a custom feature alongside the preset-copied features
    vm.startNewFeature();
    vm.updateFeatureDraft({
      name: 'Aura of the Vault',
      level: 7,
      description: 'Allies within 10 feet gain resistance to psychic damage.',
    });
    expect(vm.saveFeatureDraft()).toBe(true);
    expect(vm.getSnapshot().draft.features.length).toBe(copiedFeatures.length + 1);

    // Clearing template removes preset-copied features while keeping custom features
    vm.copyFromSubclassTemplate('');
    expect(vm.getSnapshot().draft.copyFromSubclass).toBe('');
    const remainingFeatures = vm.getSnapshot().draft.features;
    expect(remainingFeatures).toHaveLength(1);
    expect(remainingFeatures[0]).toMatchObject({
      name: 'Aura of the Vault',
      level: 7,
    });
  });

  it('feature workflow rejects blank names, sorts saved features ascending by level, supports editing and removing', () => {
    const vm = new SubclassCreatorViewModel(createMockWriteModel());
    vm.updateIdentity({ baseClass: 'Paladin' });
    const listener = vi.fn();
    vm.subscribe(listener);

    vm.startNewFeature();
    const initialFeature = vm.getSnapshot().featureDraft;
    expect(initialFeature).not.toBeNull();
    expect(initialFeature!.name).toBe('');
    expect(initialFeature!.description).toBe('');
    for (const category of ATTACHMENT_CATEGORIES) {
      expect(initialFeature!.attachments[category]).toEqual([]);
    }

    // Reject blank name
    vm.updateFeatureDraft({ name: '   ', level: 7, description: 'Ignored feature' });
    expect(vm.saveFeatureDraft()).toBe(false);
    expect(vm.getSnapshot().draft.features).toHaveLength(0);

    // Save Lv 15 feature first
    vm.updateFeatureDraft({
      name: 'Gilded Retribution',
      level: 15,
      description: 'Reflect radiant force against attackers.',
    });
    expect(vm.saveFeatureDraft()).toBe(true);
    expect(vm.getSnapshot().featureDraft).toBeNull();

    // Save Lv 3 feature second — should sort ascending (Lv 3 before Lv 15)
    vm.startNewFeature();
    vm.updateFeatureDraft({
      name: 'Channel Divinity: Hoard Aegis',
      level: 3,
      description: 'Summon a shimmering shield of golden feathers.',
    });
    expect(vm.saveFeatureDraft()).toBe(true);

    const sortedFeatures = vm.getSnapshot().draft.features;
    expect(sortedFeatures).toHaveLength(2);
    expect(sortedFeatures[0]).toMatchObject({ name: 'Channel Divinity: Hoard Aegis', level: 3 });
    expect(sortedFeatures[1]).toMatchObject({ name: 'Gilded Retribution', level: 15 });

    // Edit existing feature in place and re-sort when level changes
    const lv3Id = sortedFeatures[0].id;
    vm.startEditFeature(lv3Id);
    expect(vm.getSnapshot().featureDraft?.name).toBe('Channel Divinity: Hoard Aegis');

    vm.updateFeatureDraft({
      name: 'Avatar of the Gilded Wing',
      level: 20,
      description: 'Unfurl radiant wings for 1 minute.',
    });
    expect(vm.saveFeatureDraft()).toBe(true);

    const editedFeatures = vm.getSnapshot().draft.features;
    expect(editedFeatures).toHaveLength(2);
    expect(editedFeatures[0]).toMatchObject({ name: 'Gilded Retribution', level: 15 });
    expect(editedFeatures[1]).toMatchObject({
      id: lv3Id,
      name: 'Avatar of the Gilded Wing',
      level: 20,
      description: 'Unfurl radiant wings for 1 minute.',
    });

    // Remove feature
    vm.removeFeature(lv3Id);
    expect(vm.getSnapshot().draft.features).toHaveLength(1);
    expect(vm.getSnapshot().draft.features[0].name).toBe('Gilded Retribution');
  });

  it('feature attachment workflow manages all 6 categories, editing via openEditAttachmentModal/updateAttachmentInDraft, and removal', () => {
    const vm = new SubclassCreatorViewModel(createMockWriteModel());
    vm.updateIdentity({ baseClass: 'Paladin' });
    vm.startNewFeature();
    vm.updateFeatureDraft({
      name: 'Aura of the Vault',
      level: 7,
      description: 'Protect nearby allies with golden warding light.',
    });

    for (const category of ATTACHMENT_CATEGORIES) {
      vm.openAttachmentModal(category);
      expect(vm.getSnapshot().activeAttachmentModal).toBe(category);
      expect(vm.getSnapshot().editingAttachment).toBeNull();

      vm.addAttachmentToDraft(
        category,
        `${category} label`,
        `${category} detail`,
        category === 'spells' ? 7 : undefined,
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
    const prereqId = vm.getSnapshot().featureDraft!.attachments.prerequisites[0].id;
    vm.openEditAttachmentModal('prerequisites', prereqId);
    expect(vm.getSnapshot().activeAttachmentModal).toBe('prerequisites');
    expect(vm.getSnapshot().editingAttachment?.id).toBe(prereqId);

    vm.updateAttachmentInDraft(
      'prerequisites',
      prereqId,
      'Paladin Level 7+',
      'Requires Paladin level 7',
    );
    expect(vm.getSnapshot().activeAttachmentModal).toBeNull();
    expect(vm.getSnapshot().editingAttachment).toBeNull();
    expect(vm.getSnapshot().featureDraft!.attachments.prerequisites[0]).toMatchObject({
      id: prereqId,
      label: 'Paladin Level 7+',
      detail: 'Requires Paladin level 7',
    });

    // Remove one attachment without affecting others
    const modifierId = vm.getSnapshot().featureDraft!.attachments.modifiers[0].id;
    vm.removeAttachmentFromDraft('modifiers', modifierId);
    expect(vm.getSnapshot().featureDraft!.attachments.modifiers).toEqual([]);
    expect(vm.getSnapshot().featureDraft!.attachments.spells).toHaveLength(1);

    // Save feature and verify all 6 attachment categories are preserved
    expect(vm.saveFeatureDraft()).toBe(true);
    const saved = vm.getSnapshot().draft.features[0];
    expect(saved.attachments.prerequisites).toHaveLength(1);
    expect(saved.attachments.prerequisites[0].label).toBe('Paladin Level 7+');
    expect(saved.attachments.options).toHaveLength(1);
    expect(saved.attachments.modifiers).toHaveLength(0);
    expect(saved.attachments.spells).toHaveLength(1);
    expect(saved.attachments.actions).toHaveLength(1);
    expect(saved.attachments.creatures).toHaveLength(1);
  });

  it('buildCreateRequest() constructs a valid CreateHomebrewRequest with type subclass and expected payload fields', () => {
    const vm = new SubclassCreatorViewModel(createMockWriteModel());
    vm.updateIdentity({
      baseClass: 'Paladin',
      name: '  Oath of the Gilded Wing  ',
      grantsAdditionalSpellcasting: true,
      spellcastingAbility: 'Charisma',
      shortDescription: '  Radiant vault guardians.  ',
      lore: '  Sworn to defend ancient treasures and sacred oaths.  ',
    });
    vm.startNewFeature();
    vm.updateFeatureDraft({
      name: 'Aura of the Vault',
      level: 7,
      description: 'Allies within 10 feet gain golden warding.',
    });
    vm.saveFeatureDraft();

    const req = vm.buildCreateRequest();
    expect(req.type).toBe('subclass');
    expect(req.name).toBe('Oath of the Gilded Wing');
    expect(req.shortDescription).toBe('Radiant vault guardians.');
    expect(req.description).toBe('Sworn to defend ancient treasures and sacred oaths.');
    expect(req.payload).toMatchObject({
      parentClass: 'Paladin',
      featureLevels: [3, 7, 15, 20],
      grantsAdditionalSpellcasting: true,
      spellcastingAbility: 'Charisma',
    });
    expect(Array.isArray(req.payload.features)).toBe(true);
    expect(req.payload.features as unknown[]).toHaveLength(1);
  });

  it('saveSubclass() calls writeModel.create(), tracks isSaving, stores savedEntry, and handles errors cleanly without throwing', async () => {
    let resolveCreate!: (entry: HomebrewEntryDto) => void;
    const createMock = vi.fn().mockImplementation(
      () =>
        new Promise<HomebrewEntryDto>((resolve) => {
          resolveCreate = resolve;
        }),
    );
    const vm = new SubclassCreatorViewModel(createMockWriteModel({ create: createMock }));
    vm.updateIdentity({
      baseClass: 'Paladin',
      name: 'Oath of the Gilded Wing',
      lore: 'Guardians of the sacred vault.',
    });

    const savePromise = vm.saveSubclass();
    expect(vm.getSnapshot().isSaving).toBe(true);
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(createMock).toHaveBeenCalledWith(vm.buildCreateRequest());

    const createdEntry: HomebrewEntryDto = {
      ...vm.buildCreateRequest(),
      id: 'hb-oath-gilded-wing',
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
    const failingVm = new SubclassCreatorViewModel(createMockWriteModel({ create: failingCreate }));
    failingVm.updateIdentity({
      baseClass: 'Paladin',
      name: 'Oath of the Gilded Wing',
      lore: 'Guardians of the sacred vault.',
    });

    const failedResult = await failingVm.saveSubclass();
    expect(failedResult).toBeNull();
    expect(failingVm.getSnapshot().isSaving).toBe(false);
    expect(failingVm.getSnapshot().savedEntry).toBeNull();
    expect(failingVm.getSnapshot().error).toBeTruthy();
  });

  it('reset() restores initial state and notifies listeners', async () => {
    const vm = new SubclassCreatorViewModel(createMockWriteModel());
    vm.updateIdentity({
      baseClass: 'Paladin',
      name: 'Oath of the Gilded Wing',
      grantsAdditionalSpellcasting: true,
      spellcastingAbility: 'Charisma',
      shortDescription: 'Radiant vault guardians.',
      lore: 'Keepers of gilded oaths.',
    });
    vm.startNewFeature();
    vm.updateFeatureDraft({
      name: 'Aura of the Vault',
      level: 7,
      description: 'Golden warding aura.',
    });
    vm.saveFeatureDraft();
    await vm.saveSubclass();

    const listener = vi.fn();
    vm.subscribe(listener);

    vm.reset();

    expect(listener).toHaveBeenCalledTimes(1);
    const snapshot = vm.getSnapshot();
    expect(snapshot.draft).toEqual({
      baseClass: '',
      copyFromSubclass: '',
      name: '',
      grantsAdditionalSpellcasting: false,
      spellcastingAbility: '',
      shortDescription: '',
      lore: '',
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
