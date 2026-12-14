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
import { formatModifier, type DerivedAbilityScore } from './abilities.js';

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

export type BuilderSkillKey =
  | 'acrobatics'
  | 'animal-handling'
  | 'arcana'
  | 'athletics'
  | 'deception'
  | 'history'
  | 'insight'
  | 'intimidation'
  | 'investigation'
  | 'medicine'
  | 'nature'
  | 'perception'
  | 'performance'
  | 'persuasion'
  | 'religion'
  | 'sleight-of-hand'
  | 'stealth'
  | 'survival';

export interface SkillDefinition {
  id: BuilderSkillKey;
  key: BuilderSkillKey;
  label: string;
  ability: AbilityKey;
}

export const ALL_SKILLS: readonly SkillDefinition[] = Object.freeze([
  { id: 'acrobatics', key: 'acrobatics', label: 'Acrobatics', ability: 'DEX' },
  { id: 'animal-handling', key: 'animal-handling', label: 'Animal Handling', ability: 'WIS' },
  { id: 'arcana', key: 'arcana', label: 'Arcana', ability: 'INT' },
  { id: 'athletics', key: 'athletics', label: 'Athletics', ability: 'STR' },
  { id: 'deception', key: 'deception', label: 'Deception', ability: 'CHA' },
  { id: 'history', key: 'history', label: 'History', ability: 'INT' },
  { id: 'insight', key: 'insight', label: 'Insight', ability: 'WIS' },
  { id: 'intimidation', key: 'intimidation', label: 'Intimidation', ability: 'CHA' },
  { id: 'investigation', key: 'investigation', label: 'Investigation', ability: 'INT' },
  { id: 'medicine', key: 'medicine', label: 'Medicine', ability: 'WIS' },
  { id: 'nature', key: 'nature', label: 'Nature', ability: 'INT' },
  { id: 'perception', key: 'perception', label: 'Perception', ability: 'WIS' },
  { id: 'performance', key: 'performance', label: 'Performance', ability: 'CHA' },
  { id: 'persuasion', key: 'persuasion', label: 'Persuasion', ability: 'CHA' },
  { id: 'religion', key: 'religion', label: 'Religion', ability: 'INT' },
  { id: 'sleight-of-hand', key: 'sleight-of-hand', label: 'Sleight of Hand', ability: 'DEX' },
  { id: 'stealth', key: 'stealth', label: 'Stealth', ability: 'DEX' },
  { id: 'survival', key: 'survival', label: 'Survival', ability: 'WIS' },
]);

export interface DerivedSavingThrow {
  ability: AbilityKey;
  proficient: boolean;
  modifier: number;
  formattedModifier: string;
}

export interface DerivedSkill {
  id: BuilderSkillKey;
  key: BuilderSkillKey;
  label: string;
  ability: AbilityKey;
  proficient: boolean;
  expertise: boolean;
  modifier: number;
  formattedModifier: string;
}

export interface PassiveSenses {
  perception: number;
  investigation: number;
  insight: number;
}

function normalizeBuilderSkillId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-');
}

export function deriveSavingThrows(
  derivedAbilities: Readonly<Record<AbilityKey, DerivedAbilityScore>>,
  proficientSaves: readonly AbilityKey[],
  proficiencyBonus: number,
): Record<AbilityKey, DerivedSavingThrow> {
  const profSet = new Set<AbilityKey>(proficientSaves);
  const result = {} as Record<AbilityKey, DerivedSavingThrow>;

  for (const ability of ABILITY_KEYS) {
    const proficient = profSet.has(ability);
    const modifier = derivedAbilities[ability].modifier + (proficient ? proficiencyBonus : 0);
    result[ability] = {
      ability,
      proficient,
      modifier,
      formattedModifier: formatModifier(modifier),
    };
  }

  return result;
}

export function deriveSkills(
  derivedAbilities: Readonly<Record<AbilityKey, DerivedAbilityScore>>,
  proficientSkills: readonly string[],
  proficiencyBonus: number,
  expertiseSkills: readonly string[] = [],
): DerivedSkill[] {
  const profSet = new Set(proficientSkills.map(normalizeBuilderSkillId));
  const expSet = new Set(expertiseSkills.map(normalizeBuilderSkillId));

  return ALL_SKILLS.map((skill) => {
    const expertise = expSet.has(skill.id);
    const proficient = expertise || profSet.has(skill.id);
    const bonus = expertise ? proficiencyBonus * 2 : proficient ? proficiencyBonus : 0;
    const modifier = derivedAbilities[skill.ability].modifier + bonus;

    return {
      ...skill,
      proficient,
      expertise,
      modifier,
      formattedModifier: formatModifier(modifier),
    };
  });
}

export function derivePassiveSenses(skills: readonly DerivedSkill[]): PassiveSenses {
  const findMod = (id: BuilderSkillKey): number => skills.find((s) => s.id === id)?.modifier ?? 0;
  return {
    perception: 10 + findMod('perception'),
    investigation: 10 + findMod('investigation'),
    insight: 10 + findMod('insight'),
  };
}
