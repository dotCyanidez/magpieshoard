import type {
  AbilityKey,
  AbilityScoreInput,
  AbilityScoresMap,
  BackgroundDto,
  CharacterChoicesDto,
  ClassDto,
  DerivedCharacterStatsDto,
  EquipmentEntry,
  HpCalculationMode,
  HpRollsMap,
  ItemDto,
  SavingThrowOverridesDto,
  SkillProficiencyOverridesDto,
  SpeciesDto,
} from '../types/index.js';
import {
  AbilityCalculator,
  deriveAllAbilityScores,
  type DerivedAbilityScore,
} from './abilities.js';
import {
  CombatCalculator,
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
  SRD_SKILLS,
  SkillAndSaveCalculator,
  derivePassiveSenses,
  deriveSavingThrows,
  deriveSkills,
  type DerivedSavingThrow,
  type DerivedSkill,
  type PassiveSenses,
} from './skills.js';
import { SpellcastingCalculator } from './spells.js';

export interface DeriveCharacterInput {
  level: number;
  abilityScores: AbilityScoresMap;
  species: SpeciesDto;
  classRules: ClassDto;
  background: BackgroundDto;
  choices: CharacterChoicesDto;
  equipment: readonly EquipmentEntry[];
  hpMode?: HpCalculationMode;
  hpRolls?: Readonly<HpRollsMap>;
  savingThrowOverrides?: SavingThrowOverridesDto;
  skillProficiencyOverrides?: SkillProficiencyOverridesDto;
  expertiseSkillIds?: readonly string[];
}

const VALID_SKILL_SET = new Set<string>(SRD_SKILLS.map((s) => s.id));

function normalizeOptionId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

function extractSkillChoices(choices: CharacterChoicesDto): {
  proficient: string[];
  expertise: string[];
} {
  const proficient: string[] = [];
  const expertise: string[] = [];
  const sources = [choices.speciesChoices, choices.classChoices, choices.backgroundChoices];

  for (const map of sources) {
    for (const [groupId, selected] of Object.entries(map)) {
      const isExpertiseGroup = /expertise/i.test(groupId);
      for (const optionId of selected) {
        const normalized = normalizeOptionId(optionId);
        if (VALID_SKILL_SET.has(normalized)) {
          if (isExpertiseGroup) {
            expertise.push(normalized);
          } else {
            proficient.push(normalized);
          }
        }
      }
    }
  }

  return { proficient, expertise };
}

function resolveSpeciesBonusHpPerLevel(species: SpeciesDto): number {
  if (typeof species.bonusHpPerLevel === 'number') {
    return species.bonusHpPerLevel;
  }
  const hasToughnessTrait = species.features.some((feature) =>
    /hit point maximum increases by 1/i.test(feature.description),
  );
  return hasToughnessTrait ? 1 : 0;
}

function hasToughOriginFeat(choices: CharacterChoicesDto, background: BackgroundDto): boolean {
  if (background.originFeatName?.trim().toLowerCase() === 'tough') {
    return true;
  }
  const allChoiceValues = [
    ...Object.values(choices.speciesChoices).flat(),
    ...Object.values(choices.classChoices).flat(),
    ...Object.values(choices.backgroundChoices).flat(),
  ];
  return allChoiceValues.some((value) => value.trim().toLowerCase().includes('tough'));
}

function resolveBonusHpPerLevel(
  species: SpeciesDto,
  choices: CharacterChoicesDto,
  background: BackgroundDto,
): number {
  const speciesBonus = resolveSpeciesBonusHpPerLevel(species);
  const toughBonus = hasToughOriginFeat(choices, background) ? 2 : 0;
  return speciesBonus + toughBonus;
}

export function deriveKnownLanguages(
  species: SpeciesDto | null,
  choices?: CharacterChoicesDto,
): string[] {
  const langs = new Set<string>(['Common']);
  for (const lang of species?.languages ?? []) {
    if (lang.trim().length > 0) {
      langs.add(lang.trim());
    }
  }
  if (choices) {
    const sources = [choices.speciesChoices, choices.classChoices, choices.backgroundChoices];
    for (const map of sources) {
      for (const [groupId, selected] of Object.entries(map)) {
        if (/language/i.test(groupId)) {
          for (const option of selected) {
            const label = option
              .split(/[-_\s]+/)
              .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ''))
              .join(' ')
              .trim();
            if (label) langs.add(label);
          }
        }
      }
    }
  }
  return Array.from(langs);
}

/**
 * Deterministic orchestrator composing the single-responsibility D&D 5e (2024) calculators.
 */
export class CharacterDerivationEngine {
  private readonly abilityCalc: AbilityCalculator;
  private readonly skillCalc: SkillAndSaveCalculator;
  private readonly combatCalc: CombatCalculator;
  private readonly spellCalc: SpellcastingCalculator;

  public constructor(
    abilityCalc = new AbilityCalculator(),
    skillCalc = new SkillAndSaveCalculator(),
    combatCalc = new CombatCalculator(),
    spellCalc = new SpellcastingCalculator(),
  ) {
    this.abilityCalc = abilityCalc;
    this.skillCalc = skillCalc;
    this.combatCalc = combatCalc;
    this.spellCalc = spellCalc;
  }

  public derive(input: DeriveCharacterInput): DerivedCharacterStatsDto {
    const proficiencyBonus = this.abilityCalc.calculateProficiencyBonus(input.level);
    const abilities = this.abilityCalc.deriveAbilities(input.abilityScores);

    const extractedSkills = extractSkillChoices(input.choices);
    const proficientSkills = [
      ...input.background.skillProficiencies,
      ...extractedSkills.proficient,
    ];
    const expertiseSkills = [...extractedSkills.expertise, ...(input.expertiseSkillIds ?? [])];

    const savingThrows = this.skillCalc.deriveSavingThrows(
      abilities,
      input.classRules.savingThrowProficiencies,
      proficiencyBonus,
      input.savingThrowOverrides,
    );

    const skills = this.skillCalc.deriveSkills(
      abilities,
      proficientSkills,
      expertiseSkills,
      proficiencyBonus,
      input.skillProficiencyOverrides,
    );

    const passiveSenses = this.skillCalc.derivePassiveSenses(skills);

    const bonusHpPerLevel = resolveBonusHpPerLevel(input.species, input.choices, input.background);
    const maxHp = this.combatCalc.calculateMaxHp(
      input.classRules.hitDie,
      input.level,
      abilities.CON.modifier,
      bonusHpPerLevel,
      input.hpMode ?? 'fixed',
      input.hpRolls,
    );

    const armorClass = this.combatCalc.calculateArmorClass(
      abilities.DEX.modifier,
      abilities.CON.modifier,
      abilities.WIS.modifier,
      input.equipment,
      input.classRules.unarmoredDefenseAbility,
    );

    const totalWeightLb = this.combatCalc.calculateTotalWeight(input.equipment);

    const spellSaveDc = this.spellCalc.calculateSpellSaveDc(
      input.classRules.spellcastingAbility,
      abilities,
      proficiencyBonus,
    );
    const spellAttackBonus = this.spellCalc.calculateSpellAttackBonus(
      input.classRules.spellcastingAbility,
      abilities,
      proficiencyBonus,
    );
    const spellSlotsMax = this.spellCalc.getSpellSlotsForClass(
      input.classRules.id,
      input.level,
      input.classRules.spellcastingProgression,
    );

    return {
      proficiencyBonus,
      maxHp,
      armorClass,
      initiative: abilities.DEX.modifier,
      speedFt: input.species.speedFt,
      totalWeightLb,
      abilities,
      savingThrows,
      skills,
      passiveSenses,
      spellSaveDc,
      spellAttackBonus,
      spellSlotsMax,
    };
  }
}

export interface DeriveCharacterSummaryInput {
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
  hpMode?: HpCalculationMode;
  hpRolls?: Readonly<HpRollsMap>;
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

export function deriveCharacterSummary(
  input: DeriveCharacterSummaryInput,
): DerivedCharacterSummary {
  const abilities = deriveAllAbilityScores(input.abilities);
  const proficiencyBonus = calculateProficiencyBonus(input.level);
  const maxHp = calculateMaxHp({
    hitDie: input.hitDie,
    level: input.level,
    conModifier: abilities.CON.modifier,
    bonusPerLevel: input.hpBonusPerLevel ?? 0,
    hpMode: input.hpMode ?? 'fixed',
    hpRolls: input.hpRolls,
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
