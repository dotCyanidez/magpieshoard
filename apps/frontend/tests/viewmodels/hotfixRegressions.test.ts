import { describe, expect, it, vi } from 'vitest';
import type { CharacterDetailDto } from '@magpies-hoard/domain';
import { BuilderViewModel } from '../../src/viewmodels/builderViewModel.js';
import { CharacterSheetViewModel } from '../../src/viewmodels/characterSheetViewModel.js';
import { RosterViewModel } from '../../src/viewmodels/rosterViewModel.js';
import type { IBuilderCharacterModel, ICharacterModel } from '../../src/models/characterModel.js';
import type { IDraftStorageModel } from '../../src/models/draftStorageModel.js';
import type { IRulesModel } from '../../src/models/rulesModel.js';

function createMemoryDraftStorage(): IDraftStorageModel {
  let saved: ReturnType<IDraftStorageModel['load']> = null;
  return {
    load: () => saved,
    save: (draft) => {
      saved = draft;
    },
    clear: () => {
      saved = null;
    },
  };
}

function makeDetail(id = 'char-edit-1'): CharacterDetailDto {
  return {
    id,
    userId: 'user-1',
    name: 'Rowan Halstead',
    speciesId: 'human',
    classId: 'paladin',
    level: 3,
    backgroundId: 'soldier',
    choices: {
      speciesChoices: { 'human-skill': ['perception'] },
      classChoices: { 'paladin-skill': ['persuasion'] },
      backgroundChoices: { 'soldier-ability-bonus': ['str-2-con-1'] },
      subclassId: null,
    },
    abilityScores: {
      STR: { base: 15, bonus: 2, otherModifier: 0, overrideScore: null },
      DEX: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
      CON: { base: 14, bonus: 1, otherModifier: 0, overrideScore: null },
      INT: { base: 8, bonus: 0, otherModifier: 0, overrideScore: null },
      WIS: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
      CHA: { base: 14, bonus: 0, otherModifier: 0, overrideScore: null },
    },
    story: {
      useAlignment: false,
      alignment: null,
      hair: '',
      skin: '',
      eyes: '',
      height: '',
      age: '',
      gender: '',
      backstory: '',
    },
    equipment: [],
    spells: { knownSpellIds: [], preparedSpellIds: [] },
    liveState: {
      currentHp: 22,
      tempHp: 0,
      expendedHitDice: 0,
      deathSaves: { successes: 0, failures: 0 },
      expendedSpellSlots: {},
      expendedFeatures: {},
      savingThrowProficiencyOverrides: {},
      currency: { pp: 0, gp: 23, sp: 0, cp: 0 },
    },
    derived: {
      proficiencyBonus: 2,
      maxHp: 28,
      armorClass: 16,
      initiative: 0,
      speedFt: 30,
      totalWeightLb: 0,
      abilities: {
        STR: { totalScore: 17, modifier: 3 },
        DEX: { totalScore: 10, modifier: 0 },
        CON: { totalScore: 15, modifier: 2 },
        INT: { totalScore: 8, modifier: -1 },
        WIS: { totalScore: 10, modifier: 0 },
        CHA: { totalScore: 14, modifier: 2 },
      },
      savingThrows: {
        STR: { bonus: 3, proficient: false },
        DEX: { bonus: 0, proficient: false },
        CON: { bonus: 2, proficient: false },
        INT: { bonus: -1, proficient: false },
        WIS: { bonus: 2, proficient: true },
        CHA: { bonus: 4, proficient: true },
      },
      skills: {} as CharacterDetailDto['derived']['skills'],
      passiveSenses: { perception: 12, investigation: 9, insight: 10 },
      spellSaveDc: 12,
      spellAttackBonus: 4,
      spellSlotsMax: { '1': 3 },
    },
    createdAt: '2026-12-14T10:00:00.000Z',
    updatedAt: '2026-12-14T10:00:00.000Z',
  };
}

describe('QA Audit Hotfix Regressions (Frontend ViewModels)', () => {
  it('C2: finishAndOpenSheet calls update() instead of create() when editing a character', async () => {
    const existing = makeDetail('char-edit-42');
    const createSpy = vi.fn();
    const updateSpy = vi.fn(async (_id: string, input) => ({
      ...existing,
      name: input.name,
    }));

    const rulesModel: IRulesModel = {
      getSpecies: async () => [],
      getClasses: async () => [],
      getBackgrounds: async () => [],
      getItems: async () => [],
      getSpells: async () => [],
    };
    const charModel: IBuilderCharacterModel = {
      create: createSpy,
      update: updateSpy,
      getById: async () => existing,
    };

    const vm = new BuilderViewModel(rulesModel, charModel, createMemoryDraftStorage());
    await vm.loadCharacterForEdit('char-edit-42');
    vm.setCharacterName('Rowan Updated');

    const result = await vm.finishAndOpenSheet(true);
    expect(result.status).toBe('saved');
    expect(createSpy).not.toHaveBeenCalled();
    expect(updateSpy).toHaveBeenCalledTimes(1);
    expect(updateSpy.mock.calls[0]?.[0]).toBe('char-edit-42');
    expect(updateSpy.mock.calls[0]?.[1]?.name).toBe('Rowan Updated');
    expect(vm.editingCharacterId).toBeNull();
  });

  it('clicking already-active Point Buy tab does not wipe ability scores, and Step III gold syncs Step V', () => {
    const rulesModel: IRulesModel = {
      getSpecies: async () => [],
      getClasses: async () => [],
      getBackgrounds: async () => [],
      getItems: async () => [],
      getSpells: async () => [],
    };
    const vm = new BuilderViewModel(rulesModel, { create: vi.fn() }, createMemoryDraftStorage());

    vm.incrementAbility('STR');
    vm.incrementAbility('STR');
    expect(vm.abilityScores.STR.baseScore).toBe(10);

    // Clicking Point Buy while already in Point Buy must NOT reset STR back to 8
    vm.setAbilityMode('point-buy');
    expect(vm.abilityScores.STR.baseScore).toBe(10);

    // Sync background equipment choice with Step V
    vm.setBackgroundChoice('soldier-equipment', 'soldier-gold');
    expect(vm.backgroundEquipmentOption).toBe('B');
    vm.setBackgroundChoice('soldier-equipment', 'soldier-kit');
    expect(vm.backgroundEquipmentOption).toBe('A');
  });

  it('RosterViewModel clears error on cancelDelete and guards invalid timestamps without NaN', async () => {
    const charModel = {
      list: vi.fn(async () => [
        {
          id: 'c1',
          name: 'Bad Date Hero',
          speciesId: 'human',
          speciesName: 'Human',
          classId: 'paladin',
          className: 'Paladin',
          level: 1,
          backgroundId: 'soldier',
          backgroundName: 'Soldier',
          createdAt: 'not-a-date',
          updatedAt: 'not-a-date',
        },
      ]),
      delete: vi.fn(async () => {
        throw new Error('Delete failed');
      }),
    } as unknown as ICharacterModel;

    const vm = new RosterViewModel(charModel);
    await vm.loadCharacters();
    expect(vm.getSnapshot().cards[0]?.activityLabel).not.toContain('NaN');

    vm.requestDelete('c1');
    await vm.confirmDelete();
    expect(vm.getSnapshot().error).toBe('Delete failed');

    vm.cancelDelete();
    expect(vm.getSnapshot().error).toBeNull();
    expect(vm.getSnapshot().pendingDeleteId).toBeNull();
  });

  it('CharacterSheetViewModel clears rest error when closing RestModal', async () => {
    const detail = makeDetail('char-sheet-1');
    const charModel = {
      getById: vi.fn(async () => detail),
      applyRest: vi.fn(async () => {
        throw new Error('Rest failed');
      }),
    } as unknown as ICharacterModel;
    const rulesModel: IRulesModel = {
      getSpecies: async () => [],
      getClasses: async () => [],
      getBackgrounds: async () => [],
      getItems: async () => [],
      getSpells: async () => [],
    };

    const vm = new CharacterSheetViewModel(charModel, rulesModel);
    await vm.loadCharacter('char-sheet-1');
    vm.openRestModal();
    await vm.takeLongRest();
    expect(vm.getSnapshot().error).toBe('Rest failed');

    vm.closeRestModal();
    expect(vm.getSnapshot().error).toBeNull();
    expect(vm.getSnapshot().isRestModalOpen).toBe(false);
  });
});
