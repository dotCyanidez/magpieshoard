import type {
  AbilityScoresMap,
  BackgroundDto,
  CharacterChoicesDto,
  ClassDto,
  DerivedCharacterStatsDto,
  EquipmentEntry,
  SavingThrowOverridesDto,
  SpeciesDto,
} from '../types/index.js';
import { AbilityCalculator } from './abilities.js';
import { CombatCalculator } from './combat.js';
import { SRD_SKILLS, SkillAndSaveCalculator } from './skills.js';
import { SpellcastingCalculator } from './spells.js';

export interface DeriveCharacterInput {
  level: number;
  abilityScores: AbilityScoresMap;
  species: SpeciesDto;
  classRules: ClassDto;
  background: BackgroundDto;
  choices: CharacterChoicesDto;
  equipment: readonly EquipmentEntry[];
  savingThrowOverrides?: SavingThrowOverridesDto;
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
    );

    const passiveSenses = this.skillCalc.derivePassiveSenses(skills);

    const bonusHpPerLevel = resolveSpeciesBonusHpPerLevel(input.species);
    const maxHp = this.combatCalc.calculateMaxHp(
      input.classRules.hitDie,
      input.level,
      abilities.CON.modifier,
      bonusHpPerLevel,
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
