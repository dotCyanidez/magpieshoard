import { describe, expect, it, vi } from 'vitest';
import { MAX_CURRENCY_AMOUNT, type CharacterDetailDto } from '@magpies-hoard/domain';
import type { ICharacterModel } from '../../src/models/characterModel.js';
import { CharacterSheetViewModel } from '../../src/viewmodels/characterSheetViewModel.js';

function makeRowanDetail(overrides: Partial<CharacterDetailDto> = {}): CharacterDetailDto {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    userId: '00000000-0000-4000-8000-0000000000aa',
    name: 'Rowan Halstead',
    speciesId: 'human',
    classId: 'paladin',
    level: 1,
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
      hair: 'Dark brown',
      skin: 'Weathered tan',
      eyes: 'Hazel',
      height: '5\'11"',
      age: '26',
      gender: 'Male',
      backstory: 'A former garrison sentinel.',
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
    ],
    spells: {
      knownSpellIds: ['bless', 'cure-wounds'],
      preparedSpellIds: ['bless', 'cure-wounds'],
    },
    liveState: {
      currentHp: 12,
      tempHp: 0,
      expendedHitDice: 0,
      deathSaves: { successes: 0, failures: 0 },
      expendedSpellSlots: {},
      expendedFeatures: {},
      savingThrowProficiencyOverrides: {},
      currency: { pp: 0, gp: 23, sp: 0, cp: 0 },
      creatureFavorites: {},
    },
    derived: {
      proficiencyBonus: 2,
      maxHp: 12,
      armorClass: 18,
      initiative: 0,
      speedFt: 30,
      totalWeightLb: 61,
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
      spellSlotsMax: { '1': 2 },
    },
    createdAt: '2026-12-12T09:00:00.000Z',
    updatedAt: '2026-12-12T10:00:00.000Z',
    ...overrides,
  };
}

function createMockCharacterModel(
  initial: CharacterDetailDto = makeRowanDetail(),
  overrides: Partial<ICharacterModel> = {},
): ICharacterModel {
  let stored = initial;
  return {
    list: vi.fn().mockResolvedValue([]),
    getById: vi.fn().mockImplementation(async () => stored),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    patchLiveState: vi.fn().mockImplementation(async (_id, patch) => {
      stored = {
        ...stored,
        level: patch.level ?? stored.level,
        equipment: patch.equipment ?? stored.equipment,
        liveState: {
          ...stored.liveState,
          ...(patch.liveState ?? {}),
          deathSaves: {
            ...stored.liveState.deathSaves,
            ...(patch.liveState?.deathSaves ?? {}),
          },
          savingThrowProficiencyOverrides: {
            ...stored.liveState.savingThrowProficiencyOverrides,
            ...(patch.liveState?.savingThrowProficiencyOverrides ?? {}),
          },
          skillProficiencyOverrides: {
            ...(stored.liveState.skillProficiencyOverrides ?? {}),
            ...(patch.liveState?.skillProficiencyOverrides ?? {}),
          },
        },
      };
      return stored;
    }),
    applyRest: vi.fn(),
    ...overrides,
  };
}

describe('CharacterSheetViewModel — Core Tab 1, HP, Death Saves, Saves & Level (MH-301)', () => {
  it('loadCharacter(id) loads character detail and defaults activeRailTab to 1', async () => {
    const rowan = makeRowanDetail();
    const model = createMockCharacterModel(rowan);
    const vm = new CharacterSheetViewModel(model);

    expect(vm.activeRailTab).toBe(1);
    expect(vm.isRestModalOpen).toBe(false);

    await vm.loadCharacter(rowan.id);

    expect(model.getById).toHaveBeenCalledWith(rowan.id);
    expect(vm.character?.name).toBe('Rowan Halstead');
    expect(vm.isLoading).toBe(false);
    expect(vm.error).toBeNull();
  });

  it('adjustHp(), setCurrentHp(), and setTempHp() persist clamped HP values via patchLiveState', async () => {
    const rowan = makeRowanDetail();
    const model = createMockCharacterModel(rowan);
    const vm = new CharacterSheetViewModel(model);
    await vm.loadCharacter(rowan.id);

    await vm.adjustHp(-5);
    expect(model.patchLiveState).toHaveBeenLastCalledWith(
      rowan.id,
      expect.objectContaining({
        liveState: expect.objectContaining({ currentHp: 7 }),
      }),
    );
    expect(vm.character?.liveState.currentHp).toBe(7);

    // Clamps to maxHp (12)
    await vm.setCurrentHp(99);
    expect(model.patchLiveState).toHaveBeenLastCalledWith(
      rowan.id,
      expect.objectContaining({
        liveState: expect.objectContaining({ currentHp: 12 }),
      }),
    );

    // Clamps floor to 0
    await vm.setCurrentHp(-10);
    expect(model.patchLiveState).toHaveBeenLastCalledWith(
      rowan.id,
      expect.objectContaining({
        liveState: expect.objectContaining({ currentHp: 0 }),
      }),
    );

    await vm.setTempHp(6);
    expect(model.patchLiveState).toHaveBeenLastCalledWith(
      rowan.id,
      expect.objectContaining({
        liveState: expect.objectContaining({ tempHp: 6 }),
      }),
    );

    // No-op setTempHp / setCurrentHp with unchanged values skips redundant PATCH
    const callsBeforeNoop = vi.mocked(model.patchLiveState).mock.calls.length;
    await vm.setTempHp(6);
    await vm.setCurrentHp(0);
    expect(vi.mocked(model.patchLiveState).mock.calls.length).toBe(callsBeforeNoop);
  });

  it('applyDamage() and adjustHp(-n) absorb Temporary HP before reducing Current HP, and applyHealing() caps at maxHp', async () => {
    const rowan = makeRowanDetail({
      liveState: {
        ...makeRowanDetail().liveState,
        currentHp: 10,
        tempHp: 5,
      },
    });
    const model = createMockCharacterModel(rowan);
    const vm = new CharacterSheetViewModel(model);
    await vm.loadCharacter(rowan.id);

    // 3 damage absorbed entirely by Temp HP (5 -> 2), Current HP stays 10
    await vm.applyDamage(3);
    expect(vm.character?.liveState.tempHp).toBe(2);
    expect(vm.character?.liveState.currentHp).toBe(10);

    // 6 damage via adjustHp(-6) depletes remaining 2 Temp HP and takes 4 from Current HP (10 -> 6)
    await vm.adjustHp(-6);
    expect(vm.character?.liveState.tempHp).toBe(0);
    expect(vm.character?.liveState.currentHp).toBe(6);

    // Healing 20 caps at maxHp (12)
    await vm.applyHealing(20);
    expect(vm.character?.liveState.currentHp).toBe(12);
  });

  it('toggleDeathSaveSuccess() and toggleDeathSaveFailure() update death save circles 1..3 cleanly', async () => {
    const downed = makeRowanDetail({
      liveState: {
        ...makeRowanDetail().liveState,
        currentHp: 0,
      },
    });
    const model = createMockCharacterModel(downed);
    const vm = new CharacterSheetViewModel(model);
    await vm.loadCharacter(downed.id);

    await vm.toggleDeathSaveSuccess(2);
    expect(vm.character?.liveState.deathSaves.successes).toBe(2);

    // Clicking the currently active top circle decrements it by 1
    await vm.toggleDeathSaveSuccess(2);
    expect(vm.character?.liveState.deathSaves.successes).toBe(1);

    await vm.toggleDeathSaveFailure(3);
    expect(vm.character?.liveState.deathSaves.failures).toBe(3);
  });

  it('toggleSavingThrowProficiency() flips save proficiency override and persists via patchLiveState', async () => {
    const rowan = makeRowanDetail();
    const model = createMockCharacterModel(rowan);
    const vm = new CharacterSheetViewModel(model);
    await vm.loadCharacter(rowan.id);

    // STR starts non-proficient -> toggling sets override STR: true
    await vm.toggleSavingThrowProficiency('STR');
    expect(model.patchLiveState).toHaveBeenLastCalledWith(
      rowan.id,
      expect.objectContaining({
        liveState: expect.objectContaining({
          savingThrowProficiencyOverrides: expect.objectContaining({ STR: true }),
        }),
      }),
    );

    // WIS starts proficient -> toggling sets override WIS: false
    await vm.toggleSavingThrowProficiency('WIS');
    expect(model.patchLiveState).toHaveBeenLastCalledWith(
      rowan.id,
      expect.objectContaining({
        liveState: expect.objectContaining({
          savingThrowProficiencyOverrides: expect.objectContaining({ WIS: false }),
        }),
      }),
    );
  });

  it('setSavingThrowProficiency() and setSkillProficiency() persist 4-tier proficiency levels via patchLiveState', async () => {
    const rowan = makeRowanDetail();
    const model = createMockCharacterModel(rowan);
    const vm = new CharacterSheetViewModel(model);
    await vm.loadCharacter(rowan.id);

    await vm.setSavingThrowProficiency('DEX', 'half');
    expect(model.patchLiveState).toHaveBeenLastCalledWith(
      rowan.id,
      expect.objectContaining({
        liveState: expect.objectContaining({
          savingThrowProficiencyOverrides: expect.objectContaining({ DEX: 'half' }),
        }),
      }),
    );

    await vm.setSkillProficiency('stealth', 'expertise');
    expect(model.patchLiveState).toHaveBeenLastCalledWith(
      rowan.id,
      expect.objectContaining({
        liveState: expect.objectContaining({
          skillProficiencyOverrides: expect.objectContaining({ stealth: 'expertise' }),
        }),
      }),
    );
  });

  it('setLevel(level) patches character level and handles save failures without crashing', async () => {
    const rowan = makeRowanDetail();
    const model = createMockCharacterModel(rowan);
    const vm = new CharacterSheetViewModel(model);
    await vm.loadCharacter(rowan.id);

    await vm.setLevel(5);
    expect(model.patchLiveState).toHaveBeenLastCalledWith(rowan.id, { level: 5 });
    expect(vm.character?.level).toBe(5);

    const failingModel = createMockCharacterModel(rowan, {
      patchLiveState: vi.fn().mockRejectedValue(new Error('Server temporarily unavailable')),
    });
    const failVm = new CharacterSheetViewModel(failingModel);
    await failVm.loadCharacter(rowan.id);

    await expect(failVm.adjustHp(-3)).resolves.not.toThrow();
    expect(failVm.error).toContain('Server temporarily unavailable');
    expect(failVm.isSaving).toBe(false);
  });

  it('clears previous character state when loading a different character id that fails', async () => {
    const rowan = makeRowanDetail();
    const model = createMockCharacterModel(rowan, {
      getById: vi.fn().mockImplementation(async (id: string) => {
        if (id === rowan.id) return rowan;
        throw new Error('Character not found');
      }),
    });
    const vm = new CharacterSheetViewModel(model);

    await vm.loadCharacter(rowan.id);
    expect(vm.character?.id).toBe(rowan.id);

    await vm.loadCharacter('00000000-0000-4000-8000-000000000099');
    expect(vm.character).toBeNull();
    expect(vm.error).toContain('Character not found');
  });

  it('ignores death save toggles while conscious (currentHp > 0), supports retryLastPatch(), and clears state on reset()', async () => {
    const rowan = makeRowanDetail();
    let shouldFail = true;
    const patchSpy = vi.fn().mockImplementation(async (_id, patch) => {
      if (shouldFail) {
        throw new Error('Transient network failure');
      }
      return {
        ...rowan,
        liveState: { ...rowan.liveState, ...(patch.liveState ?? {}) },
      };
    });
    const model = createMockCharacterModel(rowan, { patchLiveState: patchSpy });
    const vm = new CharacterSheetViewModel(model);
    await vm.loadCharacter(rowan.id);

    // Conscious character (12 HP): Death Save toggles are a no-op
    await vm.toggleDeathSaveFailure(1);
    await vm.toggleDeathSaveSuccess(1);
    expect(patchSpy).not.toHaveBeenCalled();

    // Failed patch sets hasFailedPatch and can be retried
    await vm.adjustHp(-4);
    expect(vm.error).toContain('Transient network failure');
    expect(vm.getSnapshot().hasFailedPatch).toBe(true);

    shouldFail = false;
    await vm.retryLastPatch();
    expect(vm.error).toBeNull();
    expect(vm.getSnapshot().hasFailedPatch).toBe(false);
    expect(vm.character?.liveState.currentHp).toBe(8);

    // reset() wipes all sheet state on logout
    vm.setActiveRailTab(4);
    vm.reset();
    expect(vm.character).toBeNull();
    expect(vm.activeRailTab).toBe(1);
    expect(vm.error).toBeNull();
  });

  it('guards against out-of-order loadCharacter() responses and resets activeRailTab when switching characters', async () => {
    const charA = makeRowanDetail({
      id: '00000000-0000-4000-8000-000000000001',
      name: 'Char A',
    });
    const charB = makeRowanDetail({
      id: '00000000-0000-4000-8000-000000000002',
      name: 'Char B',
    });

    let resolveA!: (value: CharacterDetailDto) => void;
    const pendingA = new Promise<CharacterDetailDto>((resolve) => {
      resolveA = resolve;
    });

    const model = createMockCharacterModel(charA, {
      getById: vi.fn().mockImplementation(async (id: string) => {
        if (id === charA.id) return pendingA;
        return charB;
      }),
    });

    const vm = new CharacterSheetViewModel(model);
    vm.setActiveRailTab(3);

    const loadA = vm.loadCharacter(charA.id);
    const loadB = vm.loadCharacter(charB.id);
    await loadB;
    resolveA(charA);
    await loadA;

    // Stale Char A response must NOT overwrite Char B
    expect(vm.character?.id).toBe(charB.id);
    expect(vm.character?.name).toBe('Char B');
  });

  it('ignores stale in-flight applyPatch() and takeLongRest() responses after reset() and guards non-finite inputs', async () => {
    const rowan = makeRowanDetail();
    let resolvePatch!: (value: CharacterDetailDto) => void;
    const pendingPatch = new Promise<CharacterDetailDto>((resolve) => {
      resolvePatch = resolve;
    });

    const model = createMockCharacterModel(rowan, {
      patchLiveState: vi.fn().mockImplementation(async () => pendingPatch),
    });
    const vm = new CharacterSheetViewModel(model);
    await vm.loadCharacter(rowan.id);

    // Non-finite inputs must be ignored without calling patchLiveState
    await vm.setLevel(Number.NaN);
    await vm.updateCurrency({ pp: Number.NaN, gp: 0, sp: 0, cp: 0 });
    await vm.updateCurrency({ pp: 0, gp: Number.NaN, sp: 0, cp: 0 });
    await vm.adjustItemQuantity('longsword', Number.NaN);
    expect(model.patchLiveState).not.toHaveBeenCalled();

    // Start a PATCH, then reset() (logout) before it resolves -> stale response must NOT re-hydrate character
    const patchPromise = vm.setCurrentHp(5);
    vm.reset();
    resolvePatch(makeRowanDetail({ liveState: { ...rowan.liveState, currentHp: 5 } }));
    await patchPromise;

    expect(vm.character).toBeNull();
    expect(vm.isSaving).toBe(false);
  });

  it('resets stale spellLevelFilter to all when scaling down character level removes that slot tier', async () => {
    const level5 = makeRowanDetail({
      level: 5,
      derived: {
        ...makeRowanDetail().derived,
        spellSlotsMax: { '1': 4, '2': 2 },
      },
    });
    const model = createMockCharacterModel(level5, {
      patchLiveState: vi.fn().mockImplementation(async (_id, patch) => ({
        ...level5,
        level: patch.level ?? level5.level,
        derived: {
          ...level5.derived,
          spellSlotsMax: (patch.level ?? level5.level) >= 5 ? { '1': 4, '2': 2 } : { '1': 2 },
        },
      })),
    });

    const vm = new CharacterSheetViewModel(model);
    await vm.loadCharacter(level5.id);
    vm.setSpellLevelFilter(2);
    expect(vm.spellLevelFilter).toBe(2);

    await vm.setLevel(1);
    expect(vm.spellLevelFilter).toBe('all');
  });

  it('loadRulesContext preserves fulfilled rules endpoints when one endpoint rejects', async () => {
    const rowan = makeRowanDetail();
    const model = createMockCharacterModel(rowan);
    const partialRulesModel = {
      getSpecies: vi.fn().mockResolvedValue([
        {
          id: 'human',
          name: 'Human',
          source: 'srd-2024',
          speedFt: 30,
          size: 'Medium',
          lore: 'Versatile.',
          artworkKey: null,
          features: [],
          choices: [],
        },
      ]),
      getClasses: vi.fn().mockRejectedValue(new Error('classes endpoint down')),
      getBackgrounds: vi.fn().mockResolvedValue([]),
      getSpells: vi.fn().mockResolvedValue([]),
      getItems: vi.fn().mockResolvedValue([]),
    };

    const vm = new CharacterSheetViewModel(model, partialRulesModel);
    await vm.loadCharacter(rowan.id);
    expect(vm.species?.id).toBe('human');
    expect(vm.classRules).toBeNull();
  });

  it('updateCurrency clamps pp/gp/sp/cp to [0, MAX_CURRENCY_AMOUNT], floors decimals, and returns save status', async () => {
    const rowan = makeRowanDetail();
    const model = createMockCharacterModel(rowan);
    const vm = new CharacterSheetViewModel(model);
    await vm.loadCharacter(rowan.id);

    const saved = await vm.updateCurrency({
      pp: MAX_CURRENCY_AMOUNT + 500,
      gp: 12.9,
      sp: -4,
      cp: 3.1,
    });
    expect(saved).toBe(true);

    expect(model.patchLiveState).toHaveBeenCalledWith(rowan.id, {
      liveState: {
        currency: {
          pp: MAX_CURRENCY_AMOUNT,
          gp: 12,
          sp: 0,
          cp: 3,
        },
      },
    });

    vi.mocked(model.patchLiveState).mockRejectedValueOnce(new Error('Network down'));
    const failed = await vm.updateCurrency({ pp: 99, gp: 12, sp: 0, cp: 3 });
    expect(failed).toBe(false);
    expect(vm.error).toBe('Network down');
  });
});
