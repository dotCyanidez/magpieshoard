import { describe, expect, it, vi } from 'vitest';
import type { CreateHomebrewRequest, HomebrewEntryDto } from '@magpies-hoard/domain';
import type { IWriteHomebrewModel } from '../../src/models/homebrewModel.js';
import { ClassCreatorViewModel } from '../../src/viewmodels/classCreatorViewModel.js';

const ATTACHMENT_CATEGORIES = [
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
        id: 'hb-class-1',
        ownerUserId: 'user-1',
        source: 'homebrew',
        createdAt: '2026-12-14T00:00:00.000Z',
        updatedAt: '2026-12-14T00:00:00.000Z',
      }),
    ),
    ...overrides,
  };
}

describe('ClassCreatorViewModel — HB-03 / HB-03f / HB-03b / HB-m2', () => {
  it('initializes with empty class draft and default transient state in getSnapshot()', () => {
    const vm = new ClassCreatorViewModel(createMockWriteModel());
    const snapshot = vm.getSnapshot();

    expect(snapshot.draft).toMatchObject({
      name: '',
      lore: '',
      features: [],
    });
    expect(snapshot.canContinueToOverview).toBe(false);
    expect(vm.canContinueToOverview).toBe(false);
    expect(snapshot.featureDraft).toBeNull();
    expect(snapshot.activeAttachmentModal).toBeNull();
    expect(snapshot.editingAttachment).toBeNull();
    expect(snapshot.isLevelScalingModalOpen).toBe(false);
    expect(snapshot.isSaving).toBe(false);
    expect(snapshot.error).toBeNull();
    expect(snapshot.savedEntry).toBeNull();
  });

  it('updateIdentity() updates class chassis fields, notifies listeners, and sets canContinueToOverview once name and lore are non-empty', () => {
    const vm = new ClassCreatorViewModel(createMockWriteModel());
    const listener = vi.fn();
    const unsubscribe = vm.subscribe(listener);

    vm.updateIdentity({ name: '   ', lore: '   ' });
    expect(vm.canContinueToOverview).toBe(false);
    expect(vm.getSnapshot().canContinueToOverview).toBe(false);

    vm.updateIdentity({ name: 'Runesmith' });
    expect(vm.canContinueToOverview).toBe(false);

    vm.updateIdentity({
      hitDie: 'd8',
      subclassLevel: 3,
      spellcasting: 'Full Caster',
      keyStats: 'Intelligence / Constitution',
      savingThrows: 'Constitution, Intelligence',
      proficiencies: 'Light armor, medium armor, simple weapons, smith tools',
      armour: ['Light Armour', 'Medium Armour'],
      weapons: ['Simple Weapons'],
      startingEquipment: 'Scale mail, warhammer, smith tools, explorer pack',
      lore: 'Arcane artisans who bind primordial runes into forged steel.',
    });

    expect(listener).toHaveBeenCalledTimes(3);
    expect(vm.canContinueToOverview).toBe(true);
    expect(vm.getSnapshot().canContinueToOverview).toBe(true);
    expect(vm.getSnapshot().draft).toMatchObject({
      name: 'Runesmith',
      hitDie: 'd8',
      subclassLevel: 3,
      spellcasting: 'Full Caster',
      keyStats: 'Intelligence / Constitution',
      savingThrows: 'Constitution, Intelligence',
      proficiencies: 'Light armor, medium armor, simple weapons, smith tools',
      startingEquipment: 'Scale mail, warhammer, smith tools, explorer pack',
      lore: 'Arcane artisans who bind primordial runes into forged steel.',
    });

    unsubscribe();
    vm.updateIdentity({ hitDie: 'd10' });
    expect(listener).toHaveBeenCalledTimes(3);
    expect(vm.getSnapshot().draft.hitDie).toBe('d10');
  });

  it('feature workflow rejects blank names, sorts saved features ascending by level, supports editing and removing', () => {
    const vm = new ClassCreatorViewModel(createMockWriteModel());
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
    vm.updateFeatureDraft({ name: '   ', level: 2, description: 'Ignored feature' });
    expect(vm.saveFeatureDraft()).toBe(false);
    expect(vm.getSnapshot().draft.features).toHaveLength(0);

    // Save Lv 5 feature first
    vm.updateFeatureDraft({
      name: 'Extra Attack',
      level: 5,
      description: 'You can attack twice whenever you take the Attack action.',
    });
    expect(vm.saveFeatureDraft()).toBe(true);
    expect(vm.getSnapshot().featureDraft).toBeNull();

    // Save Lv 1 feature second — should sort ascending (Lv 1 before Lv 5)
    vm.startNewFeature();
    vm.updateFeatureDraft({
      name: 'Runic Infusion',
      level: 1,
      description: 'Inscribe a glowing rune onto a weapon or suit of armor.',
    });
    expect(vm.saveFeatureDraft()).toBe(true);

    const sortedFeatures = vm.getSnapshot().draft.features;
    expect(sortedFeatures).toHaveLength(2);
    expect(sortedFeatures[0]).toMatchObject({ name: 'Runic Infusion', level: 1 });
    expect(sortedFeatures[1]).toMatchObject({ name: 'Extra Attack', level: 5 });

    // Edit existing feature in place and re-sort when level changes
    const lv1Id = sortedFeatures[0].id;
    vm.startEditFeature(lv1Id);
    expect(vm.getSnapshot().featureDraft?.name).toBe('Runic Infusion');

    vm.updateFeatureDraft({
      name: 'Masterwork Infusion',
      level: 6,
      description: 'Inscribe two runes onto forged gear.',
    });
    expect(vm.saveFeatureDraft()).toBe(true);

    const editedFeatures = vm.getSnapshot().draft.features;
    expect(editedFeatures).toHaveLength(2);
    expect(editedFeatures[0]).toMatchObject({ name: 'Extra Attack', level: 5 });
    expect(editedFeatures[1]).toMatchObject({
      id: lv1Id,
      name: 'Masterwork Infusion',
      level: 6,
      description: 'Inscribe two runes onto forged gear.',
    });

    // Remove feature
    vm.removeFeature(lv1Id);
    expect(vm.getSnapshot().draft.features).toHaveLength(1);
    expect(vm.getSnapshot().draft.features[0].name).toBe('Extra Attack');
  });

  it('feature attachment workflow manages all 6 categories, editing via openEditAttachmentModal/updateAttachmentInDraft, and removal', () => {
    const vm = new ClassCreatorViewModel(createMockWriteModel());
    vm.startNewFeature();
    vm.updateFeatureDraft({
      name: 'Arcane Conduit',
      level: 2,
      description: 'Channel spell energy through your weapon.',
    });

    for (const category of ATTACHMENT_CATEGORIES) {
      vm.openAttachmentModal(category);
      expect(vm.getSnapshot().activeAttachmentModal).toBe(category);
      expect(vm.getSnapshot().editingAttachment).toBeNull();

      vm.addAttachmentToDraft(
        category,
        `${category} label`,
        `${category} detail`,
        category === 'spells' ? 3 : undefined,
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

    vm.updateAttachmentInDraft('prerequisites', prereqId, 'Intelligence 13+', 'Requires INT 13');
    expect(vm.getSnapshot().activeAttachmentModal).toBeNull();
    expect(vm.getSnapshot().editingAttachment).toBeNull();
    expect(vm.getSnapshot().featureDraft!.attachments.prerequisites[0]).toMatchObject({
      id: prereqId,
      label: 'Intelligence 13+',
      detail: 'Requires INT 13',
    });

    // Remove one attachment without affecting others
    const modifierId = vm.getSnapshot().featureDraft!.attachments.modifiers[0].id;
    vm.removeAttachmentFromDraft('modifiers', modifierId);
    expect(vm.getSnapshot().featureDraft!.attachments.modifiers).toEqual([]);
    expect(vm.getSnapshot().featureDraft!.attachments.spells).toHaveLength(1);

    // Save feature and verify attachments are preserved
    expect(vm.saveFeatureDraft()).toBe(true);
    const saved = vm.getSnapshot().draft.features[0];
    expect(saved.attachments.prerequisites).toHaveLength(1);
    expect(saved.attachments.prerequisites[0].label).toBe('Intelligence 13+');
    expect(saved.attachments.options).toHaveLength(1);
    expect(saved.attachments.modifiers).toHaveLength(0);
    expect(saved.attachments.spells).toHaveLength(1);
    expect(saved.attachments.actions).toHaveLength(1);
    expect(saved.attachments.creatures).toHaveLength(1);
  });

  it('level scaling workflow opens/closes modal, sorts rows by level, and notifies listeners', () => {
    const vm = new ClassCreatorViewModel(createMockWriteModel());
    const listener = vi.fn();
    vm.subscribe(listener);

    vm.openLevelScalingModal();
    expect(vm.getSnapshot().isLevelScalingModalOpen).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    vm.closeLevelScalingModal();
    expect(vm.getSnapshot().isLevelScalingModalOpen).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);

    vm.openLevelScalingModal();
    vm.saveLevelScaling({
      columnName: 'Rune Die',
      rows: [
        { level: 11, value: '1d10' },
        { level: 1, value: '1d6' },
        { level: 5, value: '1d8' },
      ],
    });

    expect(vm.getSnapshot().isLevelScalingModalOpen).toBe(false);
    expect(vm.getSnapshot().draft.levelScaling).toEqual({
      columnName: 'Rune Die',
      rows: [
        { level: 1, value: '1d6' },
        { level: 5, value: '1d8' },
        { level: 11, value: '1d10' },
      ],
    });
    expect(listener).toHaveBeenCalledTimes(4);
  });

  it('getProgressionTable() returns 20 rows with 2024 proficiency bonus, milestones, class features, spell slots, and carried-forward scaling', () => {
    const vm = new ClassCreatorViewModel(createMockWriteModel());
    vm.updateIdentity({
      name: 'Runesmith',
      hitDie: 'd8',
      subclassLevel: 3,
      spellcasting: 'Full Caster',
      lore: 'Forgemasters of the arcane.',
    });

    vm.startNewFeature();
    vm.updateFeatureDraft({ name: 'Runic Infusion', level: 1, description: 'Inscribe runes.' });
    vm.saveFeatureDraft();

    vm.startNewFeature();
    vm.updateFeatureDraft({ name: 'Arcane Forge', level: 5, description: 'Empower gear.' });
    vm.saveFeatureDraft();

    vm.saveLevelScaling({
      columnName: 'Scaling Die',
      rows: [
        { level: 5, value: '1d8' },
        { level: 1, value: '1d6' },
      ],
    });

    const table = vm.getProgressionTable();
    expect(table).toHaveLength(20);
    expect(table[0].level).toBe(1);
    expect(table[19].level).toBe(20);

    // 2024 Proficiency Bonus schedule
    for (let lv = 1; lv <= 4; lv += 1) {
      expect(table[lv - 1].proficiencyBonus).toBe('+2');
    }
    for (let lv = 5; lv <= 8; lv += 1) {
      expect(table[lv - 1].proficiencyBonus).toBe('+3');
    }
    for (let lv = 9; lv <= 12; lv += 1) {
      expect(table[lv - 1].proficiencyBonus).toBe('+4');
    }
    for (let lv = 13; lv <= 16; lv += 1) {
      expect(table[lv - 1].proficiencyBonus).toBe('+5');
    }
    for (let lv = 17; lv <= 20; lv += 1) {
      expect(table[lv - 1].proficiencyBonus).toBe('+6');
    }

    // Class features and standard 2024 milestones
    expect(table[0].features).toContain('Runic Infusion');
    expect(table[4].features).toContain('Arcane Forge');
    expect(table[2].features.some((f) => /subclass/i.test(f))).toBe(true);
    for (const asiLevel of [4, 8, 12, 16]) {
      expect(
        table[asiLevel - 1].features.some((f) => /ability score improvement|\basi\b/i.test(f)),
      ).toBe(true);
    }
    expect(table[18].features.some((f) => /epic boon/i.test(f))).toBe(true);

    // Full Caster spell slots
    expect(table[0].spellSlots).toBe('2 / — / — / — / —');
    expect(table[4].spellSlots).toBe('4 / 3 / 2 / — / —');

    // Scaling value carried forward across levels
    for (let lv = 1; lv <= 4; lv += 1) {
      expect(table[lv - 1].scalingValue).toBe('1d6');
    }
    for (let lv = 5; lv <= 20; lv += 1) {
      expect(table[lv - 1].scalingValue).toBe('1d8');
    }

    // Spellcasting = None shows '—'
    vm.updateIdentity({ spellcasting: 'None' });
    const nonCasterTable = vm.getProgressionTable();
    expect(nonCasterTable[0].spellSlots).toBe('—');
    expect(nonCasterTable[4].spellSlots).toBe('—');
  });

  it('buildCreateRequest() constructs a valid CreateHomebrewRequest with type class and chassis payload', () => {
    const vm = new ClassCreatorViewModel(createMockWriteModel());
    vm.updateIdentity({
      name: '  Runesmith  ',
      hitDie: 'd10',
      subclassLevel: 3,
      spellcasting: 'Half Caster',
      lore: '  Wardens of the living anvil.  ',
    });
    vm.startNewFeature();
    vm.updateFeatureDraft({ name: 'Runic Ward', level: 1, description: 'Arcane protection.' });
    vm.saveFeatureDraft();
    vm.saveLevelScaling({
      columnName: 'Rune Die',
      rows: [{ level: 1, value: '1d6' }],
    });

    const req = vm.buildCreateRequest();
    expect(req.type).toBe('class');
    expect(req.name).toBe('Runesmith');
    expect(req.description).toBe('Wardens of the living anvil.');
    expect(req.payload).toMatchObject({
      hitDie: 'd10',
      subclassLevel: 3,
      spellcasting: 'Half Caster',
      levelScaling: {
        columnName: 'Rune Die',
        rows: [{ level: 1, value: '1d6' }],
      },
    });
    expect(Array.isArray(req.payload.features)).toBe(true);
    expect(req.payload.features as unknown[]).toHaveLength(1);
  });

  it('saveClass() calls writeModel.create(), tracks isSaving, stores savedEntry, and handles errors cleanly', async () => {
    let resolveCreate!: (entry: HomebrewEntryDto) => void;
    const createMock = vi.fn().mockImplementation(
      () =>
        new Promise<HomebrewEntryDto>((resolve) => {
          resolveCreate = resolve;
        }),
    );
    const vm = new ClassCreatorViewModel(createMockWriteModel({ create: createMock }));
    vm.updateIdentity({
      name: 'Runesmith',
      lore: 'Keepers of the glowing anvil.',
    });

    const savePromise = vm.saveClass();
    expect(vm.getSnapshot().isSaving).toBe(true);
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(createMock).toHaveBeenCalledWith(vm.buildCreateRequest());

    const createdEntry: HomebrewEntryDto = {
      ...vm.buildCreateRequest(),
      id: 'hb-runesmith',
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
    const failingVm = new ClassCreatorViewModel(createMockWriteModel({ create: failingCreate }));
    failingVm.updateIdentity({ name: 'Runesmith', lore: 'Arcane smiths.' });

    const failedResult = await failingVm.saveClass();
    expect(failedResult).toBeNull();
    expect(failingVm.getSnapshot().isSaving).toBe(false);
    expect(failingVm.getSnapshot().savedEntry).toBeNull();
    expect(failingVm.getSnapshot().error).toBeTruthy();
  });

  it('reset() restores initial state and notifies listeners', async () => {
    const vm = new ClassCreatorViewModel(createMockWriteModel());
    vm.updateIdentity({
      name: 'Runesmith',
      hitDie: 'd12',
      subclassLevel: 2,
      spellcasting: 'Full Caster',
      lore: 'Masters of rune and hammer.',
    });
    vm.startNewFeature();
    vm.updateFeatureDraft({ name: 'Anvil Strike', level: 1, description: 'Thunderous blow.' });
    vm.saveFeatureDraft();
    vm.openLevelScalingModal();
    await vm.saveClass();

    const listener = vi.fn();
    vm.subscribe(listener);

    vm.reset();

    expect(listener).toHaveBeenCalledTimes(1);
    const snapshot = vm.getSnapshot();
    expect(snapshot.draft).toMatchObject({
      name: '',
      lore: '',
      features: [],
    });
    expect(snapshot.canContinueToOverview).toBe(false);
    expect(snapshot.featureDraft).toBeNull();
    expect(snapshot.activeAttachmentModal).toBeNull();
    expect(snapshot.editingAttachment).toBeNull();
    expect(snapshot.isLevelScalingModalOpen).toBe(false);
    expect(snapshot.isSaving).toBe(false);
    expect(snapshot.error).toBeNull();
    expect(snapshot.savedEntry).toBeNull();
  });
});
