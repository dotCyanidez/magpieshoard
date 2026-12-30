import type { CharacterDetailDto } from '@magpies-hoard/domain';
import { describe, expect, it, vi } from 'vitest';
import type { ICharacterModel } from '../../src/models/characterModel.js';
import type { IRulesModel } from '../../src/models/rulesModel.js';
import { BuilderViewModel } from '../../src/viewmodels/builderViewModel.js';

const MOCK_SPECIES = [
  {
    id: 'human',
    name: 'Human',
    source: 'srd-2024' as const,
    speedFt: 30,
    size: 'Medium or Small',
    lore: 'Found throughout the multiverse, humans are as varied as they are numerous.',
    artworkKey: 'species-human',
    features: [
      {
        id: 'human-resourceful',
        name: 'Resourceful',
        summary: 'Gain Heroic Inspiration after a Long Rest.',
        description: 'You gain Heroic Inspiration whenever you finish a Long Rest.',
      },
      {
        id: 'human-skillful',
        name: 'Skillful',
        summary: 'Gain proficiency in one skill of your choice.',
        description: 'You gain proficiency in one skill of your choice.',
      },
    ],
    choices: [
      {
        id: 'human-skill',
        label: 'Skillful Proficiency',
        count: 1,
        options: [
          {
            id: 'perception',
            label: 'Perception',
            tooltip: 'Notice hidden creatures, traps, and subtle clues in your surroundings.',
          },
          {
            id: 'persuasion',
            label: 'Persuasion',
            tooltip: 'Influence others with tact, social grace, or good nature.',
          },
        ],
      },
      {
        id: 'human-origin-feat',
        label: 'Versatile Origin Feat',
        count: 1,
        options: [
          {
            id: 'alert',
            label: 'Alert',
            tooltip: 'Add your Proficiency Bonus to Initiative and swap initiative with an ally.',
          },
          {
            id: 'tough',
            label: 'Tough',
            tooltip: 'Increase your Hit Point maximum by 2 for every character level.',
          },
        ],
      },
    ],
  },
  {
    id: 'elf',
    name: 'Elf',
    source: 'srd-2024' as const,
    speedFt: 30,
    size: 'Medium',
    lore: 'Created by the god Corellon, the first elves could change their forms at will.',
    artworkKey: 'species-elf',
    features: [
      {
        id: 'elf-darkvision',
        name: 'Darkvision',
        summary: 'See in dim light and darkness out to 60 feet.',
        description: 'You have Darkvision with a range of 60 feet.',
      },
    ],
    choices: [
      {
        id: 'elf-lineage',
        label: 'Elven Lineage',
        count: 1,
        options: [
          {
            id: 'high-elf',
            label: 'High Elf',
            tooltip: 'Gain the Prestidigitation cantrip and arcane spells as you level up.',
          },
          {
            id: 'wood-elf',
            label: 'Wood Elf',
            tooltip: 'Increase your Speed to 35 feet and learn Druidcraft.',
          },
        ],
      },
    ],
  },
  {
    id: 'orc',
    name: 'Orc',
    source: 'srd-2024' as const,
    speedFt: 30,
    size: 'Medium',
    lore: 'Orcs trace their creation to Gruumsh, a powerful god who roamed the wide open spaces.',
    artworkKey: 'species-orc',
    features: [
      {
        id: 'orc-adrenaline-rush',
        name: 'Adrenaline Rush',
        summary: 'Take the Dash action as a Bonus Action and gain Temporary Hit Points.',
        description:
          'You can take the Dash action as a Bonus Action. When you do so, you gain Temporary Hit Points equal to your Proficiency Bonus.',
      },
    ],
    choices: [],
  },
];

function createMockRulesModel(overrides: Partial<IRulesModel> = {}): IRulesModel {
  return {
    getSpecies: vi.fn().mockResolvedValue(MOCK_SPECIES),
    getClasses: vi.fn().mockResolvedValue([]),
    getSpells: vi.fn().mockResolvedValue([]),
    getBackgrounds: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

describe('BuilderViewModel — Step I: Species Selection (MVVM + SOLID DIP)', () => {
  it('loadSpecies() fetches species via rulesModel.getSpecies() and populates speciesList', async () => {
    const rulesModel = createMockRulesModel();
    const vm = new BuilderViewModel(rulesModel);

    expect(vm.speciesList).toEqual([]);

    await vm.loadSpecies();

    expect(rulesModel.getSpecies).toHaveBeenCalledTimes(1);
    expect(vm.speciesList).toEqual(MOCK_SPECIES);
  });

  it('selectSpecies() sets selectedSpeciesId, exposes selectedSpecies, and resets speciesChoices when switching species', async () => {
    const rulesModel = createMockRulesModel();
    const vm = new BuilderViewModel(rulesModel);
    await vm.loadSpecies();

    vm.selectSpecies('elf');
    expect(vm.selectedSpeciesId).toBe('elf');
    expect(vm.selectedSpecies).toEqual(MOCK_SPECIES[1]);

    vm.setSpeciesChoice('elf-lineage', 'wood-elf');
    expect(vm.speciesChoices['elf-lineage']).toBe('wood-elf');

    // Switching to another species must reset previous speciesChoices
    vm.selectSpecies('human');
    expect(vm.selectedSpeciesId).toBe('human');
    expect(vm.selectedSpecies).toEqual(MOCK_SPECIES[0]);
    expect(vm.speciesChoices).toEqual({});
  });

  it('setSpeciesChoice(groupId, optionId) stores the chosen option under speciesChoices[groupId]', async () => {
    const rulesModel = createMockRulesModel();
    const vm = new BuilderViewModel(rulesModel);
    await vm.loadSpecies();

    vm.selectSpecies('human');
    vm.setSpeciesChoice('human-skill', 'perception');
    vm.setSpeciesChoice('human-origin-feat', 'alert');

    expect(vm.speciesChoices).toEqual({
      'human-skill': 'perception',
      'human-origin-feat': 'alert',
    });
  });

  it('canContinueFromSpecies is false until a species is selected and all required choice groups have a selection', async () => {
    const rulesModel = createMockRulesModel();
    const vm = new BuilderViewModel(rulesModel);
    await vm.loadSpecies();

    // No species selected yet
    expect(vm.canContinueFromSpecies).toBe(false);

    // Human has 2 required choice groups
    vm.selectSpecies('human');
    expect(vm.canContinueFromSpecies).toBe(false);

    // Only 1 of 2 choice groups answered
    vm.setSpeciesChoice('human-skill', 'perception');
    expect(vm.canContinueFromSpecies).toBe(false);

    // Both required choice groups answered
    vm.setSpeciesChoice('human-origin-feat', 'tough');
    expect(vm.canContinueFromSpecies).toBe(true);

    // Switching to a species with no required choices allows continuing immediately
    vm.selectSpecies('orc');
    expect(vm.speciesChoices).toEqual({});
    expect(vm.canContinueFromSpecies).toBe(true);

    // Switching to a species with required choices resets choices and disables continue again
    vm.selectSpecies('elf');
    expect(vm.speciesChoices).toEqual({});
    expect(vm.canContinueFromSpecies).toBe(false);

    vm.setSpeciesChoice('elf-lineage', 'high-elf');
    expect(vm.canContinueFromSpecies).toBe(true);
  });

  it('loadCharacterForEdit preserves prior draft, clears cleanly on exit, and does not loop on repeated failed edit loads', async () => {
    const rulesModel = createMockRulesModel();
    const rowanDetail: CharacterDetailDto = {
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
        backgroundChoices: { 'soldier-ability-bonus': ['str-2-con-1'] },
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
        hair: 'Brown',
        skin: 'Tan',
        eyes: 'Hazel',
        height: '5\'11"',
        age: '26',
        gender: 'Male',
        backstory: 'Garrison sentinel.',
      },
      equipment: [],
      spells: { knownSpellIds: ['bless'], preparedSpellIds: ['bless'] },
      creatures: [],
      liveState: {
        currentHp: 28,
        tempHp: 0,
        expendedHitDice: 0,
        deathSaves: { successes: 0, failures: 0 },
        expendedSpellSlots: {},
        expendedFeatures: {},
        savingThrowProficiencyOverrides: {},
        currency: { pp: 0, gp: 10, sp: 0, cp: 0 },
        creatureFavorites: {},
      },
      derived: {
        proficiencyBonus: 2,
        maxHp: 28,
        armorClass: 10,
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
      createdAt: '2026-12-12T10:00:00.000Z',
      updatedAt: '2026-12-12T10:00:00.000Z',
    };

    const getById = vi
      .fn()
      .mockRejectedValueOnce(new Error('Not found'))
      .mockResolvedValue(rowanDetail);
    const characterModel: ICharacterModel = {
      list: vi.fn(),
      getById,
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      patchLiveState: vi.fn(),
      applyRest: vi.fn(),
    };

    const vm = new BuilderViewModel(rulesModel, characterModel);
    await vm.loadSpecies();

    // Start an in-progress draft before entering edit mode
    vm.selectSpecies('elf');
    vm.setSpeciesChoice('elf-lineage', 'wood-elf');
    vm.setCharacterName('Draft Hero');

    // Failed edit load records error and does NOT re-request if called again for same ID
    await vm.loadCharacterForEdit('missing-id');
    expect(vm.error).toBe('Not found');
    expect(vm.editingCharacterId).toBeNull();
    await vm.loadCharacterForEdit('missing-id');
    expect(getById).toHaveBeenCalledTimes(1);

    // Clearing edit mode resets failure guard and error, keeping draft intact
    vm.clearEditingCharacter();
    expect(vm.error).toBeNull();
    expect(vm.selectedSpeciesId).toBe('elf');
    expect(vm.characterName).toBe('Draft Hero');

    // Successful edit load populates Rowan without losing prior draft backup
    await vm.loadCharacterForEdit(rowanDetail.id);
    expect(vm.editingCharacterId).toBe(rowanDetail.id);
    expect(vm.selectedSpeciesId).toBe('human');
    expect(vm.characterName).toBe('Rowan Halstead');
    expect(vm.previewLevel).toBe(3);

    // Exiting edit mode restores the prior draft cleanly
    vm.clearEditingCharacter();
    expect(vm.editingCharacterId).toBeNull();
    expect(vm.selectedSpeciesId).toBe('elf');
    expect(vm.speciesChoices).toEqual({ 'elf-lineage': 'wood-elf' });
    expect(vm.characterName).toBe('Draft Hero');
  });
});
