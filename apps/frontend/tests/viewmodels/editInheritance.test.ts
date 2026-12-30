import type {
  BackgroundDto,
  CharacterDetailDto,
  ClassDto,
  ItemDto,
  SpeciesDto,
  SpellDto,
} from '@magpies-hoard/domain';
import { describe, expect, it, vi } from 'vitest';
import type { IBuilderCharacterModel } from '../../src/models/characterModel.js';
import { DraftStorageModel, type StorageLike } from '../../src/models/draftStorageModel.js';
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

const MOCK_SPECIES: SpeciesDto[] = [
  {
    id: 'human',
    name: 'Human',
    source: 'srd-2024',
    speedFt: 30,
    size: 'Medium',
    lore: 'Adaptable folk.',
    artworkKey: 'species-human',
    features: [],
    choices: [
      {
        id: 'human-skill',
        label: 'Skillful Proficiency',
        count: 1,
        options: [{ id: 'perception', label: 'Perception', tooltip: 'Notice clues.' }],
      },
      {
        id: 'human-origin-feat',
        label: 'Versatile Origin Feat',
        count: 1,
        options: [{ id: 'tough', label: 'Tough', tooltip: '+2 HP per level.' }],
      },
    ],
  },
];

const MOCK_CLASSES: ClassDto[] = [
  {
    id: 'fighter',
    name: 'Fighter',
    source: 'srd-2024',
    hitDie: 10,
    keyStats: ['STR', 'DEX', 'CON'],
    savingThrowProficiencies: ['STR', 'CON'],
    spellcastingAbility: null,
    spellSlotRecovery: 'none',
    unarmoredDefenseAbility: null,
    lore: 'Master of arms.',
    artworkKey: 'class-fighter',
    features: [],
    subclasses: [],
    choices: [
      {
        id: 'fighter-fighting-style',
        label: 'Fighting Style',
        count: 1,
        options: [
          { id: 'defense', label: 'Defense', tooltip: '+1 AC.' },
          { id: 'dueling', label: 'Dueling', tooltip: '+2 damage.' },
        ],
      },
    ],
  },
  {
    id: 'paladin',
    name: 'Paladin',
    source: 'srd-2024',
    hitDie: 10,
    keyStats: ['STR', 'CON', 'CHA'],
    savingThrowProficiencies: ['WIS', 'CHA'],
    spellcastingAbility: 'CHA',
    spellSlotRecovery: 'long_rest',
    unarmoredDefenseAbility: null,
    lore: 'Oathbound defender.',
    artworkKey: 'class-paladin',
    features: [],
    subclasses: [],
    choices: [
      {
        id: 'paladin-skill',
        label: 'Class Skill Proficiency',
        count: 1,
        options: [{ id: 'persuasion', label: 'Persuasion', tooltip: 'Inspire allies.' }],
      },
    ],
  },
];

const MOCK_BACKGROUNDS: BackgroundDto[] = [
  {
    id: 'soldier',
    name: 'Soldier',
    source: 'srd-2024',
    originFeatName: 'Savage Attacker',
    originLore: 'Veteran of war.',
    features: [],
    abilityBonusOptions: ['STR', 'DEX', 'CON'],
    skillProficiencies: ['Athletics', 'Intimidation'],
    choices: [
      {
        id: 'soldier-ability-bonus',
        label: 'Ability Score Bonus',
        count: 1,
        options: [{ id: 'str-2-con-1', label: '+2 STR, +1 CON', tooltip: 'Frontline stats.' }],
      },
    ],
  },
];

const MOCK_SPELLS: SpellDto[] = [
  {
    id: 'bless',
    name: 'Bless',
    level: 1,
    school: 'Enchantment',
    castingTime: 'Action',
    range: '30 feet',
    duration: '1 minute',
    components: 'V, S, M',
    classIds: ['paladin'],
    description: 'Bless up to three allies.',
    source: 'srd-2024',
  },
  {
    id: 'shield-of-faith',
    name: 'Shield of Faith',
    level: 1,
    school: 'Abjuration',
    castingTime: 'Bonus Action',
    range: '60 feet',
    duration: '10 minutes',
    components: 'V, S, M',
    classIds: ['paladin'],
    description: 'Shimmering field grants +2 AC.',
    source: 'srd-2024',
  },
];

const MOCK_ITEMS: ItemDto[] = [
  { id: 'chain-mail', name: 'Chain Mail', category: 'armor', source: 'srd-2024', weightLb: 55 },
  { id: 'shield', name: 'Shield', category: 'shield', source: 'srd-2024', weightLb: 6 },
  { id: 'longsword', name: 'Longsword', category: 'weapon', source: 'srd-2024', weightLb: 3 },
  {
    id: 'explorers-pack',
    name: "Explorer's Pack",
    category: 'pack',
    source: 'srd-2024',
    weightLb: 59,
  },
  { id: 'healers-kit', name: "Healer's Kit", category: 'gear', source: 'srd-2024', weightLb: 3 },
  { id: 'rope-hempen', name: 'Hempen Rope', category: 'gear', source: 'srd-2024', weightLb: 10 },
];

function createMockRulesModel(): IRulesModel {
  return {
    getSpecies: vi.fn().mockResolvedValue(MOCK_SPECIES),
    getClasses: vi.fn().mockResolvedValue(MOCK_CLASSES),
    getSpells: vi.fn().mockResolvedValue(MOCK_SPELLS),
    getBackgrounds: vi.fn().mockResolvedValue(MOCK_BACKGROUNDS),
    getItems: vi.fn().mockResolvedValue(MOCK_ITEMS),
  };
}

function createSavedCharacterDetail(
  overrides: Partial<CharacterDetailDto> = {},
): CharacterDetailDto {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    userId: 'user-1',
    name: 'Ser Alaric',
    speciesId: 'human',
    classId: 'fighter',
    level: 4,
    backgroundId: 'soldier',
    choices: {
      speciesChoices: {
        'human-skill': ['perception'],
        'human-origin-feat': ['tough'],
      },
      classChoices: {
        'fighter-fighting-style': ['dueling'],
      },
      backgroundChoices: {
        'soldier-ability-bonus': ['str-2-con-1'],
      },
      subclassId: null,
    },
    abilityScores: {
      STR: { base: 15, bonus: 2, otherModifier: 1, overrideScore: null },
      DEX: { base: 12, bonus: 0, otherModifier: 0, overrideScore: null },
      CON: { base: 14, bonus: 1, otherModifier: 0, overrideScore: null },
      INT: { base: 8, bonus: 0, otherModifier: 0, overrideScore: null },
      WIS: { base: 13, bonus: 0, otherModifier: 0, overrideScore: null },
      CHA: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
    },
    story: {
      useAlignment: true,
      alignment: 'LG',
      hair: 'Black',
      skin: 'Fair',
      eyes: 'Grey',
      height: '6\'1"',
      age: '29',
      gender: 'Male',
      backstory: 'Sworn protector of the borderlands.',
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
        itemId: 'longsword',
        name: 'Longsword',
        quantity: 1,
        equipped: true,
        category: 'weapon',
        weightLb: 3,
      },
      {
        itemId: 'explorers-pack',
        name: "Explorer's Pack",
        quantity: 1,
        equipped: false,
        category: 'pack',
        weightLb: 59,
      },
      {
        itemId: 'healers-kit',
        name: "Healer's Kit",
        quantity: 1,
        equipped: false,
        category: 'gear',
        weightLb: 3,
      },
      {
        itemId: 'rope-hempen',
        name: 'Hempen Rope',
        quantity: 1,
        equipped: false,
        category: 'gear',
        weightLb: 10,
      },
    ],
    spells: {
      knownSpellIds: ['bless'],
      preparedSpellIds: ['shield-of-faith'],
    },
    liveState: {
      currentHp: 38,
      tempHp: 0,
      expendedHitDice: 0,
      deathSaves: { successes: 0, failures: 0 },
      expendedSpellSlots: {},
      expendedFeatures: {},
      savingThrowProficiencyOverrides: {},
      currency: { pp: 0, gp: 23, sp: 0, cp: 0 },
    },
    derived: {} as CharacterDetailDto['derived'],
    createdAt: '2026-12-14T00:00:00.000Z',
    updatedAt: '2026-12-14T00:00:00.000Z',
    ...overrides,
  };
}

describe('Character Inheritance & Edit Preselection (BuilderViewModel)', () => {
  it('buildCreatePayload() includes species/class/background choices, spells, and equipment', async () => {
    const rulesModel = createMockRulesModel();
    const vm = new BuilderViewModel(
      rulesModel,
      { create: vi.fn() },
      new DraftStorageModel(createMemoryStorage()),
    );
    await Promise.all([vm.loadSpecies(), vm.loadClasses(), vm.loadBackgrounds(), vm.loadItems()]);

    vm.selectSpecies('human');
    vm.setSpeciesChoice('human-skill', 'perception');
    vm.setSpeciesChoice('human-origin-feat', 'tough');
    vm.selectClass('fighter');
    vm.setClassChoice('fighter-fighting-style', 'dueling');
    vm.toggleSpell('bless');
    vm.selectBackground('soldier');
    vm.setBackgroundChoice('soldier-ability-bonus', 'str-2-con-1');
    vm.setCharacterName('Ser Alaric');
    vm.addCustomItem('rope-hempen');

    const payload = vm.buildCreatePayload();

    expect(payload.choices).toEqual({
      speciesChoices: {
        'human-skill': ['perception'],
        'human-origin-feat': ['tough'],
      },
      classChoices: {
        'fighter-fighting-style': ['dueling'],
      },
      backgroundChoices: {
        'soldier-ability-bonus': ['str-2-con-1'],
      },
      subclassId: null,
    });
    expect(payload.spells).toEqual({
      knownSpellIds: ['bless'],
      preparedSpellIds: ['bless'],
    });
    expect(payload.equipment?.map((e) => e.itemId)).toEqual(
      expect.arrayContaining([
        'chain-mail',
        'shield',
        'longsword',
        'explorers-pack',
        'healers-kit',
        'rope-hempen',
      ]),
    );
  });

  it('loadCharacterForEdit() hydrates choices, spells, abilities, equipment, and supporting catalogs', async () => {
    const saved = createSavedCharacterDetail();
    const rulesModel = createMockRulesModel();
    const characterModel: IBuilderCharacterModel = {
      create: vi.fn(),
      getById: vi.fn().mockResolvedValue(saved),
    };
    const vm = new BuilderViewModel(
      rulesModel,
      characterModel,
      new DraftStorageModel(createMemoryStorage()),
    );

    await vm.loadCharacterForEdit(saved.id);

    expect(vm.editingCharacterId).toBe(saved.id);
    expect(vm.selectedSpeciesId).toBe('human');
    expect(vm.speciesChoices).toEqual({
      'human-skill': 'perception',
      'human-origin-feat': 'tough',
    });
    expect(vm.selectedClassId).toBe('fighter');
    expect(vm.previewLevel).toBe(4);
    expect(vm.classChoices).toEqual({ 'fighter-fighting-style': 'dueling' });
    expect(vm.selectedSpellIds).toEqual(['bless', 'shield-of-faith']);
    expect(vm.selectedBackgroundId).toBe('soldier');
    expect(vm.backgroundChoices).toEqual({ 'soldier-ability-bonus': 'str-2-con-1' });
    expect(vm.abilityMode).toBe('point-buy');
    expect(vm.abilityScores.STR).toEqual({
      ability: 'STR',
      baseScore: 15,
      bonus: 2,
      otherModifier: 1,
      overrideScore: null,
    });
    expect(vm.classEquipmentOption).toBe('A');
    expect(vm.backgroundEquipmentOption).toBe('A');
    expect(vm.customInventoryItemIds).toEqual(['rope-hempen']);
    expect(vm.speciesList).toHaveLength(1);
    expect(vm.classList).toHaveLength(2);
    expect(vm.backgroundList).toHaveLength(1);
    expect(vm.itemList).toHaveLength(6);
    expect(vm.spellList).toHaveLength(2);
  });

  it('loadCharacterForEdit() detects Option B equipment and preserves localStorage creation draft while editing', async () => {
    const storage = createMemoryStorage();
    const draftModel = new DraftStorageModel(storage);
    const saved = createSavedCharacterDetail({
      equipment: [
        {
          itemId: 'rope-hempen',
          name: 'Hempen Rope',
          quantity: 1,
          equipped: false,
          category: 'gear',
          weightLb: 10,
        },
      ],
    });
    const characterModel: IBuilderCharacterModel = {
      create: vi.fn(),
      getById: vi.fn().mockResolvedValue(saved),
    };
    const vm = new BuilderViewModel(createMockRulesModel(), characterModel, draftModel);

    // Establish an existing new-character creation draft before entering edit mode
    vm.setCharacterName('Draft Hero');
    vm.incrementAbility('STR');
    vm.setClassEquipmentOption('B');

    await vm.loadCharacterForEdit(saved.id);
    expect(vm.classEquipmentOption).toBe('B');
    expect(vm.backgroundEquipmentOption).toBe('B');
    expect(vm.customInventoryItemIds).toEqual(['rope-hempen']);

    // Mutate inside edit mode — localStorage draft must NOT be overwritten
    vm.setCharacterName('Edited Alaric');
    expect(draftModel.load()?.builderState?.characterName).toBe('Draft Hero');

    // Exiting edit mode restores the full pre-edit creation draft (including abilities & equipment)
    vm.clearEditingCharacter();
    expect(vm.editingCharacterId).toBeNull();
    expect(vm.characterName).toBe('Draft Hero');
    expect(vm.abilityScores.STR.baseScore).toBe(9);
    expect(vm.classEquipmentOption).toBe('B');
  });

  it('preserves existing platinum currency on buildUpdateRequest() when equipment is not changed in edit mode', async () => {
    const saved = createSavedCharacterDetail({
      liveState: {
        currentHp: 38,
        tempHp: 0,
        expendedHitDice: 0,
        deathSaves: { successes: 0, failures: 0 },
        expendedSpellSlots: {},
        expendedFeatures: {},
        savingThrowProficiencyOverrides: {},
        currency: { pp: 9, gp: 23, sp: 4, cp: 2 },
      },
    });
    const characterModel: IBuilderCharacterModel = {
      create: vi.fn(),
      getById: vi.fn().mockResolvedValue(saved),
    };
    const vm = new BuilderViewModel(
      createMockRulesModel(),
      characterModel,
      new DraftStorageModel(createMemoryStorage()),
    );

    await vm.loadCharacterForEdit(saved.id);
    vm.setCharacterName('Ser Alaric the Wealthy');

    expect(vm.buildUpdateRequest().currency).toEqual({ pp: 9, gp: 23, sp: 4, cp: 2 });
  });
});
