import { describe, expect, it } from 'vitest';
import { RulesCodexResolver, type RulesCatalogBundle } from '../src/index.js';

function createTestCatalog(): RulesCatalogBundle {
  return {
    species: [
      {
        id: 'human',
        name: 'Human',
        source: 'srd-2024',
        speedFt: 30,
        size: 'Medium',
        lore: 'Versatile mortals.',
        artworkKey: 'species-human',
        languages: ['Common'],
        features: [
          {
            id: 'human-resourceful',
            name: 'Resourceful',
            summary: 'Gain Heroic Inspiration after a Long Rest.',
            description: 'You gain Heroic Inspiration whenever you finish a Long Rest.',
          },
        ],
        choices: [],
      },
      {
        id: 'gnome',
        name: 'Gnome',
        source: 'srd-2024',
        speedFt: 30,
        size: 'Small',
        lore: 'Clever folk.',
        artworkKey: null,
        features: [],
        choices: [],
      },
    ],
    classes: [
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
        lore: 'Oathbound champions.',
        artworkKey: 'class-paladin',
        features: [
          {
            id: 'paladin-lay-on-hands',
            name: 'Lay on Hands',
            summary: 'Healing pool.',
            description: 'Restore Hit Points from your healing pool.',
          },
        ],
        subclasses: [],
        choices: [],
      },
      {
        id: 'fighter',
        name: 'Fighter',
        source: 'srd-2024',
        hitDie: 10,
        keyStats: ['STR', 'CON'],
        savingThrowProficiencies: ['STR', 'CON'],
        spellcastingAbility: null,
        spellSlotRecovery: 'none',
        unarmoredDefenseAbility: null,
        lore: 'Masters of martial combat.',
        artworkKey: 'class-fighter',
        features: [
          {
            id: 'fighter-second-wind',
            name: 'Second Wind',
            summary: 'Regain HP as a Bonus Action.',
            description: 'Draw on stamina to regain Hit Points.',
            levelRequired: 1,
          },
        ],
        subclasses: [],
        choices: [],
      },
    ],
    backgrounds: [
      {
        id: 'soldier',
        name: 'Soldier',
        source: 'srd-2024',
        originFeatName: 'Savage Attacker',
        originLore: 'Trained in battle.',
        features: [
          {
            id: 'feat-savage-attacker',
            name: 'Savage Attacker',
            summary: 'Reroll weapon damage dice once per turn.',
            description: 'Once per turn when you hit with a weapon, roll damage twice.',
          },
        ],
        abilityBonusOptions: ['STR', 'DEX', 'CON'],
        skillProficiencies: ['athletics', 'intimidation'],
        choices: [],
      },
    ],
    spells: [
      {
        id: 'shield-of-faith',
        name: 'Shield of Faith',
        level: 1,
        school: 'Abjuration',
        castingTime: '1 Bonus Action',
        range: '60 feet',
        duration: 'Concentration, up to 10 minutes',
        components: 'V, S, M',
        classIds: ['paladin', 'cleric'],
        description: 'Grant +2 AC to a creature within range.',
        source: 'srd-2024',
      },
      {
        id: 'light',
        name: 'Light',
        level: 0,
        school: 'Evocation',
        castingTime: '1 Action',
        range: 'Touch',
        duration: '1 hour',
        components: 'V, M',
        classIds: ['wizard'],
        description: 'Shed bright light from a touched object.',
        source: 'srd-2024',
      },
    ],
    items: [
      {
        id: 'longsword',
        name: 'Longsword',
        category: 'weapon',
        source: 'srd-2024',
        weightLb: 3,
        damageDice: '1d8',
        damageType: 'Slashing',
        mastery: 'Sap',
        weaponCategory: 'martial',
        weaponProperties: ['Versatile'],
      },
      {
        id: 'javelin',
        name: 'Javelin',
        category: 'weapon',
        source: 'srd-2024',
        weightLb: 2,
        damageDice: '1d6',
        damageType: 'Piercing',
        properties: { mastery: 'Slow' },
        weaponProperties: ['Thrown'],
        rangeDisplay: '30/120 ft',
      },
      {
        id: 'club',
        name: 'Club',
        category: 'weapon',
        source: 'srd-2024',
        weightLb: 2,
      },
      {
        id: 'greatsword',
        name: 'Greatsword',
        category: 'weapon',
        source: 'srd-2024',
        weightLb: 6,
      },
    ],
    glossary: [
      {
        id: 'prop-thrown',
        name: 'Thrown',
        category: 'property',
        subtitle: 'Weapon Property',
        stats: [{ label: 'Scales With', value: 'Strength' }],
        summary: 'Throw melee weapons.',
        description: 'Throw a weapon using your melee ability modifier.',
        source: 'srd-2024',
      },
      {
        id: 'mastery-sap',
        name: 'Sap',
        category: 'mastery',
        subtitle: 'Weapon Mastery',
        stats: [{ label: 'Effect', value: 'Disadvantage' }],
        summary: 'Impose Disadvantage.',
        description: 'Target has Disadvantage on its next attack roll.',
        source: 'srd-2024',
      },
      {
        id: 'damage-slashing',
        name: 'Slashing',
        category: 'damage',
        subtitle: 'Damage Type',
        stats: [{ label: 'Category', value: 'Physical' }],
        summary: 'Cutting wounds.',
        description: 'Slicing damage from blades.',
        source: 'srd-2024',
      },
      {
        id: 'cond-grappled',
        name: 'Grappled',
        category: 'condition',
        subtitle: 'Condition',
        stats: [{ label: 'Speed', value: '0 ft' }],
        summary: 'Speed is 0.',
        description: 'Your Speed becomes 0.',
        collapsibles: [
          {
            title: 'Escaping',
            summary: 'Action to break free',
            content: 'Athletics or Acrobatics.',
          },
        ],
        relatedTerms: ['skill-athletics'],
        source: 'srd-2024',
      },
      {
        id: 'rule-long-rest',
        name: 'Long Rest',
        category: 'rule',
        subtitle: 'Resting',
        stats: [{ label: 'Duration', value: '8 Hours' }],
        summary: 'Full recovery.',
        description: 'Regain all HP and spell slots.',
        source: 'srd-2024',
      },
      {
        id: 'skill-athletics',
        name: 'Athletics',
        category: 'skill',
        subtitle: 'Strength Skill',
        stats: [{ label: 'Scales With', value: 'Strength' }],
        summary: 'Climb, swim, jump.',
        description: 'Physical power checks.',
        source: 'srd-2024',
      },
    ],
  };
}

describe('RulesCodexResolver (Archive Hub)', () => {
  const resolver = new RulesCodexResolver();

  it('resolves Archive Hub with 2 top-level category cards (Rules & Official Content) and excludes property/mastery/damage entries', () => {
    const archive = resolver.resolveArchive(createTestCatalog());

    expect(archive.categoryCards).toHaveLength(2);
    expect(archive.categoryCards.map((c) => c.title)).toEqual(['Rules', 'Official Content']);
    expect(archive.allEntries.some((e) => e.id === 'cond-grappled')).toBe(true);
    expect(archive.allEntries.some((e) => e.id === 'rule-long-rest')).toBe(true);
    expect(archive.allEntries.some((e) => e.id === 'skill-athletics')).toBe(true);
    expect(archive.allEntries.some((e) => e.id === 'class-paladin')).toBe(true);
    expect(archive.allEntries.some((e) => e.id === 'class-fighter')).toBe(true);
    expect(archive.allEntries.some((e) => e.id === 'species-human')).toBe(true);
    expect(archive.allEntries.some((e) => e.id === 'species-gnome')).toBe(true);
    expect(archive.allEntries.some((e) => e.id === 'bg-soldier')).toBe(true);
    expect(archive.allEntries.some((e) => e.id === 'prop-thrown')).toBe(false);
    expect(archive.allEntries.some((e) => e.id === 'mastery-sap')).toBe(false);
    expect(archive.allEntries.some((e) => e.id === 'damage-slashing')).toBe(false);

    // Full Level 1-20 progression table generated on classes
    const paladin = archive.allEntries.find((e) => e.id === 'class-paladin');
    expect(paladin?.category).toBe('Classes & Subclasses');
    expect(paladin?.levelTable?.rows).toHaveLength(20);
    expect(paladin?.levelTable?.columns).toContain('1st');
  });

  it('detects related terms on concentration spells and omits them when none apply', () => {
    const archive = resolver.resolveArchive(createTestCatalog());

    const shield = archive.allEntries.find((e) => e.id === 'spell-shield-of-faith');
    expect(shield?.tag).toBe('Lv 1');
    expect(shield?.relatedTerms).toContain('rule-concentration');

    const light = archive.allEntries.find((e) => e.id === 'spell-light');
    expect(light?.tag).toBe('Cantrip');
    expect(light?.relatedTerms).toBeUndefined();
  });

  it('builds Simple and Martial weapon tables with properties and zero damage dice rolls', () => {
    const archive = resolver.resolveArchive(createTestCatalog());

    const simple = archive.allEntries.find((e) => e.id === 'prof-simple-weapons');
    expect(simple?.weaponRows?.map((r) => r.name)).toEqual(['Javelin', 'Club']);
    expect(simple?.weaponRows?.[0]?.properties.map((p) => p.label)).toEqual([
      'Thrown (30/120 ft)',
      'Slow (Mastery)',
    ]);
    expect(simple?.weaponRows?.[1]?.damageType).toBe('Physical');

    const martial = archive.allEntries.find((e) => e.id === 'prof-martial-weapons');
    expect(martial?.weaponRows?.map((r) => r.name)).toEqual(['Longsword', 'Greatsword']);
    expect(martial?.weaponRows?.[0]?.properties.map((p) => p.label)).toEqual([
      'Versatile',
      'Sap (Mastery)',
    ]);

    const serialized = JSON.stringify([simple?.weaponRows, martial?.weaponRows]);
    expect(serialized).not.toMatch(/1d4|1d6|1d8|2d6/);
  });

  it('handles empty catalogs gracefully', () => {
    const emptyArchive = resolver.resolveArchive({
      species: [],
      classes: [],
      backgrounds: [],
      spells: [],
      items: [],
      glossary: [],
    });

    expect(emptyArchive.categoryCards).toHaveLength(2);
    expect(emptyArchive.categoryCards.find((c) => c.id === 'arch-rules')?.firstEntryId).toBeNull();
  });
});
