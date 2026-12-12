import { describe, expect, it, vi } from 'vitest';
import type { CharacterDetailDto } from '@magpies-hoard/domain';
import type { ICharacterModel } from '../../src/models/characterModel.js';
import { CharacterSheetViewModel } from '../../src/viewmodels/characterSheetViewModel.js';

function makeCharacter(): CharacterDetailDto {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    userId: '00000000-0000-4000-8000-0000000000aa',
    name: 'Rowan Halstead',
    speciesId: 'human',
    classId: 'paladin',
    level: 3,
    backgroundId: 'soldier',
    choices: {
      speciesChoices: { 'human-skill': ['perception'] },
      classChoices: { 'paladin-skill': ['persuasion'] },
      backgroundChoices: {},
      subclassId: 'oath-of-devotion',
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
      hair: 'Dark brown',
      skin: 'Weathered tan',
      eyes: 'Hazel',
      height: '5\'11"',
      age: '26',
      gender: 'Male',
      backstory: 'Swore an oath to protect travelers.',
    },
    equipment: [
      {
        itemId: 'chain-mail',
        name: 'Chain Mail',
        quantity: 1,
        equipped: true,
        category: 'armor',
        weightLb: 55,
      },
      {
        itemId: 'shield',
        name: 'Shield',
        quantity: 1,
        equipped: true,
        category: 'shield',
        weightLb: 6,
      },
      {
        itemId: 'backpack',
        name: 'Backpack',
        quantity: 1,
        equipped: false,
        category: 'gear',
        weightLb: 5,
      },
    ],
    spells: {
      knownSpellIds: ['bless', 'cure-wounds'],
      preparedSpellIds: ['bless', 'cure-wounds'],
    },
    liveState: {
      currentHp: 28,
      tempHp: 0,
      expendedHitDice: 0,
      deathSaves: { successes: 0, failures: 0 },
      expendedSpellSlots: { '1': 0 },
      expendedFeatures: {},
      savingThrowProficiencyOverrides: {},
      currency: { gp: 23, sp: 4, cp: 0 },
      creatureFavorites: { 'riding-horse': false },
    },
    derived: {
      proficiencyBonus: 2,
      maxHp: 28,
      armorClass: 18,
      initiative: 0,
      speedFt: 30,
      totalWeightLb: 66,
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
      skills: {
        acrobatics: { bonus: 0, proficient: false, expertise: false, ability: 'DEX' },
        animal_handling: { bonus: 0, proficient: false, expertise: false, ability: 'WIS' },
        arcana: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
        athletics: { bonus: 5, proficient: true, expertise: false, ability: 'STR' },
        deception: { bonus: 2, proficient: false, expertise: false, ability: 'CHA' },
        history: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
        insight: { bonus: 0, proficient: false, expertise: false, ability: 'WIS' },
        intimidation: { bonus: 4, proficient: true, expertise: false, ability: 'CHA' },
        investigation: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
        medicine: { bonus: 0, proficient: false, expertise: false, ability: 'WIS' },
        nature: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
        perception: { bonus: 2, proficient: true, expertise: false, ability: 'WIS' },
        performance: { bonus: 2, proficient: false, expertise: false, ability: 'CHA' },
        persuasion: { bonus: 4, proficient: true, expertise: false, ability: 'CHA' },
        religion: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
        sleight_of_hand: { bonus: 0, proficient: false, expertise: false, ability: 'DEX' },
        stealth: { bonus: 0, proficient: false, expertise: false, ability: 'DEX' },
        survival: { bonus: 0, proficient: false, expertise: false, ability: 'WIS' },
      },
      passiveSenses: {
        perception: 12,
        investigation: 9,
        insight: 10,
      },
      spellSaveDc: 12,
      spellAttackBonus: 4,
      spellSlotsMax: { '1': 3 },
    },
    createdAt: '2026-12-12T09:00:00.000Z',
    updatedAt: '2026-12-12T10:00:00.000Z',
  };
}

function createMockModel(initial: CharacterDetailDto): ICharacterModel {
  let state = initial;
  return {
    list: vi.fn().mockResolvedValue([]),
    getById: vi.fn().mockImplementation(async () => state),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    patchLiveState: vi.fn().mockImplementation(async (_id, patch) => {
      state = {
        ...state,
        equipment: patch.equipment ?? state.equipment,
        liveState: {
          ...state.liveState,
          ...(patch.liveState ?? {}),
          expendedSpellSlots: {
            ...state.liveState.expendedSpellSlots,
            ...(patch.liveState?.expendedSpellSlots ?? {}),
          },
          creatureFavorites: {
            ...state.liveState.creatureFavorites,
            ...(patch.liveState?.creatureFavorites ?? {}),
          },
        },
      };
      return state;
    }),
    applyRest: vi.fn(),
  };
}

describe('CharacterSheetViewModel — 7-Tab Octagonal Rail, Inventory, Spells & Creatures (MH-302/MH-303)', () => {
  it('switches cleanly across all 7 octagonal rail tabs (1..7) and notifies subscribers', () => {
    const model = createMockModel(makeCharacter());
    const vm = new CharacterSheetViewModel(model);
    const listener = vi.fn();
    const unsub = vm.subscribe(listener);

    expect(vm.activeRailTab).toBe(1);

    const tabs: Array<1 | 2 | 3 | 4 | 5 | 6 | 7> = [1, 2, 3, 4, 5, 6, 7];
    for (const tab of tabs) {
      vm.setActiveRailTab(tab);
      expect(vm.activeRailTab).toBe(tab);
      expect(vm.getSnapshot().activeRailTab).toBe(tab);
    }

    expect(listener).toHaveBeenCalled();
    unsub();
  });

  it('Tab 2 Inventory: toggles equipped status on an item and updates GP/SP/CP currency', async () => {
    const initial = makeCharacter();
    const model = createMockModel(initial);
    const vm = new CharacterSheetViewModel(model);
    await vm.loadCharacter(initial.id);

    await vm.toggleItemEquipped('shield');
    expect(model.patchLiveState).toHaveBeenCalledWith(
      initial.id,
      expect.objectContaining({
        equipment: expect.arrayContaining([
          expect.objectContaining({ itemId: 'shield', equipped: false }),
        ]),
      }),
    );

    await vm.updateCurrency({ gp: 50, sp: 10, cp: 5 });
    expect(model.patchLiveState).toHaveBeenLastCalledWith(
      initial.id,
      expect.objectContaining({
        liveState: expect.objectContaining({
          currency: { gp: 50, sp: 10, cp: 5 },
        }),
      }),
    );
    expect(vm.character?.liveState.currency).toEqual({ gp: 50, sp: 10, cp: 5 });
  });

  it('Tab 3 Spells: filters by spell level and toggles spell slot pips persistently', async () => {
    const initial = makeCharacter();
    const model = createMockModel(initial);
    const vm = new CharacterSheetViewModel(model);
    await vm.loadCharacter(initial.id);

    expect(vm.spellLevelFilter).toBe('all');
    vm.setSpellLevelFilter(1);
    expect(vm.spellLevelFilter).toBe(1);
    vm.setSpellLevelFilter('all');
    expect(vm.spellLevelFilter).toBe('all');

    // Expend slot #2 (1-based index 2 -> 2 slots expended)
    await vm.toggleSpellSlot(1, 2);
    expect(model.patchLiveState).toHaveBeenLastCalledWith(
      initial.id,
      expect.objectContaining({
        liveState: expect.objectContaining({
          expendedSpellSlots: expect.objectContaining({ '1': 2 }),
        }),
      }),
    );
    expect(vm.character?.liveState.expendedSpellSlots['1']).toBe(2);

    // Clicking slot #2 again un-expends back to 1
    await vm.toggleSpellSlot(1, 2);
    expect(vm.character?.liveState.expendedSpellSlots['1']).toBe(1);
  });

  it('Tab 7 Extra (Creatures): toggles Mark as fav / Unmark state persistently', async () => {
    const initial = makeCharacter();
    const model = createMockModel(initial);
    const vm = new CharacterSheetViewModel(model);
    await vm.loadCharacter(initial.id);

    await vm.toggleCreatureFavorite('riding-horse');
    expect(model.patchLiveState).toHaveBeenLastCalledWith(
      initial.id,
      expect.objectContaining({
        liveState: expect.objectContaining({
          creatureFavorites: expect.objectContaining({ 'riding-horse': true }),
        }),
      }),
    );
    expect(vm.character?.liveState.creatureFavorites?.['riding-horse']).toBe(true);

    await vm.toggleCreatureFavorite('riding-horse');
    expect(vm.character?.liveState.creatureFavorites?.['riding-horse']).toBe(false);
  });
});
