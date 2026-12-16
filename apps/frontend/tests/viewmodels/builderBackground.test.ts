import { describe, expect, it, vi } from 'vitest';
import type { IRulesModel } from '../../src/models/rulesModel.js';
import { BuilderViewModel } from '../../src/viewmodels/builderViewModel.js';

const MOCK_BACKGROUNDS = [
  {
    id: 'soldier',
    name: 'Soldier',
    source: 'srd-2024' as const,
    originFeatName: 'Savage Attacker',
    originLore:
      'You began training for war as soon as you reached adulthood and carry little memory of life before taking up arms.',
    features: [
      {
        id: 'soldier-savage-attacker',
        name: 'Savage Attacker',
        summary: 'Roll weapon damage dice twice once per turn and use either total.',
        description:
          'You have trained to deal particularly damaging strikes. Once per turn when you hit a target with a weapon, you can roll the weapon’s damage dice twice and use either roll against the target.',
      },
    ],
    abilityBonusOptions: ['STR', 'DEX', 'CON'] as const,
    skillProficiencies: ['Athletics', 'Intimidation'],
    choices: [
      {
        id: 'soldier-ability-bonus',
        label: 'Ability Score Increase',
        count: 1,
        options: [
          {
            id: 'str-2-con-1',
            label: '+2 STR, +1 CON',
            tooltip: 'Boosts melee attack power and Hit Points.',
          },
          {
            id: 'str-1-dex-1-con-1',
            label: '+1 STR, +1 DEX, +1 CON',
            tooltip: 'Balanced physical resilience across all three soldier stats.',
          },
        ],
      },
      {
        id: 'soldier-equipment',
        label: 'Starting Equipment Package',
        count: 1,
        options: [
          {
            id: 'soldier-kit',
            label: 'Spear, Shortbow, Gaming Set & 14 GP',
            tooltip: 'Standard garrison gear for frontline duty.',
          },
          {
            id: 'soldier-gold',
            label: '50 GP',
            tooltip: 'Buy your own starting gear at the market.',
          },
        ],
      },
    ],
  },
  {
    id: 'acolyte',
    name: 'Acolyte',
    source: 'srd-2024' as const,
    originFeatName: 'Magic Initiate (Cleric)',
    originLore:
      'You devoted yourself to service in a temple, either nestled in a town or secluded in a sacred grove.',
    features: [
      {
        id: 'acolyte-magic-initiate',
        name: 'Magic Initiate (Cleric)',
        summary: 'Learn two Cleric cantrips and one level 1 Cleric spell.',
        description:
          'You channel divine blessings learned during your years of temple study and devotion.',
      },
    ],
    abilityBonusOptions: ['INT', 'WIS', 'CHA'] as const,
    skillProficiencies: ['Insight', 'Religion'],
    choices: [],
  },
];

function createMockRulesModel(overrides: Partial<IRulesModel> = {}): IRulesModel {
  return {
    getSpecies: vi.fn().mockResolvedValue([]),
    getClasses: vi.fn().mockResolvedValue([]),
    getSpells: vi.fn().mockResolvedValue([]),
    getBackgrounds: vi.fn().mockResolvedValue(MOCK_BACKGROUNDS),
    ...overrides,
  } as IRulesModel;
}

describe('BuilderViewModel — Step III: Background, Character Name & Your Story', () => {
  it('loadBackgrounds() populates backgroundList', async () => {
    const rulesModel = createMockRulesModel();
    const vm = new BuilderViewModel(rulesModel);

    await vm.loadBackgrounds();

    expect(rulesModel.getBackgrounds).toHaveBeenCalledTimes(1);
    expect(vm.backgroundList).toEqual(MOCK_BACKGROUNDS);
  });

  it('selectBackground() sets selectedBackgroundId, exposes selectedBackground, and resets backgroundChoices on switch', async () => {
    const rulesModel = createMockRulesModel();
    const vm = new BuilderViewModel(rulesModel);
    await vm.loadBackgrounds();

    vm.selectBackground('soldier');
    expect(vm.selectedBackgroundId).toBe('soldier');
    expect(vm.selectedBackground).toEqual(MOCK_BACKGROUNDS[0]);

    vm.setBackgroundChoice('soldier-ability-bonus', 'str-2-con-1');
    expect(vm.backgroundChoices['soldier-ability-bonus']).toBe('str-2-con-1');

    vm.selectBackground('acolyte');
    expect(vm.selectedBackgroundId).toBe('acolyte');
    expect(vm.selectedBackground).toEqual(MOCK_BACKGROUNDS[1]);
    expect(vm.backgroundChoices).toEqual({});
  });

  it('defaults story.useAlignment to false and story.alignment to null, and resets alignment when disabled', () => {
    const rulesModel = createMockRulesModel();
    const vm = new BuilderViewModel(rulesModel);

    expect(vm.story.useAlignment).toBe(false);
    expect(vm.story.alignment).toBeNull();

    vm.setUseAlignment(true);
    expect(vm.story.useAlignment).toBe(true);

    vm.setAlignment('NG');
    expect(vm.story.alignment).toBe('NG');

    vm.setUseAlignment(false);
    expect(vm.story.useAlignment).toBe(false);
    expect(vm.story.alignment).toBeNull();
  });

  it('setCharacterName(), updateAppearance(), and setBackstory() update state cleanly', () => {
    const rulesModel = createMockRulesModel();
    const vm = new BuilderViewModel(rulesModel);

    vm.setCharacterName('Rowan Halstead');
    expect(vm.characterName).toBe('Rowan Halstead');

    vm.updateAppearance({ hair: 'Brown', eyes: 'Hazel' });
    expect(vm.story.hair).toBe('Brown');
    expect(vm.story.eyes).toBe('Hazel');

    vm.setBackstory('Former garrison sentinel.');
    expect(vm.story.backstory).toBe('Former garrison sentinel.');
  });

  it('canContinueFromBackground requires a selected background, non-empty trimmed characterName, and all required background choices', async () => {
    const rulesModel = createMockRulesModel();
    const vm = new BuilderViewModel(rulesModel);
    await vm.loadBackgrounds();

    expect(vm.canContinueFromBackground).toBe(false);

    vm.selectBackground('soldier');
    expect(vm.canContinueFromBackground).toBe(false);

    // Whitespace-only name is not valid
    vm.setCharacterName('   ');
    vm.setBackgroundChoice('soldier-ability-bonus', 'str-2-con-1');
    vm.setBackgroundChoice('soldier-equipment', 'soldier-kit');
    expect(vm.canContinueFromBackground).toBe(false);

    // Valid name + all required choices enables continue
    vm.setCharacterName('Rowan Halstead');
    expect(vm.canContinueFromBackground).toBe(true);

    // Switching to a background with no required choices keeps continue enabled when name is set
    vm.selectBackground('acolyte');
    expect(vm.backgroundChoices).toEqual({});
    expect(vm.canContinueFromBackground).toBe(true);

    // Clearing name disables continue again
    vm.setCharacterName('');
    expect(vm.canContinueFromBackground).toBe(false);
  });
});
