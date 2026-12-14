import { describe, expect, it, vi } from 'vitest';
import type {
  BackgroundDto,
  CharacterDetailDto,
  ClassDto,
  GlossaryEntryDto,
  ItemDto,
  SpeciesDto,
  SpellDto,
} from '@magpies-hoard/domain';
import type { ICharacterModel } from '../../src/models/characterModel.js';
import type { IRulesModel } from '../../src/models/rulesModel.js';
import { RulesViewModel } from '../../src/viewmodels/rulesViewModel.js';

const MOCK_SPECIES: SpeciesDto[] = [
  {
    id: 'human',
    name: 'Human',
    source: 'srd-2024',
    speedFt: 30,
    size: 'Medium',
    lore: 'Adaptable folk.',
    artworkKey: 'species-human',
    languages: ['Common'],
    features: [
      {
        id: 'human-resourceful',
        name: 'Resourceful',
        summary: 'Heroic Inspiration on Long Rest.',
        description: 'Gain Heroic Inspiration after a Long Rest.',
      },
    ],
    choices: [],
  },
];

const MOCK_CLASSES: ClassDto[] = [
  {
    id: 'paladin',
    name: 'Paladin',
    source: 'srd-2024',
    hitDie: 10,
    keyStats: ['STR', 'CON', 'CHA'],
    savingThrowProficiencies: ['WIS', 'CHA'],
    weaponProficiencies: ['Simple Weapons', 'Martial Weapons'],
    armorTraining: ['Heavy Armor', 'Shields'],
    spellcastingAbility: 'CHA',
    spellSlotRecovery: 'long_rest',
    spellcastingProgression: 'half',
    unarmoredDefenseAbility: null,
    lore: 'Oathbound warrior.',
    artworkKey: 'class-paladin',
    features: [
      {
        id: 'paladin-smite',
        name: "Paladin's Smite",
        summary: 'Radiant damage.',
        description: 'Deal extra Radiant damage.',
        levelRequired: 2,
      },
    ],
    subclasses: [],
    choices: [],
  },
];

const MOCK_BACKGROUNDS: BackgroundDto[] = [
  {
    id: 'soldier',
    name: 'Soldier',
    source: 'srd-2024',
    originFeatName: 'Savage Attacker',
    originLore: 'Veteran.',
    features: [],
    abilityBonusOptions: ['STR', 'DEX', 'CON'],
    skillProficiencies: ['athletics'],
    choices: [],
  },
];

const MOCK_SPELLS: SpellDto[] = [
  {
    id: 'shield-of-faith',
    name: 'Shield of Faith',
    level: 1,
    school: 'Abjuration',
    castingTime: '1 Bonus Action',
    range: '60 feet',
    duration: 'Concentration, 10 min',
    components: 'V, S, M',
    classIds: ['paladin'],
    description: 'Grant +2 AC.',
    source: 'srd-2024',
  },
];

const MOCK_ITEMS: ItemDto[] = [
  {
    id: 'javelin',
    name: 'Javelin',
    category: 'weapon',
    source: 'srd-2024',
    weightLb: 2,
    damageType: 'Piercing',
    weaponCategory: 'simple',
    weaponProperties: ['Thrown'],
    rangeDisplay: '30/120 ft',
  },
];

const MOCK_GLOSSARY: GlossaryEntryDto[] = [
  {
    id: 'prop-thrown',
    name: 'Thrown',
    category: 'property',
    subtitle: 'Weapon Property',
    stats: [{ label: 'Carry / Lift', value: 'STR × 15 / 30 lb' }],
    summary: 'Throw melee weapons.',
    description: 'Uses melee ability modifier.',
    source: 'srd-2024',
  },
  {
    id: 'damage-piercing',
    name: 'Piercing',
    category: 'damage',
    subtitle: 'Damage Type',
    stats: [{ label: 'Category', value: 'Physical' }],
    summary: 'Puncturing strikes.',
    description: 'Impaling attacks.',
    source: 'srd-2024',
  },
];

const MOCK_CHARACTER: CharacterDetailDto = {
  id: 'char-rowan',
  userId: 'user-1',
  name: 'Rowan Halstead',
  speciesId: 'human',
  classId: 'paladin',
  level: 5,
  backgroundId: 'soldier',
  choices: { speciesChoices: {}, classChoices: {}, backgroundChoices: {} },
  abilityScores: {
    STR: { base: 15, bonus: 1, otherModifier: 0, overrideScore: null },
    DEX: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
    CON: { base: 14, bonus: 0, otherModifier: 0, overrideScore: null },
    INT: { base: 8, bonus: 0, otherModifier: 0, overrideScore: null },
    WIS: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
    CHA: { base: 14, bonus: 2, otherModifier: 0, overrideScore: null },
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
  equipment: [
    {
      itemId: 'javelin',
      name: 'Javelin',
      quantity: 4,
      equipped: true,
      category: 'weapon',
      weightLb: 2,
    },
  ],
  spells: { knownSpellIds: ['shield-of-faith'], preparedSpellIds: ['shield-of-faith'] },
  liveState: {
    currentHp: 44,
    tempHp: 0,
    expendedHitDice: 0,
    deathSaves: { successes: 0, failures: 0 },
    expendedSpellSlots: {},
    expendedFeatures: {},
    savingThrowProficiencyOverrides: {},
    currency: { gp: 10, sp: 0, cp: 0 },
  },
  derived: {
    proficiencyBonus: 3,
    maxHp: 44,
    armorClass: 18,
    initiative: 0,
    speedFt: 30,
    totalWeightLb: 8,
    abilities: {
      STR: { totalScore: 16, modifier: 3 },
      DEX: { totalScore: 10, modifier: 0 },
      CON: { totalScore: 14, modifier: 2 },
      INT: { totalScore: 8, modifier: -1 },
      WIS: { totalScore: 10, modifier: 0 },
      CHA: { totalScore: 16, modifier: 3 },
    },
    savingThrows: {
      STR: { bonus: 3, proficient: false },
      DEX: { bonus: 0, proficient: false },
      CON: { bonus: 2, proficient: false },
      INT: { bonus: -1, proficient: false },
      WIS: { bonus: 3, proficient: true },
      CHA: { bonus: 6, proficient: true },
    },
    skills: {
      acrobatics: { bonus: 0, proficient: false, expertise: false, ability: 'DEX' },
      animal_handling: { bonus: 0, proficient: false, expertise: false, ability: 'WIS' },
      arcana: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
      athletics: { bonus: 6, proficient: true, expertise: false, ability: 'STR' },
      deception: { bonus: 3, proficient: false, expertise: false, ability: 'CHA' },
      history: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
      insight: { bonus: 0, proficient: false, expertise: false, ability: 'WIS' },
      intimidation: { bonus: 3, proficient: false, expertise: false, ability: 'CHA' },
      investigation: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
      medicine: { bonus: 0, proficient: false, expertise: false, ability: 'WIS' },
      nature: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
      perception: { bonus: 0, proficient: false, expertise: false, ability: 'WIS' },
      performance: { bonus: 3, proficient: false, expertise: false, ability: 'CHA' },
      persuasion: { bonus: 3, proficient: false, expertise: false, ability: 'CHA' },
      religion: { bonus: -1, proficient: false, expertise: false, ability: 'INT' },
      sleight_of_hand: { bonus: 0, proficient: false, expertise: false, ability: 'DEX' },
      stealth: { bonus: 0, proficient: false, expertise: false, ability: 'DEX' },
      survival: { bonus: 0, proficient: false, expertise: false, ability: 'WIS' },
    },
    passiveSenses: { perception: 10, investigation: 9, insight: 10 },
    spellSaveDc: 14,
    spellAttackBonus: 6,
    spellSlotsMax: { '1': 4, '2': 2 },
  },
  createdAt: '2026-12-14T00:00:00.000Z',
  updatedAt: '2026-12-14T00:00:00.000Z',
};

function createRulesVm() {
  const rulesModel: IRulesModel = {
    getSpecies: vi.fn().mockResolvedValue(MOCK_SPECIES),
    getClasses: vi.fn().mockResolvedValue(MOCK_CLASSES),
    getBackgrounds: vi.fn().mockResolvedValue(MOCK_BACKGROUNDS),
    getSpells: vi.fn().mockResolvedValue(MOCK_SPELLS),
    getItems: vi.fn().mockResolvedValue(MOCK_ITEMS),
    getGlossary: vi.fn().mockResolvedValue(MOCK_GLOSSARY),
  };
  const characterModel: Pick<ICharacterModel, 'getById'> = {
    getById: vi.fn().mockResolvedValue(MOCK_CHARACTER),
  };
  return { vm: new RulesViewModel(rulesModel, characterModel), rulesModel, characterModel };
}

describe('RulesViewModel', () => {
  it('loads the SRD 5.2 catalog and resolves character rules for Live View', async () => {
    const { vm } = createRulesVm();
    await vm.loadCatalog();
    await vm.selectCharacter('char-rowan');

    const snapshot = vm.getSnapshot();
    expect(snapshot.isLoaded).toBe(true);
    expect(snapshot.activeCharacter?.name).toBe('Rowan Halstead');

    const resolved = vm.resolveLiveCharacterCodex(snapshot.activeCharacter);
    expect(resolved).not.toBeNull();
    expect(resolved!.proficiencyChips.map((c) => c.label)).toContain('Simple Weapons');
    expect(resolved!.codexEntries.map((e) => e.id)).toContain('spell-shield-of-faith');
    expect(resolved!.codexEntries.map((e) => e.id)).not.toContain('prop-thrown');
    expect(resolved!.codexEntries.map((e) => e.id)).not.toContain('damage-piercing');
    expect(resolved!.codexEntries.map((e) => e.id)).not.toContain('prof-simple-weapons');
  });

  it('switches lenses and manages Archive Hub to Archive Codex navigation cleanly', async () => {
    const { vm } = createRulesVm();
    await vm.loadCatalog();

    vm.setLens('archive');
    expect(vm.getSnapshot().activeLens).toBe('archive');
    expect(vm.getSnapshot().archiveMode).toBe('hub');

    vm.openArchiveCategory('Spells', 'spell-shield-of-faith');
    expect(vm.getSnapshot().archiveMode).toBe('codex');
    expect(vm.getSnapshot().categoryFilter).toBe('Spells');
    expect(vm.getSnapshot().selectedEntryId).toBe('spell-shield-of-faith');

    vm.returnToArchiveHub();
    expect(vm.getSnapshot().archiveMode).toBe('hub');
    expect(vm.getSnapshot().selectedEntryId).toBeNull();
  });
});
