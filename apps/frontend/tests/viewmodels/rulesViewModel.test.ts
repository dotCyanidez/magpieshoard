import { describe, expect, it, vi } from 'vitest';
import type {
  BackgroundDto,
  ClassDto,
  GlossaryEntryDto,
  ItemDto,
  SpeciesDto,
  SpellDto,
} from '@magpies-hoard/domain';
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
    duration: 'Concentration, up to 10 min',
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
    id: 'cond-grappled',
    name: 'Grappled',
    category: 'condition',
    subtitle: 'Condition · SRD 5.2',
    stats: [{ label: 'Speed', value: '0 ft' }],
    summary: 'Speed becomes 0.',
    description: 'Your Speed becomes 0.',
    source: 'srd-2024',
  },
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
];

function createRulesVm() {
  const rulesModel: IRulesModel = {
    getSpecies: vi.fn().mockResolvedValue(MOCK_SPECIES),
    getClasses: vi.fn().mockResolvedValue(MOCK_CLASSES),
    getBackgrounds: vi.fn().mockResolvedValue(MOCK_BACKGROUNDS),
    getSpells: vi.fn().mockResolvedValue(MOCK_SPELLS),
    getItems: vi.fn().mockResolvedValue(MOCK_ITEMS),
    getGlossary: vi.fn().mockResolvedValue(MOCK_GLOSSARY),
  };
  return { vm: new RulesViewModel(rulesModel), rulesModel };
}

describe('RulesViewModel (Archive Hub)', () => {
  it('loads the SRD 5.2 catalog and starts in Archive Hub mode', async () => {
    const { vm } = createRulesVm();
    await vm.loadCatalog();

    const snapshot = vm.getSnapshot();
    expect(snapshot.isLoaded).toBe(true);
    expect(snapshot.archiveMode).toBe('hub');

    const archive = vm.resolveArchiveCodex();
    expect(archive.categoryCards).toHaveLength(2);
    expect(archive.categoryCards.map((c) => c.title)).toEqual(['Rules', 'Official Content']);
    expect(archive.allEntries.some((e) => e.id === 'spell-shield-of-faith')).toBe(true);
    expect(archive.allEntries.some((e) => e.id === 'cond-grappled')).toBe(true);
    expect(archive.allEntries.some((e) => e.id === 'prop-thrown')).toBe(false);
  });

  it('opens an archive category or search and returns cleanly to Archive Hub', async () => {
    const { vm } = createRulesVm();
    await vm.loadCatalog();

    vm.openArchiveCategory('Spells', 'spell-shield-of-faith');
    expect(vm.getSnapshot().archiveMode).toBe('reader');
    expect(vm.getSnapshot().categoryFilter).toBe('Spells');
    expect(vm.getSnapshot().selectedEntryId).toBe('spell-shield-of-faith');

    vm.returnToArchiveHub();
    expect(vm.getSnapshot().archiveMode).toBe('hub');
    expect(vm.getSnapshot().selectedEntryId).toBeNull();

    vm.openArchiveSearch('Shield');
    expect(vm.getSnapshot().archiveMode).toBe('reader');
    expect(vm.getSnapshot().searchQuery).toBe('Shield');
  });
});
