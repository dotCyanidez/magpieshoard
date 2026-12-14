import type { AbilityKey, AbilityScoreInput, ItemDto } from '../types/index.js';
import { deriveAllAbilityScores, type DerivedAbilityScore } from './abilities.js';
import {
  calculateArmorClass,
  calculateCarryCapacityLb,
  calculateInitiative,
  calculateMaxHp,
  calculateProficiencyBonus,
  calculateTotalWeightLb,
  type ArmorSpec,
  type WeightEntry,
} from './combat.js';
import {
  derivePassiveSenses,
  deriveSavingThrows,
  deriveSkills,
  type DerivedSavingThrow,
  type DerivedSkill,
  type PassiveSenses,
} from './skills.js';

export interface DeriveCharacterInput {
  level: number;
  hitDie: 6 | 8 | 10 | 12;
  speedFt: number;
  abilities: readonly AbilityScoreInput[] | Readonly<Record<AbilityKey, AbilityScoreInput>>;
  savingThrowProficiencies: readonly AbilityKey[];
  skillProficiencies: readonly string[];
  expertiseSkills?: readonly string[];
  equippedArmor?: ArmorSpec | ItemDto | null;
  hasShield?: boolean;
  unarmoredDefenseAbility?: 'CON' | 'WIS' | null;
  hpBonusPerLevel?: number;
  initiativeBonus?: number;
  inventory?: readonly WeightEntry[];
}

export interface DerivedCharacterSummary {
  level: number;
  proficiencyBonus: number;
  armorClass: number;
  maxHp: number;
  initiative: number;
  speedFt: number;
  carryCapacityLb: number;
  totalWeightLb: number;
  abilities: Record<AbilityKey, DerivedAbilityScore>;
  savingThrows: Record<AbilityKey, DerivedSavingThrow>;
  skills: DerivedSkill[];
  passiveSenses: PassiveSenses;
}

export function deriveCharacterSummary(input: DeriveCharacterInput): DerivedCharacterSummary {
  const abilities = deriveAllAbilityScores(input.abilities);
  const proficiencyBonus = calculateProficiencyBonus(input.level);
  const maxHp = calculateMaxHp({
    hitDie: input.hitDie,
    level: input.level,
    conModifier: abilities.CON.modifier,
    bonusPerLevel: input.hpBonusPerLevel ?? 0,
  });
  const armorClass = calculateArmorClass({
    dexModifier: abilities.DEX.modifier,
    equippedArmor: input.equippedArmor ?? null,
    hasShield: input.hasShield ?? false,
    unarmoredDefenseAbility: input.unarmoredDefenseAbility ?? null,
    conModifier: abilities.CON.modifier,
    wisModifier: abilities.WIS.modifier,
  });
  const initiative = calculateInitiative(abilities.DEX.modifier, input.initiativeBonus ?? 0);
  const savingThrows = deriveSavingThrows(
    abilities,
    input.savingThrowProficiencies,
    proficiencyBonus,
  );
  const skills = deriveSkills(
    abilities,
    input.skillProficiencies,
    proficiencyBonus,
    input.expertiseSkills ?? [],
  );
  const passiveSenses = derivePassiveSenses(skills);
  const carryCapacityLb = calculateCarryCapacityLb(abilities.STR.totalScore);
  const totalWeightLb = calculateTotalWeightLb(input.inventory ?? []);

  return {
    level: input.level,
    proficiencyBonus,
    armorClass,
    maxHp,
    initiative,
    speedFt: input.speedFt,
    carryCapacityLb,
    totalWeightLb,
    abilities,
    savingThrows,
    skills,
    passiveSenses,
  };
}
