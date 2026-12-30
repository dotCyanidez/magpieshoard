import { describe, expect, it } from 'vitest';
import {
  mapHomebrewClassToClassDto,
  mapHomebrewSpeciesToSpeciesDto,
  type HomebrewEntryDto,
} from '../src/index.js';

function makeEntry(overrides: Partial<HomebrewEntryDto>): HomebrewEntryDto {
  return {
    id: 'hb-species-test1',
    ownerUserId: 'user-1',
    source: 'homebrew',
    type: 'species',
    name: 'Starborn',
    description: 'Wanderers touched by astral light.',
    payload: {},
    createdAt: '2026-12-15T00:00:00.000Z',
    updatedAt: '2026-12-15T00:00:00.000Z',
    ...overrides,
  };
}

describe('homebrewAdapter — mapHomebrewSpeciesToSpeciesDto', () => {
  it('maps size, speedFt, lore, and traits into a valid SpeciesDto', () => {
    const longDesc = 'A'.repeat(160);
    const entry = makeEntry({
      payload: {
        size: 'Small',
        speedFt: 35,
        traits: [
          { id: 'star-glow', name: 'Starlight Glow', description: longDesc },
          { name: 'Void Step', description: '' },
          { name: '' },
          null,
        ],
      },
    });

    const dto = mapHomebrewSpeciesToSpeciesDto(entry);
    expect(dto.id).toBe('hb-species-test1');
    expect(dto.source).toBe('homebrew');
    expect(dto.size).toBe('Small');
    expect(dto.speedFt).toBe(35);
    expect(dto.features).toHaveLength(3);
    expect(dto.features[0]?.summary.endsWith('...')).toBe(true);
    expect(dto.features[1]?.id).toBe('hb-species-test1-trait-2');
    expect(dto.features[1]?.description).toBe('Custom species trait.');
    expect(dto.features[2]?.name).toBe('Language');
    expect(dto.choices.map((c) => c.id)).toEqual(['species-language-1', 'species-language-2']);
  });

  it('applies safe fallbacks when payload fields are missing or out of bounds', () => {
    const entry = makeEntry({
      description: '   ',
      shortDescription: 'Short lore fallback',
      payload: { speedFt: 999, size: '' },
    });

    const dto = mapHomebrewSpeciesToSpeciesDto(entry);
    expect(dto.speedFt).toBe(30);
    expect(dto.size).toBe('Medium');
    expect(dto.lore).toBe('Short lore fallback');
  });
});

describe('homebrewAdapter — mapHomebrewClassToClassDto', () => {
  it('maps hitDie, keyStats, savingThrows, spellcasting, armor, weapons, and features', () => {
    const entry = makeEntry({
      id: 'hb-class-test1',
      type: 'class',
      name: 'Runeblade',
      payload: {
        hitDie: 'd10',
        keyStats: 'STR, INT',
        savingThrows: ['CON', 'INT'],
        spellcasting: 'Half Caster (INT)',
        armour: ['Light Armor', 'Medium Armor'],
        weapons: ['Simple Weapons', 'Martial Weapons'],
        features: [
          { id: 'rune-strike', name: 'Rune Strike', level: 1, description: 'Infuse strikes.' },
          { name: 'Aegis Ward', level: 99, description: '' },
          { name: '' },
          null,
        ],
      },
    });

    const dto = mapHomebrewClassToClassDto(entry);
    expect(dto.source).toBe('homebrew');
    expect(dto.hitDie).toBe(10);
    expect(dto.keyStats).toEqual(['STR', 'INT']);
    expect(dto.savingThrowProficiencies).toEqual(['CON', 'INT']);
    expect(dto.spellcastingAbility).toBe('INT');
    expect(dto.spellcastingProgression).toBe('half');
    expect(dto.spellSlotRecovery).toBe('long_rest');
    expect(dto.armorTraining).toEqual(['Light Armor', 'Medium Armor']);
    expect(dto.weaponProficiencies).toEqual(['Simple Weapons', 'Martial Weapons']);
    expect(dto.features).toHaveLength(2);
    expect(dto.features[0]?.levelRequired).toBe(1);
    expect(dto.features[1]?.levelRequired).toBe(1);
    expect(dto.subclasses).toEqual([]);
    expect(dto.choices).toEqual([]);
  });

  it('handles full, pact, none spellcasting and numeric/invalid hitDie fallbacks', () => {
    const pact = mapHomebrewClassToClassDto(
      makeEntry({
        type: 'class',
        payload: { hitDie: 12, spellcasting: 'Pact Magic (CHA)' },
      }),
    );
    expect(pact.hitDie).toBe(12);
    expect(pact.spellcastingProgression).toBe('pact');
    expect(pact.spellSlotRecovery).toBe('short_rest');
    expect(pact.spellcastingAbility).toBe('CHA');

    const fullWis = mapHomebrewClassToClassDto(
      makeEntry({
        type: 'class',
        payload: { hitDie: 'd6', spellcasting: 'Full Caster (WIS)' },
      }),
    );
    expect(fullWis.hitDie).toBe(6);
    expect(fullWis.spellcastingProgression).toBe('full');
    expect(fullWis.spellcastingAbility).toBe('WIS');

    const martial = mapHomebrewClassToClassDto(
      makeEntry({
        type: 'class',
        description: '',
        payload: { hitDie: 'invalid', spellcasting: 'None' },
      }),
    );
    expect(martial.hitDie).toBe(8);
    expect(martial.spellcastingAbility).toBeNull();
    expect(martial.spellcastingProgression).toBe('none');
    expect(martial.spellSlotRecovery).toBe('none');
    expect(martial.lore).toBe('Starborn');
  });
});
