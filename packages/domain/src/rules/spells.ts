import type { AbilityKey, DerivedAbilityDto, SpellcastingProgression } from '../types/index.js';

const FULL_CASTER_CLASSES = new Set(['wizard', 'cleric', 'druid', 'bard', 'sorcerer']);
const HALF_CASTER_CLASSES = new Set(['paladin', 'ranger']);

// D&D 5e (2024 SRD 5.2) Full Caster Spell Slots by Level (1..20)
const FULL_CASTER_TABLE: readonly Readonly<Record<string, number>>[] = [
  { '1': 2 }, // L1
  { '1': 3 }, // L2
  { '1': 4, '2': 2 }, // L3
  { '1': 4, '2': 3 }, // L4
  { '1': 4, '2': 3, '3': 2 }, // L5
  { '1': 4, '2': 3, '3': 3 }, // L6
  { '1': 4, '2': 3, '3': 3, '4': 1 }, // L7
  { '1': 4, '2': 3, '3': 3, '4': 2 }, // L8
  { '1': 4, '2': 3, '3': 3, '4': 3, '5': 1 }, // L9
  { '1': 4, '2': 3, '3': 3, '4': 3, '5': 2 }, // L10
  { '1': 4, '2': 3, '3': 3, '4': 3, '5': 2, '6': 1 }, // L11
  { '1': 4, '2': 3, '3': 3, '4': 3, '5': 2, '6': 1 }, // L12
  { '1': 4, '2': 3, '3': 3, '4': 3, '5': 2, '6': 1, '7': 1 }, // L13
  { '1': 4, '2': 3, '3': 3, '4': 3, '5': 2, '6': 1, '7': 1 }, // L14
  { '1': 4, '2': 3, '3': 3, '4': 3, '5': 2, '6': 1, '7': 1, '8': 1 }, // L15
  { '1': 4, '2': 3, '3': 3, '4': 3, '5': 2, '6': 1, '7': 1, '8': 1 }, // L16
  { '1': 4, '2': 3, '3': 3, '4': 3, '5': 2, '6': 1, '7': 1, '8': 1, '9': 1 }, // L17
  { '1': 4, '2': 3, '3': 3, '4': 3, '5': 3, '6': 1, '7': 1, '8': 1, '9': 1 }, // L18
  { '1': 4, '2': 3, '3': 3, '4': 3, '5': 3, '6': 2, '7': 1, '8': 1, '9': 1 }, // L19
  { '1': 4, '2': 3, '3': 3, '4': 3, '5': 3, '6': 2, '7': 2, '8': 1, '9': 1 }, // L20
];

// D&D 5e (2024 SRD 5.2) Half Caster Spell Slots (Paladin & Ranger start at Level 1)
const HALF_CASTER_TABLE: readonly Readonly<Record<string, number>>[] = [
  { '1': 2 }, // L1
  { '1': 2 }, // L2
  { '1': 3 }, // L3
  { '1': 3 }, // L4
  { '1': 4, '2': 2 }, // L5
  { '1': 4, '2': 2 }, // L6
  { '1': 4, '2': 3 }, // L7
  { '1': 4, '2': 3 }, // L8
  { '1': 4, '2': 3, '3': 2 }, // L9
  { '1': 4, '2': 3, '3': 2 }, // L10
  { '1': 4, '2': 3, '3': 3 }, // L11
  { '1': 4, '2': 3, '3': 3 }, // L12
  { '1': 4, '2': 3, '3': 3, '4': 1 }, // L13
  { '1': 4, '2': 3, '3': 3, '4': 1 }, // L14
  { '1': 4, '2': 3, '3': 3, '4': 2 }, // L15
  { '1': 4, '2': 3, '3': 3, '4': 2 }, // L16
  { '1': 4, '2': 3, '3': 3, '4': 3, '5': 1 }, // L17
  { '1': 4, '2': 3, '3': 3, '4': 3, '5': 1 }, // L18
  { '1': 4, '2': 3, '3': 3, '4': 3, '5': 2 }, // L19
  { '1': 4, '2': 3, '3': 3, '4': 3, '5': 2 }, // L20
];

// D&D 5e (2024 SRD 5.2) Warlock Pact Magic Slots (recover on Short Rest)
const WARLOCK_PACT_TABLE: readonly Readonly<Record<string, number>>[] = [
  { '1': 1 }, // L1
  { '1': 2 }, // L2
  { '2': 2 }, // L3
  { '2': 2 }, // L4
  { '3': 2 }, // L5
  { '3': 2 }, // L6
  { '4': 2 }, // L7
  { '4': 2 }, // L8
  { '5': 2 }, // L9
  { '5': 2 }, // L10
  { '5': 3 }, // L11
  { '5': 3 }, // L12
  { '5': 3 }, // L13
  { '5': 3 }, // L14
  { '5': 3 }, // L15
  { '5': 3 }, // L16
  { '5': 4 }, // L17
  { '5': 4 }, // L18
  { '5': 4 }, // L19
  { '5': 4 }, // L20
];

/**
 * Pure D&D 5e (2024 SRD 5.2) Spellcasting calculator (Save DC, Attack Bonus, L1-20 Spell Slots).
 */
export class SpellcastingCalculator {
  public getSpellSlotsForProgression(
    progression: SpellcastingProgression,
    level: number,
  ): Record<string, number> {
    const clampedIndex = Math.max(0, Math.min(19, Math.floor(level) - 1));
    switch (progression) {
      case 'full':
        return { ...(FULL_CASTER_TABLE[clampedIndex] ?? {}) };
      case 'half':
        return { ...(HALF_CASTER_TABLE[clampedIndex] ?? {}) };
      case 'pact':
        return { ...(WARLOCK_PACT_TABLE[clampedIndex] ?? {}) };
      case 'none':
        return {};
    }
  }

  public getSpellSlotsForClass(
    classId: string,
    level: number,
    progression?: SpellcastingProgression,
  ): Record<string, number> {
    if (progression !== undefined) {
      return this.getSpellSlotsForProgression(progression, level);
    }

    const normalized = classId.toLowerCase();
    if (FULL_CASTER_CLASSES.has(normalized)) {
      return this.getSpellSlotsForProgression('full', level);
    }
    if (HALF_CASTER_CLASSES.has(normalized)) {
      return this.getSpellSlotsForProgression('half', level);
    }
    if (normalized === 'warlock') {
      return this.getSpellSlotsForProgression('pact', level);
    }
    return {};
  }

  public calculateSpellSaveDc(
    spellcastingAbility: 'INT' | 'WIS' | 'CHA' | null,
    abilities: Record<AbilityKey, DerivedAbilityDto>,
    proficiencyBonus: number,
  ): number | null {
    if (!spellcastingAbility) {
      return null;
    }
    return 8 + proficiencyBonus + abilities[spellcastingAbility].modifier;
  }

  public calculateSpellAttackBonus(
    spellcastingAbility: 'INT' | 'WIS' | 'CHA' | null,
    abilities: Record<AbilityKey, DerivedAbilityDto>,
    proficiencyBonus: number,
  ): number | null {
    if (!spellcastingAbility) {
      return null;
    }
    return proficiencyBonus + abilities[spellcastingAbility].modifier;
  }
}
