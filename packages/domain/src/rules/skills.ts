import {
  ABILITY_KEYS,
  type AbilityKey,
  type DerivedAbilityDto,
  type DerivedSavingThrowDto,
  type DerivedSkillDto,
  type PassiveSensesDto,
  type SavingThrowOverridesDto,
  type SkillKey,
} from '../types/index.js';

export interface SrdSkillDefinition {
  readonly id: SkillKey;
  readonly name: string;
  readonly ability: AbilityKey;
}

export const SRD_SKILLS: readonly SrdSkillDefinition[] = [
  { id: 'acrobatics', name: 'Acrobatics', ability: 'DEX' },
  { id: 'animal_handling', name: 'Animal Handling', ability: 'WIS' },
  { id: 'arcana', name: 'Arcana', ability: 'INT' },
  { id: 'athletics', name: 'Athletics', ability: 'STR' },
  { id: 'deception', name: 'Deception', ability: 'CHA' },
  { id: 'history', name: 'History', ability: 'INT' },
  { id: 'insight', name: 'Insight', ability: 'WIS' },
  { id: 'intimidation', name: 'Intimidation', ability: 'CHA' },
  { id: 'investigation', name: 'Investigation', ability: 'INT' },
  { id: 'medicine', name: 'Medicine', ability: 'WIS' },
  { id: 'nature', name: 'Nature', ability: 'INT' },
  { id: 'perception', name: 'Perception', ability: 'WIS' },
  { id: 'performance', name: 'Performance', ability: 'CHA' },
  { id: 'persuasion', name: 'Persuasion', ability: 'CHA' },
  { id: 'religion', name: 'Religion', ability: 'INT' },
  { id: 'sleight_of_hand', name: 'Sleight of Hand', ability: 'DEX' },
  { id: 'stealth', name: 'Stealth', ability: 'DEX' },
  { id: 'survival', name: 'Survival', ability: 'WIS' },
];

function normalizeSkillId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

/**
 * Pure D&D 5e (2024 SRD 5.2) Saving Throws, 18 Skills, and Passive Senses calculator.
 */
export class SkillAndSaveCalculator {
  public deriveSavingThrows(
    abilities: Record<AbilityKey, DerivedAbilityDto>,
    classSaveProficiencies: readonly AbilityKey[],
    proficiencyBonus: number,
    overrides: SavingThrowOverridesDto = {},
  ): Record<AbilityKey, DerivedSavingThrowDto> {
    const baseSet = new Set<AbilityKey>(classSaveProficiencies);
    const result = {} as Record<AbilityKey, DerivedSavingThrowDto>;

    for (const key of ABILITY_KEYS) {
      const override = overrides[key];
      const proficient = override !== undefined ? override : baseSet.has(key);
      const bonus = abilities[key].modifier + (proficient ? proficiencyBonus : 0);
      result[key] = { bonus, proficient };
    }

    return result;
  }

  public deriveSkills(
    abilities: Record<AbilityKey, DerivedAbilityDto>,
    proficientSkillIds: readonly string[],
    expertiseSkillIds: readonly string[],
    proficiencyBonus: number,
  ): Record<SkillKey, DerivedSkillDto> {
    const profSet = new Set(proficientSkillIds.map(normalizeSkillId));
    const expSet = new Set(expertiseSkillIds.map(normalizeSkillId));
    const result = {} as Record<SkillKey, DerivedSkillDto>;

    for (const skill of SRD_SKILLS) {
      const expertise = expSet.has(skill.id);
      const proficient = expertise || profSet.has(skill.id);
      const profMultiplier = expertise ? 2 : proficient ? 1 : 0;
      const bonus = abilities[skill.ability].modifier + proficiencyBonus * profMultiplier;
      result[skill.id] = {
        bonus,
        proficient,
        expertise,
        ability: skill.ability,
      };
    }

    return result;
  }

  public derivePassiveSenses(skills: Record<SkillKey, DerivedSkillDto>): PassiveSensesDto {
    return {
      perception: 10 + skills.perception.bonus,
      investigation: 10 + skills.investigation.bonus,
      insight: 10 + skills.insight.bonus,
    };
  }
}
