import { describe, expect, it, vi } from 'vitest';
import type { CreateHomebrewRequest, HomebrewEntryDto } from '@magpies-hoard/domain';
import type { IWriteHomebrewModel } from '../../src/models/homebrewModel.js';
import { SpeciesCreatorViewModel } from '../../src/viewmodels/speciesCreatorViewModel.js';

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
        id: 'hb-species-1',
        ownerUserId: 'user-1',
        source: 'homebrew',
        createdAt: '2026-12-14T00:00:00.000Z',
        updatedAt: '2026-12-14T00:00:00.000Z',
      })),
    ...overrides,
  };
}

describe('SpeciesCreatorViewModel — HB-02 / HB-02t / HB-02b', () => {
  it('initializes with default species draft and transient state in getSnapshot()', () => {
    const vm = new SpeciesCreatorViewModel(createMockWriteModel());
    const snapshot = vm.getSnapshot();

    expect(snapshot.draft).toEqual({
      name: '',
      shortDescription: '',
      size: 'Medium or Small',
      speedFt: 30,
      creatureType: 'Humanoid',
      hasSubspecies: false,
      lore: '',
      traits: [],
    });
    expect(snapshot.traitDraft).toBeNull();
    expect(snapshot.activeAttachmentModal).toBeNull();
    expect(snapshot.isSaving).toBe(false);
    expect(snapshot.error).toBeNull();
    expect(snapshot.savedEntry).toBeNull();
    expect(snapshot.canContinueToOverview).toBe(false);
    expect(vm.canContinueToOverview).toBe(false);
  });

  it('computes canContinueToOverview based on trimmed draft.name', () => {
    const vm = new SpeciesCreatorViewModel(createMockWriteModel());

    vm.updateIdentity({ name: '   ' });
    expect(vm.canContinueToOverview).toBe(false);
    expect(vm.getSnapshot().canContinueToOverview).toBe(false);

    vm.updateIdentity({ name: 'Starforged Kin' });
    expect(vm.canContinueToOverview).toBe(true);
    expect(vm.getSnapshot().canContinueToOverview).toBe(true);
  });

  it('updateIdentity() merges identity fields, notifies subscribers, and respects unsubscribe', () => {
    const vm = new SpeciesCreatorViewModel(createMockWriteModel());
    const listener = vi.fn();
    const unsubscribe = vm.subscribe(listener);

    vm.updateIdentity({
      name: 'Cinderfolk',
      shortDescription: 'Ashen nomads of volcanic ridges',
      size: 'Medium',
      speedFt: 35,
      creatureType: 'Elemental',
      hasSubspecies: true,
      lore: 'Born where obsidian meets magma.',
    });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(vm.getSnapshot().draft).toEqual({
      name: 'Cinderfolk',
      shortDescription: 'Ashen nomads of volcanic ridges',
      size: 'Medium',
      speedFt: 35,
      creatureType: 'Elemental',
      hasSubspecies: true,
      lore: 'Born where obsidian meets magma.',
      traits: [],
    });

    unsubscribe();
    vm.updateIdentity({ speedFt: 40 });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(vm.getSnapshot().draft.speedFt).toBe(40);
  });

  it('startNewTrait() initializes an empty traitDraft with all 6 attachment categories and updateTraitDraft() updates it', () => {
    const vm = new SpeciesCreatorViewModel(createMockWriteModel());
    const listener = vi.fn();
    vm.subscribe(listener);

    vm.startNewTrait();

    const initialDraft = vm.getSnapshot().traitDraft;
    expect(initialDraft).not.toBeNull();
    expect(initialDraft!.name).toBe('');
    expect(initialDraft!.description).toBe('');
    for (const category of ATTACHMENT_CATEGORIES) {
      expect(initialDraft!.attachments[category]).toEqual([]);
    }
    expect(listener).toHaveBeenCalledTimes(1);

    vm.updateTraitDraft({
      name: 'Ember Resilience',
      description: 'You have resistance to fire damage.',
    });

    const updatedDraft = vm.getSnapshot().traitDraft;
    expect(updatedDraft!.name).toBe('Ember Resilience');
    expect(updatedDraft!.description).toBe('You have resistance to fire damage.');
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('manages attachment modals, adding attachments across all 6 categories, and removing attachments', () => {
    const vm = new SpeciesCreatorViewModel(createMockWriteModel());
    vm.startNewTrait();

    for (const category of ATTACHMENT_CATEGORIES) {
      vm.openAttachmentModal(category);
      expect(vm.getSnapshot().activeAttachmentModal).toBe(category);

      vm.addAttachmentToDraft(
        category,
        `${category} label`,
        `${category} detail`,
        category === 'spells' ? 3 : undefined,
      );

      // Adding an attachment closes the modal automatically
      expect(vm.getSnapshot().activeAttachmentModal).toBeNull();

      const items = vm.getSnapshot().traitDraft!.attachments[category];
      expect(items).toHaveLength(1);
      expect(items[0]).toMatchObject({
        label: `${category} label`,
        detail: `${category} detail`,
      });
      if (category === 'spells') {
        expect(items[0].levelRequired).toBe(3);
      }
      expect(typeof items[0].id).toBe('string');
      expect(items[0].id.length).toBeGreaterThan(0);
    }

    // Explicit closeAttachmentModal clears modal
    vm.openAttachmentModal('actions');
    expect(vm.getSnapshot().activeAttachmentModal).toBe('actions');
    vm.closeAttachmentModal();
    expect(vm.getSnapshot().activeAttachmentModal).toBeNull();

    // Remove attachment from a category
    const modifierId = vm.getSnapshot().traitDraft!.attachments.modifiers[0].id;
    vm.removeAttachmentFromDraft('modifiers', modifierId);
    expect(vm.getSnapshot().traitDraft!.attachments.modifiers).toEqual([]);
    // Other categories remain untouched
    expect(vm.getSnapshot().traitDraft!.attachments.spells).toHaveLength(1);
  });

  it('saveTraitDraft() rejects empty names, appends valid traits, supports editing via startEditTrait(), and removes via removeTrait()', () => {
    const vm = new SpeciesCreatorViewModel(createMockWriteModel());
    const listener = vi.fn();
    vm.subscribe(listener);

    vm.startNewTrait();
    vm.updateTraitDraft({ name: '   ', description: 'Ignored empty name' });
    expect(vm.saveTraitDraft()).toBe(false);
    expect(vm.getSnapshot().draft.traits).toHaveLength(0);

    vm.updateTraitDraft({
      name: 'Darkvision',
      description: 'You can see in dim light within 60 feet.',
    });
    vm.addAttachmentToDraft('modifiers', 'Sense: Darkvision', '60 ft.');
    expect(vm.saveTraitDraft()).toBe(true);

    const savedTraits = vm.getSnapshot().draft.traits;
    expect(savedTraits).toHaveLength(1);
    expect(savedTraits[0].name).toBe('Darkvision');
    expect(savedTraits[0].description).toBe('You can see in dim light within 60 feet.');
    expect(savedTraits[0].attachments.modifiers).toHaveLength(1);

    const traitId = savedTraits[0].id;
    expect(typeof traitId).toBe('string');

    // Edit existing trait in place without duplicating
    vm.startEditTrait(traitId);
    expect(vm.getSnapshot().traitDraft?.name).toBe('Darkvision');

    vm.updateTraitDraft({
      name: 'Superior Darkvision',
      description: 'You can see in dim light within 120 feet.',
    });
    expect(vm.saveTraitDraft()).toBe(true);

    const editedTraits = vm.getSnapshot().draft.traits;
    expect(editedTraits).toHaveLength(1);
    expect(editedTraits[0].id).toBe(traitId);
    expect(editedTraits[0].name).toBe('Superior Darkvision');
    expect(editedTraits[0].description).toBe('You can see in dim light within 120 feet.');

    // Remove trait
    vm.removeTrait(traitId);
    expect(vm.getSnapshot().draft.traits).toEqual([]);
  });

  it('buildCreateRequest() constructs a valid CreateHomebrewRequest with description fallback chain (lore -> shortDescription -> name)', () => {
    const vm = new SpeciesCreatorViewModel(createMockWriteModel());

    // Fallback to name when lore and shortDescription are empty
    vm.updateIdentity({
      name: 'Aetherborn',
      size: 'Medium',
      speedFt: 30,
      creatureType: 'Humanoid',
    });
    const reqFromName = vm.buildCreateRequest();
    expect(reqFromName).toEqual({
      type: 'species',
      name: 'Aetherborn',
      shortDescription: '',
      description: 'Aetherborn',
      payload: {
        size: 'Medium',
        speedFt: 30,
        creatureType: 'Humanoid',
        hasSubspecies: false,
        traits: [],
      },
    });

    // Fallback to shortDescription when lore is empty
    vm.updateIdentity({ shortDescription: 'Beings woven from raw planar mist.' });
    expect(vm.buildCreateRequest().description).toBe('Beings woven from raw planar mist.');

    // Uses lore when present and includes traits in payload
    vm.updateIdentity({ lore: 'Forged in the Astral Sea during the Sundering.' });
    vm.startNewTrait();
    vm.updateTraitDraft({
      name: 'Astral Step',
      description: 'Teleport 15 feet as a bonus action.',
    });
    vm.saveTraitDraft();

    const fullReq = vm.buildCreateRequest();
    expect(fullReq.type).toBe('species');
    expect(fullReq.description).toBe('Forged in the Astral Sea during the Sundering.');
    expect(fullReq.payload).toMatchObject({
      size: 'Medium',
      speedFt: 30,
      creatureType: 'Humanoid',
      hasSubspecies: false,
    });
    expect(Array.isArray(fullReq.payload.traits)).toBe(true);
    expect(fullReq.payload.traits as unknown[]).toHaveLength(1);
  });

  it('saveSpecies() calls writeModel.create(), tracks isSaving, sets savedEntry, and clears error on success', async () => {
    let resolveCreate!: (entry: HomebrewEntryDto) => void;
    const createMock = vi.fn().mockImplementation(
      () =>
        new Promise<HomebrewEntryDto>((resolve) => {
          resolveCreate = resolve;
        }),
    );
    const vm = new SpeciesCreatorViewModel(createMockWriteModel({ create: createMock }));

    vm.updateIdentity({
      name: 'Stormkin',
      shortDescription: 'Children of the thunderhead',
      lore: 'Walkers of the high peaks.',
    });

    const savePromise = vm.saveSpecies();
    expect(vm.getSnapshot().isSaving).toBe(true);
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(createMock).toHaveBeenCalledWith(vm.buildCreateRequest());

    const createdEntry: HomebrewEntryDto = {
      ...vm.buildCreateRequest(),
      id: 'hb-stormkin',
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
  });

  it('saveSpecies() handles writeModel errors gracefully without throwing, sets error, and returns null', async () => {
    const createMock = vi.fn().mockRejectedValue(new Error('Network failure'));
    const vm = new SpeciesCreatorViewModel(createMockWriteModel({ create: createMock }));

    vm.updateIdentity({ name: 'Stormkin' });

    const result = await vm.saveSpecies();
    expect(result).toBeNull();
    expect(vm.getSnapshot().isSaving).toBe(false);
    expect(vm.getSnapshot().savedEntry).toBeNull();
    expect(vm.getSnapshot().error).toBeTruthy();
  });

  it('reset() restores draft and all transient state to initial defaults and notifies subscribers', async () => {
    const vm = new SpeciesCreatorViewModel(createMockWriteModel());
    vm.updateIdentity({
      name: 'Mosskin',
      shortDescription: 'Forest guardians',
      size: 'Small',
      speedFt: 25,
      creatureType: 'Fey',
      hasSubspecies: true,
      lore: 'Ancient spirits of the canopy.',
    });
    vm.startNewTrait();
    vm.updateTraitDraft({ name: 'Barkskin', description: 'Natural armor.' });
    vm.saveTraitDraft();
    vm.openAttachmentModal('modifiers');
    await vm.saveSpecies();

    const listener = vi.fn();
    vm.subscribe(listener);

    vm.reset();

    expect(listener).toHaveBeenCalledTimes(1);
    const snapshot = vm.getSnapshot();
    expect(snapshot.draft).toEqual({
      name: '',
      shortDescription: '',
      size: 'Medium or Small',
      speedFt: 30,
      creatureType: 'Humanoid',
      hasSubspecies: false,
      lore: '',
      traits: [],
    });
    expect(snapshot.traitDraft).toBeNull();
    expect(snapshot.activeAttachmentModal).toBeNull();
    expect(snapshot.isSaving).toBe(false);
    expect(snapshot.error).toBeNull();
    expect(snapshot.savedEntry).toBeNull();
    expect(snapshot.canContinueToOverview).toBe(false);
  });
});
