import { describe, expect, it } from 'vitest';
import {
  RulesCodexResolver,
  type CharacterRulesContextInput,
  type RulesCatalogBundle,
} from '../src/index.js';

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
        armorTraining: ['Light Armor', 'Medium Armor', 'Heavy Armor', 'Shields'],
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
            levelRequired: 1,
            recharge: 'long_rest',
            maxUses: 1,
          },
          {
            id: 'paladin-divine-smite',
            name: "Paladin's Smite",
            summary: 'Deal extra Radiant damage.',
            description: 'Channel Radiant damage into your melee hit.',
            levelRequired: 2,
          },
          {
            id: 'paladin-extra-attack',
            name: 'Extra Attack',
            summary: 'Attack twice.',
            description: 'Attack twice when taking the Attack action.',
            levelRequired: 5,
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
        mastery: 'Slow',
        weaponCategory: 'simple',
        weaponProperties: ['Thrown'],
        rangeDisplay: '30/120 ft',
      },
      {
        id: 'dagger',
        name: 'Dagger',
        category: 'weapon',
        source: 'srd-2024',
        weightLb: 1,
        damageDice: '1d4',
        damageType: 'Piercing',
        mastery: 'Nick',
        weaponCategory: 'simple',
        weaponProperties: ['Finesse', 'Light', 'Thrown'],
        rangeDisplay: '20/60 ft',
      },
    ],
    glossary: [
      {
        id: 'prop-thrown',
        name: 'Thrown',
        category: 'property',
        subtitle: 'Weapon Property',
        stats: [
          { label: 'Scales With', value: 'Strength (or Finesse)' },
          { label: 'Carry / Lift', value: 'STR × 15 / 30 lb' },
        ],
        summary: 'Throw melee weapons.',
        description: 'Throw a weapon using your melee ability modifier.',
        source: 'srd-2024',
      },
      {
        id: 'prop-versatile',
        name: 'Versatile',
        category: 'property',
        subtitle: 'Weapon Property',
        stats: [{ label: 'Grip', value: '1H or 2H' }],
        summary: 'Use one or two hands.',
        description: 'Wield in one or two hands.',
        source: 'srd-2024',
      },
      {
        id: 'prop-finesse',
        name: 'Finesse',
        category: 'property',
        subtitle: 'Weapon Property',
        stats: [{ label: 'Scales With', value: 'STR or DEX' }],
        summary: 'Use STR or DEX.',
        description: 'Choose STR or DEX for attack and damage.',
        source: 'srd-2024',
      },
      {
        id: 'mastery-sap',
        name: 'Sap',
        category: 'mastery',
        subtitle: 'Weapon Mastery',
        stats: [{ label: 'Effect', value: 'Target Disadvantage' }],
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
        id: 'damage-piercing',
        name: 'Piercing',
        category: 'damage',
        subtitle: 'Damage Type',
        stats: [{ label: 'Category', value: 'Physical' }],
        summary: 'Puncturing thrusts.',
        description: 'Impaling damage.',
        source: 'srd-2024',
      },
      {
        id: 'damage-radiant',
        name: 'Radiant',
        category: 'damage',
        subtitle: 'Damage Type',
        stats: [{ label: 'Category', value: 'Energy' }],
        summary: 'Divine light.',
        description: 'Radiant divine power.',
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

describe('RulesCodexResolver', () => {
  const resolver = new RulesCodexResolver();

  it('keeps left-card proficiencies strictly separated from the right Split Codex list', () => {
    const catalog = createTestCatalog();
    const context: CharacterRulesContextInput = {
      name: 'Rowan Halstead',
      level: 3,
      species: catalog.species[0]!,
      classRules: catalog.classes[0]!,
      background: catalog.backgrounds[0]!,
      strengthScore: 16,
      proficientSkills: ['athletics'],
      proficientSaves: ['WIS', 'CHA'],
      knownLanguages: ['Common'],
      equipment: [
        {
          itemId: 'longsword',
          name: 'Longsword',
          quantity: 1,
          equipped: true,
          category: 'weapon',
          weightLb: 3,
        },
        {
          itemId: 'javelin',
          name: 'Javelin',
          quantity: 4,
          equipped: true,
          category: 'weapon',
          weightLb: 2,
        },
      ],
      spellIds: ['shield-of-faith'],
    };

    const resolved = resolver.resolveForCharacter(context, catalog);

    // Left card has clickable weapon, armor, skill, and saving throw proficiencies
    const chipIds = resolved.proficiencyChips.map((c) => c.targetEntryId);
    expect(chipIds).toContain('prof-simple-weapons');
    expect(chipIds).toContain('prof-martial-weapons');
    expect(chipIds).toContain('rule-armor-training');
    expect(chipIds).toContain('skill-athletics');
    expect(chipIds).toContain('rule-saving-throws');

    // Right codex list excludes proficiencies, weapon properties, and damage types
    const rightIds = resolved.codexEntries.map((e) => e.id);
    expect(rightIds).not.toContain('prof-simple-weapons');
    expect(rightIds).not.toContain('prof-martial-weapons');
    expect(rightIds).not.toContain('rule-armor-training');
    expect(rightIds).not.toContain('skill-athletics');
    expect(rightIds).not.toContain('rule-saving-throws');
    expect(rightIds).not.toContain('prop-thrown');
    expect(rightIds).not.toContain('prop-versatile');
    expect(rightIds).not.toContain('mastery-sap');
    expect(rightIds).not.toContain('damage-slashing');
    expect(rightIds).not.toContain('damage-piercing');
    expect(rightIds).not.toContain('damage-radiant');

    // Right codex focuses on spells, unlocked features, and core rules
    expect(rightIds).toContain('spell-shield-of-faith');
    expect(rightIds).toContain('feat-paladin-divine-smite');
    expect(rightIds).not.toContain('feat-paladin-extra-attack'); // Level 5 feature locked at Level 3
    expect(rightIds).toContain('cond-grappled');
  });

  it('builds weapon proficiency tables with properties and damage types but zero damage dice rolls', () => {
    const catalog = createTestCatalog();
    const resolved = resolver.resolveForCharacter(
      {
        name: 'Rowan',
        level: 3,
        species: catalog.species[0]!,
        classRules: catalog.classes[0]!,
        background: catalog.backgrounds[0]!,
        strengthScore: 16,
        proficientSkills: ['athletics'],
        proficientSaves: ['WIS', 'CHA'],
        knownLanguages: ['Common'],
        equipment: [],
        spellIds: [],
      },
      catalog,
    );

    const martial = resolved.proficiencyArticlesById['prof-martial-weapons'];
    expect(martial).toBeDefined();
    expect(martial!.weaponRows).toHaveLength(1);
    expect(martial!.weaponRows![0]!.name).toBe('Longsword');
    expect(martial!.weaponRows![0]!.damageType).toBe('Slashing');
    expect(martial!.weaponRows![0]!.properties.map((p) => p.label)).toEqual([
      'Versatile',
      'Sap (Mastery)',
    ]);

    const simple = resolved.proficiencyArticlesById['prof-simple-weapons'];
    expect(simple!.weaponRows!.map((r) => r.name)).toEqual(['Javelin', 'Dagger']);
    const serialized = JSON.stringify(simple!.weaponRows);
    expect(serialized).not.toMatch(/1d4|1d6|1d8|2d6/);
  });

  it('resolves Archive Hub with 6 clean category cards and core SRD entries', () => {
    const catalog = createTestCatalog();
    const archive = resolver.resolveArchive(catalog);

    expect(archive.categoryCards).toHaveLength(6);
    expect(archive.allEntries.some((e) => e.id === 'class-paladin')).toBe(true);
    expect(archive.allEntries.some((e) => e.id === 'species-human')).toBe(true);
    expect(archive.allEntries.some((e) => e.id === 'bg-soldier')).toBe(true);
    expect(archive.allEntries.some((e) => e.id === 'prop-thrown')).toBe(false);
    expect(archive.allEntries.some((e) => e.id === 'damage-slashing')).toBe(false);
  });
});
