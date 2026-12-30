import { describe, expect, it, vi } from 'vitest';
import type { CharacterDetailDto } from '@magpies-hoard/domain';
import type { ICharacterModel } from '../../src/models/characterModel.js';
import { CharacterSheetViewModel } from '../../src/viewmodels/characterSheetViewModel.js';

function makeInjuredCharacter(): CharacterDetailDto {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    userId: '00000000-0000-4000-8000-0000000000aa',
    name: 'Rowan Halstead',
    speciesId: 'human',
    classId: 'paladin',
    level: 5,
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
      backstory: 'Rested by campfire.',
    },
    equipment: [],
    spells: {
      knownSpellIds: ['bless'],
      preparedSpellIds: ['bless'],
    },
    liveState: {
      currentHp: 14,
      tempHp: 0,
      expendedHitDice: 1,
      deathSaves: { successes: 1, failures: 1 },
      expendedSpellSlots: { '1': 3, '2': 2 },
      expendedFeatures: {
        'paladin-channel-divinity': 2,
        'paladin-lay-on-hands': 1,
      },
      savingThrowProficiencyOverrides: {},
      currency: { pp: 0, gp: 23, sp: 0, cp: 0 },
      creatureFavorites: {},
    },
    derived: {
      proficiencyBonus: 3,
      maxHp: 44,
      armorClass: 18,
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
        WIS: { bonus: 3, proficient: true },
        CHA: { bonus: 5, proficient: true },
      },
      skills: {
        acrobatics: { bonus: 0, proficient: false, expertise: false, ability: 'DEX' },
        animal_handling: { bonus: 0, proficient: false, expertise: false, ability: 'WIS' },
        arcana: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
        athletics: { bonus: 6, proficient: true, expertise: false, ability: 'STR' },
        deception: { bonus: 2, proficient: false, expertise: false, ability: 'CHA' },
        history: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
        insight: { bonus: 0, proficient: false, expertise: false, ability: 'WIS' },
        intimidation: { bonus: 5, proficient: true, expertise: false, ability: 'CHA' },
        investigation: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
        medicine: { bonus: 0, proficient: false, expertise: false, ability: 'WIS' },
        nature: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
        perception: { bonus: 3, proficient: true, expertise: false, ability: 'WIS' },
        performance: { bonus: 2, proficient: false, expertise: false, ability: 'CHA' },
        persuasion: { bonus: 5, proficient: true, expertise: false, ability: 'CHA' },
        religion: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
        sleight_of_hand: { bonus: 0, proficient: false, expertise: false, ability: 'DEX' },
        stealth: { bonus: 0, proficient: false, expertise: false, ability: 'DEX' },
        survival: { bonus: 0, proficient: false, expertise: false, ability: 'WIS' },
      },
      passiveSenses: {
        perception: 13,
        investigation: 9,
        insight: 10,
      },
      spellSaveDc: 13,
      spellAttackBonus: 5,
      spellSlotsMax: { '1': 4, '2': 2 },
    },
    createdAt: '2026-12-12T09:00:00.000Z',
    updatedAt: '2026-12-12T10:00:00.000Z',
  };
}

function createMockModel(overrides: Partial<ICharacterModel> = {}): ICharacterModel {
  const injured = makeInjuredCharacter();
  return {
    list: vi.fn().mockResolvedValue([]),
    getById: vi.fn().mockResolvedValue(injured),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    patchLiveState: vi.fn(),
    applyRest: vi.fn().mockImplementation(async (_id, req) => {
      if (req.restType === 'long') {
        return {
          ...injured,
          liveState: {
            ...injured.liveState,
            currentHp: injured.derived.maxHp,
            expendedHitDice: 0,
            deathSaves: { successes: 0, failures: 0 },
            expendedSpellSlots: {},
            expendedFeatures: {},
          },
        };
      }
      return {
        ...injured,
        liveState: {
          ...injured.liveState,
          currentHp: Math.min(
            injured.derived.maxHp,
            injured.liveState.currentHp + (req.hitDiceHealed ?? 0),
          ),
          expendedHitDice: injured.liveState.expendedHitDice + (req.hitDiceSpent ?? 0),
          expendedFeatures: { 'paladin-lay-on-hands': 1 },
        },
      };
    }),
    ...overrides,
  };
}

describe('CharacterSheetViewModel — Short & Long Rest Modal Commands (MH-401)', () => {
  it('openRestModal() and closeRestModal() toggle isRestModalOpen cleanly', () => {
    const vm = new CharacterSheetViewModel(createMockModel());
    expect(vm.isRestModalOpen).toBe(false);

    vm.openRestModal();
    expect(vm.isRestModalOpen).toBe(true);

    vm.closeRestModal();
    expect(vm.isRestModalOpen).toBe(false);
  });

  it('takeShortRest(hitDiceSpent, hitDiceHealed) posts physical-dice recovery, updates character, and closes modal', async () => {
    const model = createMockModel();
    const vm = new CharacterSheetViewModel(model);
    const id = makeInjuredCharacter().id;

    await vm.loadCharacter(id);
    vm.openRestModal();

    await vm.takeShortRest(2, 16);

    expect(model.applyRest).toHaveBeenCalledWith(id, {
      restType: 'short',
      hitDiceSpent: 2,
      hitDiceHealed: 16,
    });
    expect(vm.character?.liveState.currentHp).toBe(30);
    expect(vm.character?.liveState.expendedHitDice).toBe(3);
    expect(vm.isRestModalOpen).toBe(false);
    expect(vm.error).toBeNull();
  });

  it('takeLongRest() posts long rest, restores full HP and resources, and closes modal', async () => {
    const model = createMockModel();
    const vm = new CharacterSheetViewModel(model);
    const id = makeInjuredCharacter().id;

    await vm.loadCharacter(id);
    vm.openRestModal();

    await vm.takeLongRest();

    expect(model.applyRest).toHaveBeenCalledWith(id, { restType: 'long' });
    expect(vm.character?.liveState.currentHp).toBe(44);
    expect(vm.character?.liveState.expendedHitDice).toBe(0);
    expect(vm.character?.liveState.deathSaves).toEqual({ successes: 0, failures: 0 });
    expect(vm.character?.liveState.expendedSpellSlots).toEqual({});
    expect(vm.isRestModalOpen).toBe(false);
  });

  it('sets error and resets isSaving without crashing when applyRest rejects', async () => {
    const model = createMockModel({
      applyRest: vi.fn().mockRejectedValue(new Error('Rest request failed')),
    });
    const vm = new CharacterSheetViewModel(model);
    await vm.loadCharacter(makeInjuredCharacter().id);
    vm.openRestModal();

    await expect(vm.takeLongRest()).resolves.not.toThrow();
    expect(vm.error).toContain('Rest request failed');
    expect(vm.isSaving).toBe(false);
  });
});
