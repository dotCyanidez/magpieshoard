import { ABILITY_KEYS, type AbilityKey } from '../types/index.js';
import { formatModifier, type DerivedAbilityScore } from './abilities.js';

export type SkillKey =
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
  id: SkillKey;
  key: SkillKey;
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
  id: SkillKey;
  key: SkillKey;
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

function normalizeSkillId(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '-');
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
  const profSet = new Set(proficientSkills.map(normalizeSkillId));
  const expSet = new Set(expertiseSkills.map(normalizeSkillId));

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
  const findMod = (id: SkillKey): number => skills.find((s) => s.id === id)?.modifier ?? 0;
  return {
    perception: 10 + findMod('perception'),
    investigation: 10 + findMod('investigation'),
    insight: 10 + findMod('insight'),
  };
}
