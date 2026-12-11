import { describe, expect, it, vi } from 'vitest';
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
});
