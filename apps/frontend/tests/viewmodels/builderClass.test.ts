import { describe, expect, it, vi } from 'vitest';
import type { IRulesModel } from '../../src/models/rulesModel.js';
import { BuilderViewModel } from '../../src/viewmodels/builderViewModel.js';

const MOCK_CLASSES = [
  {
    id: 'paladin',
    name: 'Paladin',
    source: 'srd-2024' as const,
    hitDie: 10 as const,
    keyStats: ['STR', 'CON', 'CHA'] as const,
    savingThrowProficiencies: ['WIS', 'CHA'] as const,
    spellcastingAbility: 'CHA' as const,
    spellSlotRecovery: 'long_rest' as const,
    unarmoredDefenseAbility: null,
    lore: 'Paladins are united by their oaths to stand against the forces of annihilation and corruption.',
    artworkKey: 'class-paladin',
    features: [
      {
        id: 'paladin-lay-on-hands',
        name: 'Lay on Hands',
        summary: 'Restore Hit Points from a healing pool equal to 5 × Paladin level.',
        description: 'Your blessed touch can heal wounds with a pool of healing power.',
        levelRequired: 1,
        recharge: 'long_rest' as const,
        maxUses: 1,
      },
      {
        id: 'paladin-channel-divinity',
        name: 'Channel Divinity',
        summary: 'Channel divine energy directly from the Outer Planes.',
        description:
          'At level 3, you gain the ability to channel divine energy to fuel magical effects.',
        levelRequired: 3,
        recharge: 'short_rest' as const,
        maxUses: 2,
      },
    ],
    subclasses: [
      {
        id: 'oath-of-devotion',
        name: 'Oath of Devotion',
        unlockLevel: 3,
        summary: 'Uphold the loftiest ideals of justice and order.',
        features: [],
      },
    ],
    choices: [
      {
        id: 'paladin-skill',
        label: 'Class Skill Proficiency',
        count: 1,
        options: [
          {
            id: 'athletics',
            label: 'Athletics',
            tooltip: 'Climb, jump, swim, and grapple effectively.',
          },
          {
            id: 'persuasion',
            label: 'Persuasion',
            tooltip: 'Win over allies and negotiate with poise.',
          },
        ],
      },
      {
        id: 'paladin-weapon-mastery',
        label: 'Weapon Mastery',
        count: 1,
        options: [
          {
            id: 'longsword',
            label: 'Longsword (Sap)',
            tooltip: 'Give the target Disadvantage on its next attack roll.',
          },
          {
            id: 'warhammer',
            label: 'Warhammer (Push)',
            tooltip: 'Push a Large or smaller creature up to 10 feet away.',
          },
        ],
      },
    ],
  },
  {
    id: 'wizard',
    name: 'Wizard',
    source: 'srd-2024' as const,
    hitDie: 6 as const,
    keyStats: ['INT', 'CON', 'DEX'] as const,
    savingThrowProficiencies: ['INT', 'WIS'] as const,
    spellcastingAbility: 'INT' as const,
    spellSlotRecovery: 'long_rest' as const,
    unarmoredDefenseAbility: null,
    lore: 'Wizards are defined by their exhaustive study of magic’s inner workings.',
    artworkKey: 'class-wizard',
    features: [
      {
        id: 'wizard-arcane-recovery',
        name: 'Arcane Recovery',
        summary: 'Recover expended spell slots once per day during a Short Rest.',
        description:
          'You have learned to regain some of your magical energy by studying your spellbook.',
        levelRequired: 1,
        recharge: 'long_rest' as const,
        maxUses: 1,
      },
    ],
    subclasses: [
      {
        id: 'evoker',
        name: 'Evoker',
        unlockLevel: 3,
        summary: 'Shape elemental energy into potent spells.',
        features: [],
      },
    ],
    choices: [],
  },
];

const MOCK_WIZARD_SPELLS = [
  {
    id: 'fire-bolt',
    name: 'Fire Bolt',
    level: 0,
    school: 'Evocation',
    castingTime: 'Action',
    range: '120 feet',
    duration: 'Instantaneous',
    components: 'V, S',
    classIds: ['wizard', 'sorcerer'],
    description: 'You hurl a mote of fire at a creature or an object within range.',
    source: 'srd-2024' as const,
  },
  {
    id: 'magic-missile',
    name: 'Magic Missile',
    level: 1,
    school: 'Evocation',
    castingTime: 'Action',
    range: '120 feet',
    duration: 'Instantaneous',
    components: 'V, S',
    classIds: ['wizard', 'sorcerer'],
    description: 'You create three glowing darts of magical force that hit unerringly.',
    source: 'srd-2024' as const,
  },
];

function createMockRulesModel(overrides: Partial<IRulesModel> = {}): IRulesModel {
  return {
    getSpecies: vi.fn().mockResolvedValue([]),
    getClasses: vi.fn().mockResolvedValue(MOCK_CLASSES),
    getSpells: vi.fn().mockResolvedValue(MOCK_WIZARD_SPELLS),
    ...overrides,
  } as IRulesModel;
}

describe('BuilderViewModel — Step II: Class Selection, Spells & Level Preview', () => {
  it('loadClasses() populates classList and loadSpells(classId) populates spellList', async () => {
    const rulesModel = createMockRulesModel();
    const vm = new BuilderViewModel(rulesModel);

    await vm.loadClasses();
    expect(rulesModel.getClasses).toHaveBeenCalledTimes(1);
    expect(vm.classList).toEqual(MOCK_CLASSES);

    await vm.loadSpells('wizard');
    expect(rulesModel.getSpells).toHaveBeenCalledWith('wizard');
    expect(vm.spellList).toEqual(MOCK_WIZARD_SPELLS);
  });

  it('selectClass() sets selectedClassId, exposes selectedClass, and resets classChoices and selectedSpellIds on switch', async () => {
    const rulesModel = createMockRulesModel();
    const vm = new BuilderViewModel(rulesModel);
    await vm.loadClasses();

    vm.selectClass('paladin');
    expect(vm.selectedClassId).toBe('paladin');
    expect(vm.selectedClass).toEqual(MOCK_CLASSES[0]);

    vm.setClassChoice('paladin-skill', 'athletics');
    vm.selectedSpellIds = ['bless'];
    expect(vm.classChoices['paladin-skill']).toBe('athletics');
    expect(vm.selectedSpellIds).toEqual(['bless']);

    vm.selectClass('wizard');
    expect(vm.selectedClassId).toBe('wizard');
    expect(vm.selectedClass).toEqual(MOCK_CLASSES[1]);
    expect(vm.classChoices).toEqual({});
    expect(vm.selectedSpellIds).toEqual([]);
  });

  it('setPreviewLevel() updates previewLevel and clamps it to 1..20', () => {
    const rulesModel = createMockRulesModel();
    const vm = new BuilderViewModel(rulesModel);

    expect(vm.previewLevel).toBe(1);

    vm.setPreviewLevel(5);
    expect(vm.previewLevel).toBe(5);

    vm.setPreviewLevel(0);
    expect(vm.previewLevel).toBe(1);

    vm.setPreviewLevel(-4);
    expect(vm.previewLevel).toBe(1);

    vm.setPreviewLevel(25);
    expect(vm.previewLevel).toBe(20);
  });

  it('setClassChoice() stores choices and canContinueFromClass becomes true once all required choices are selected', async () => {
    const rulesModel = createMockRulesModel();
    const vm = new BuilderViewModel(rulesModel);
    await vm.loadClasses();

    expect(vm.canContinueFromClass).toBe(false);

    vm.selectClass('paladin');
    expect(vm.canContinueFromClass).toBe(false);

    vm.setClassChoice('paladin-skill', 'persuasion');
    expect(vm.classChoices['paladin-skill']).toBe('persuasion');
    expect(vm.canContinueFromClass).toBe(false);

    vm.setClassChoice('paladin-weapon-mastery', 'longsword');
    expect(vm.classChoices['paladin-weapon-mastery']).toBe('longsword');
    expect(vm.canContinueFromClass).toBe(true);

    // Switching to a class with no required choices enables continue immediately
    vm.selectClass('wizard');
    expect(vm.classChoices).toEqual({});
    expect(vm.canContinueFromClass).toBe(true);
  });
});
