import { describe, expect, it, vi } from 'vitest';
import type { CharacterDto, CreateCharacterPayload } from '../../src/models/characterModel.js';
import type { ICharacterModel } from '../../src/models/characterModel.js';
import {
  BUILDER_DRAFT_STORAGE_KEY,
  DraftStorageModel,
  type StorageLike,
} from '../../src/models/draftStorageModel.js';
import type { IRulesModel } from '../../src/models/rulesModel.js';
import { BuilderViewModel } from '../../src/viewmodels/builderViewModel.js';

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      store.delete(key);
    }),
  };
}

function createMockRulesModel(overrides: Partial<IRulesModel> = {}): IRulesModel {
  return {
    getSpecies: vi.fn().mockResolvedValue([]),
    getClasses: vi.fn().mockResolvedValue([]),
    getSpells: vi.fn().mockResolvedValue([]),
    getBackgrounds: vi.fn().mockResolvedValue([]),
    getItems: vi.fn().mockResolvedValue([]),
    ...overrides,
  } as IRulesModel;
}

const SAMPLE_PAYLOAD: CreateCharacterPayload = {
  name: 'Rowan Halstead',
  level: 1,
  speciesIndex: 'human',
  subspeciesIndex: null,
  classIndex: 'paladin',
  subclassIndex: null,
  backgroundIndex: 'soldier',
  bio: {
    useAlignment: false,
    alignmentIndex: null,
    hair: null,
    skin: null,
    eyes: null,
    height: null,
    age: null,
    gender: null,
    backstory: null,
  },
  abilityScores: [
    { ability: 'STR', baseScore: 15, bonus: 0, otherModifier: 0, overrideScore: null },
    { ability: 'DEX', baseScore: 14, bonus: 0, otherModifier: 0, overrideScore: null },
    { ability: 'CON', baseScore: 13, bonus: 0, otherModifier: 0, overrideScore: null },
    { ability: 'INT', baseScore: 12, bonus: 0, otherModifier: 0, overrideScore: null },
    { ability: 'WIS', baseScore: 10, bonus: 0, otherModifier: 0, overrideScore: null },
    { ability: 'CHA', baseScore: 8, bonus: 0, otherModifier: 0, overrideScore: null },
  ],
};

const CREATED_CHARACTER: CharacterDto = {
  id: 'char-rowan-1',
  userId: 'user-rowan-1',
  ...SAMPLE_PAYLOAD,
  liveState: {
    currentHp: 11,
    tempHp: 0,
    expendedHitDice: 0,
    deathSaveSuccesses: 0,
    deathSaveFailures: 0,
    pp: 0,
    gp: 0,
    sp: 0,
    cp: 0,
  },
  createdAt: '2026-12-14T00:00:00.000Z',
  updatedAt: '2026-12-14T00:00:00.000Z',
};

function createMockCharacterModel(overrides: Partial<ICharacterModel> = {}): ICharacterModel {
  return {
    create: vi.fn().mockResolvedValue(CREATED_CHARACTER),
    ...overrides,
  } as ICharacterModel;
}

function populateBuilder(vm: BuilderViewModel): void {
  vm.selectSpecies('human');
  vm.selectClass('paladin');
  vm.selectBackground('soldier');
  vm.setCharacterName('Rowan Halstead');
  vm.applyStandardArray();
}

describe('MH-202 — DraftStorageModel & BuilderViewModel Auth Gate Preservation', () => {
  it('DraftStorageModel saves, loads, and clears a draft with pendingAutoSave: true', () => {
    const storage = createMemoryStorage();
    const draftModel = new DraftStorageModel(storage);

    expect(BUILDER_DRAFT_STORAGE_KEY).toBe('magpies_hoard_builder_draft_v1');
    expect(draftModel.load()).toBeNull();

    draftModel.save({
      pendingAutoSave: true,
      savedAt: '2026-12-14T00:00:00.000Z',
      payload: SAMPLE_PAYLOAD,
    });

    expect(storage.setItem).toHaveBeenCalledWith(BUILDER_DRAFT_STORAGE_KEY, expect.any(String));

    const loaded = draftModel.load();
    expect(loaded).not.toBeNull();
    expect(loaded?.pendingAutoSave).toBe(true);
    expect(loaded?.payload.name).toBe('Rowan Halstead');
    expect(loaded?.payload.classIndex).toBe('paladin');

    draftModel.clear();
    expect(storage.removeItem).toHaveBeenCalledWith(BUILDER_DRAFT_STORAGE_KEY);
    expect(draftModel.load()).toBeNull();
  });

  it('finishAndOpenSheet(false) saves draft with pendingAutoSave: true, skips characterModel.create, and returns requires_auth', async () => {
    const storage = createMemoryStorage();
    const draftModel = new DraftStorageModel(storage);
    const characterModel = createMockCharacterModel();
    const vm = new BuilderViewModel(createMockRulesModel(), characterModel, draftModel);

    populateBuilder(vm);

    const result = await vm.finishAndOpenSheet(false);

    expect(result).toEqual({ status: 'requires_auth' });
    expect(characterModel.create).not.toHaveBeenCalled();

    const savedDraft = draftModel.load();
    expect(savedDraft).not.toBeNull();
    expect(savedDraft?.pendingAutoSave).toBe(true);
    expect(savedDraft?.payload.name).toBe('Rowan Halstead');
    expect(savedDraft?.payload.speciesIndex).toBe('human');
    expect(savedDraft?.payload.classIndex).toBe('paladin');
    expect(savedDraft?.payload.backgroundIndex).toBe('soldier');
  });

  it('completePendingAutoSave() reads pending draft, calls characterModel.create(draft.payload), clears draft, and returns created character', async () => {
    const storage = createMemoryStorage();
    const draftModel = new DraftStorageModel(storage);
    const characterModel = createMockCharacterModel();

    draftModel.save({
      pendingAutoSave: true,
      savedAt: '2026-12-14T00:00:00.000Z',
      payload: SAMPLE_PAYLOAD,
    });

    const vm = new BuilderViewModel(createMockRulesModel(), characterModel, draftModel);
    const created = await vm.completePendingAutoSave();

    expect(characterModel.create).toHaveBeenCalledTimes(1);
    expect(characterModel.create).toHaveBeenCalledWith(SAMPLE_PAYLOAD);
    expect(created).toEqual(CREATED_CHARACTER);
    expect(draftModel.load()).toBeNull();
  });

  it('finishAndOpenSheet(true) calls characterModel.create directly, clears any stored draft, and returns saved result', async () => {
    const storage = createMemoryStorage();
    const draftModel = new DraftStorageModel(storage);
    const characterModel = createMockCharacterModel();

    draftModel.save({
      pendingAutoSave: true,
      savedAt: '2026-12-14T00:00:00.000Z',
      payload: SAMPLE_PAYLOAD,
    });

    const vm = new BuilderViewModel(createMockRulesModel(), characterModel, draftModel);
    populateBuilder(vm);

    const result = await vm.finishAndOpenSheet(true);

    expect(characterModel.create).toHaveBeenCalledTimes(1);
    expect(characterModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Rowan Halstead',
        speciesIndex: 'human',
        classIndex: 'paladin',
        backgroundIndex: 'soldier',
      }),
    );
    expect(draftModel.load()).toBeNull();
    expect(result).toEqual({ status: 'saved', character: CREATED_CHARACTER });
  });

  it('auto-persists partial builder progress on user edits and restores it in a fresh ViewModel instance', () => {
    const storage = createMemoryStorage();
    const vm1 = new BuilderViewModel(
      createMockRulesModel(),
      createMockCharacterModel(),
      new DraftStorageModel(storage),
    );

    vm1.selectSpecies('elf');
    vm1.selectClass('wizard');
    vm1.setPreviewLevel(6);
    vm1.setCharacterName('Lyra Dawn');
    vm1.incrementAbility('INT');
    vm1.addCustomItem('rope-hempen');

    const vm2 = new BuilderViewModel(
      createMockRulesModel(),
      createMockCharacterModel(),
      new DraftStorageModel(storage),
    );

    expect(vm2.selectedSpeciesId).toBe('elf');
    expect(vm2.selectedClassId).toBe('wizard');
    expect(vm2.previewLevel).toBe(6);
    expect(vm2.characterName).toBe('Lyra Dawn');
    expect(vm2.abilityScores.INT.baseScore).toBe(9);
    expect(vm2.customInventoryItemIds).toEqual(['rope-hempen']);
  });

  it('resets in-memory builder state after creating a new character so next Create starts blank', async () => {
    const storage = createMemoryStorage();
    const draftModel = new DraftStorageModel(storage);
    const characterModel = createMockCharacterModel();
    const vm = new BuilderViewModel(createMockRulesModel(), characterModel, draftModel);

    populateBuilder(vm);
    const result = await vm.finishAndOpenSheet(true);

    expect(result.status).toBe('saved');
    expect(vm.characterName).toBe('');
    expect(vm.selectedSpeciesId).toBeNull();
    expect(vm.selectedClassId).toBeNull();
    expect(vm.selectedBackgroundId).toBeNull();
    expect(draftModel.load()).toBeNull();
  });

  it('opens ResumeDraftModal when entering /builder/species with an unsaved draft, and supports Continue vs Start Over', () => {
    const storage = createMemoryStorage();
    const draftModel = new DraftStorageModel(storage);
    const vm = new BuilderViewModel(createMockRulesModel(), createMockCharacterModel(), draftModel);

    vm.selectSpecies('human');
    vm.selectClass('paladin');
    vm.setCharacterName('Linx');

    // Leave builder, then re-enter /builder/species (not edit mode)
    vm.onBuilderRouteChange('/characters', false);
    vm.onBuilderRouteChange('/builder/species', false);

    const snap = vm.getSnapshot();
    expect(snap.showResumeDraftModal).toBe(true);
    expect(snap.resumeDraftSummary?.name).toBe('Linx');
    expect(snap.resumeDraftSummary?.metaLine).toContain('Human');
    expect(snap.resumeDraftSummary?.metaLine).toContain('Paladin');

    // Continue keeps the draft and closes the modal
    vm.continueSavedDraft();
    expect(vm.getSnapshot().showResumeDraftModal).toBe(false);
    expect(vm.characterName).toBe('Linx');
    expect(vm.selectedSpeciesId).toBe('human');

    // Re-entering after leaving prompts again; Start Over wipes draft and state
    vm.onBuilderRouteChange('/characters', false);
    vm.onBuilderRouteChange('/builder/species', false);
    expect(vm.getSnapshot().showResumeDraftModal).toBe(true);

    vm.startOverFresh();
    expect(vm.getSnapshot().showResumeDraftModal).toBe(false);
    expect(vm.characterName).toBe('');
    expect(vm.selectedSpeciesId).toBeNull();
    expect(draftModel.load()).toBeNull();
  });

  it('never opens ResumeDraftModal in Edit mode even if a localStorage draft exists', () => {
    const storage = createMemoryStorage();
    const draftModel = new DraftStorageModel(storage);
    const vm = new BuilderViewModel(createMockRulesModel(), createMockCharacterModel(), draftModel);

    vm.selectSpecies('elf');
    vm.setCharacterName('Draft Hero');
    vm.onBuilderRouteChange('/characters', false);
    vm.onBuilderRouteChange('/builder/species', true);

    expect(vm.getSnapshot().showResumeDraftModal).toBe(false);
  });

  it('normalizes legacy localStorage drafts missing currency.pp to pp: 0 on load and auto-save', async () => {
    const storage = createMemoryStorage();
    const legacyDraft = {
      pendingAutoSave: true,
      savedAt: '2026-12-14T00:00:00.000Z',
      payload: {
        ...SAMPLE_PAYLOAD,
        currency: { gp: 23, sp: 4, cp: 1 },
      },
    };
    storage.setItem(BUILDER_DRAFT_STORAGE_KEY, JSON.stringify(legacyDraft));

    const draftModel = new DraftStorageModel(storage);
    expect(draftModel.load()?.payload.currency).toEqual({ pp: 0, gp: 23, sp: 4, cp: 1 });

    const characterModel = createMockCharacterModel();
    const vm = new BuilderViewModel(createMockRulesModel(), characterModel, draftModel);
    await vm.completePendingAutoSave();

    expect(characterModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        currency: { pp: 0, gp: 23, sp: 4, cp: 1 },
      }),
    );
  });
});
