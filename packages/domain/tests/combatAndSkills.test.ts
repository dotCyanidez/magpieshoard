import { describe, expect, it } from 'vitest';
import {
  AbilityCalculator,
  CharacterDerivationEngine,
  CombatCalculator,
  SRD_SKILLS,
  SkillAndSaveCalculator,
  deriveKnownLanguages,
  type AbilityScoresMap,
  type BackgroundDto,
  type ClassDto,
  type EquipmentEntry,
  type LiveStateDto,
  type RulesFeatureDto,
  type SpeciesDto,
} from '../src/index.js';

const ROWAN_ABILITIES: AbilityScoresMap = {
  STR: { base: 15, bonus: 2, otherModifier: 0, overrideScore: null },
  DEX: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
  CON: { base: 14, bonus: 1, otherModifier: 0, overrideScore: null },
  INT: { base: 8, bonus: 0, otherModifier: 0, overrideScore: null },
  WIS: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
  CHA: { base: 14, bonus: 0, otherModifier: 0, overrideScore: null },
};

const HUMAN_SPECIES: SpeciesDto = {
  id: 'human',
  name: 'Human',
  source: 'srd-2024',
  speedFt: 30,
  size: 'Medium',
  lore: 'Versatile and resourceful.',
  artworkKey: 'species-human',
  features: [],
  choices: [],
};

const PALADIN_CLASS: ClassDto = {
  id: 'paladin',
  name: 'Paladin',
  source: 'srd-2024',
  hitDie: 10,
  keyStats: ['STR', 'CON', 'CHA'],
  savingThrowProficiencies: ['WIS', 'CHA'],
  spellcastingAbility: 'CHA',
  spellSlotRecovery: 'long_rest',
  unarmoredDefenseAbility: null,
  lore: 'Oath-bound champions.',
  artworkKey: 'class-paladin',
  features: [],
  subclasses: [],
  choices: [],
};

const SOLDIER_BACKGROUND: BackgroundDto = {
  id: 'soldier',
  name: 'Soldier',
  source: 'srd-2024',
  originFeatName: 'Savage Attacker',
  originLore: 'Trained for war.',
  features: [],
  abilityBonusOptions: ['STR', 'DEX', 'CON'],
  skillProficiencies: ['athletics', 'intimidation'],
  choices: [],
};

function makeLiveState(overrides: Partial<LiveStateDto> = {}): LiveStateDto {
  return {
    currentHp: 12,
    tempHp: 0,
    expendedHitDice: 0,
    deathSaves: { successes: 0, failures: 0 },
    expendedSpellSlots: {},
    expendedFeatures: {},
    savingThrowProficiencyOverrides: {},
    currency: { pp: 0, gp: 23, sp: 0, cp: 0 },
    ...overrides,
  };
}

describe('SkillAndSaveCalculator (D&D 5e 2024 SRD 5.2)', () => {
  const abilityCalc = new AbilityCalculator();
  const skillCalc = new SkillAndSaveCalculator();
  const derivedAbilities = abilityCalc.deriveAbilities(ROWAN_ABILITIES);

  it('exports all 18 official SRD skills mapped to their governing abilities', () => {
    expect(SRD_SKILLS).toHaveLength(18);
    expect(SRD_SKILLS.find((s) => s.id === 'perception')).toMatchObject({ ability: 'WIS' });
    expect(SRD_SKILLS.find((s) => s.id === 'athletics')).toMatchObject({ ability: 'STR' });
    expect(SRD_SKILLS.find((s) => s.id === 'stealth')).toMatchObject({ ability: 'DEX' });
    expect(SRD_SKILLS.find((s) => s.id === 'investigation')).toMatchObject({ ability: 'INT' });
    expect(SRD_SKILLS.find((s) => s.id === 'persuasion')).toMatchObject({ ability: 'CHA' });
  });

  it('derives saving throws from class proficiencies and respects boolean and 4-tier proficiency overrides', () => {
    const baseSaves = skillCalc.deriveSavingThrows(derivedAbilities, ['WIS', 'CHA'], 2);

    expect(baseSaves.STR).toMatchObject({ bonus: 3, proficient: false, proficiencyLevel: 'none' });
    expect(baseSaves.WIS).toMatchObject({
      bonus: 2,
      proficient: true,
      proficiencyLevel: 'proficient',
    });
    expect(baseSaves.CHA).toMatchObject({
      bonus: 4,
      proficient: true,
      proficiencyLevel: 'proficient',
    });

    const overriddenSaves = skillCalc.deriveSavingThrows(derivedAbilities, ['WIS', 'CHA'], 3, {
      STR: 'expertise', // +3 STR + 2*3 PB = +9
      DEX: 'half', // +0 DEX + floor(3/2) = +1
      CON: true, // +2 CON + 3 PB = +5
      WIS: false, // +0 WIS + 0 = 0
    });

    expect(overriddenSaves.STR).toMatchObject({
      bonus: 9,
      proficient: true,
      expertise: true,
      proficiencyLevel: 'expertise',
    });
    expect(overriddenSaves.DEX).toMatchObject({
      bonus: 1,
      proficient: false,
      halfProficient: true,
      proficiencyLevel: 'half',
    });
    expect(overriddenSaves.CON).toMatchObject({
      bonus: 5,
      proficient: true,
      proficiencyLevel: 'proficient',
    });
    expect(overriddenSaves.WIS).toMatchObject({
      bonus: 0,
      proficient: false,
      proficiencyLevel: 'none',
    });
    expect(overriddenSaves.CHA).toMatchObject({
      bonus: 5, // +2 CHA + 3 PB
      proficient: true,
      proficiencyLevel: 'proficient',
    });
  });

  it('derives skills with half proficiency (+floor(PB/2)), normal proficiency (+PB), expertise (+2*PB), overrides, and passive senses', () => {
    const skills = skillCalc.deriveSkills(
      derivedAbilities,
      ['athletics', 'perception', 'insight'],
      ['perception'],
      3,
      {
        acrobatics: 'half', // +0 DEX + floor(3/2)=1 -> +1
        athletics: 'none', // +3 STR + 0 -> +3 (downgraded from proficient)
        stealth: 'expertise', // +0 DEX + 2*3 -> +6
      },
    );

    expect(skills.acrobatics).toMatchObject({
      bonus: 1,
      proficient: false,
      halfProficient: true,
      expertise: false,
      proficiencyLevel: 'half',
      ability: 'DEX',
    });
    expect(skills.athletics).toMatchObject({
      bonus: 3,
      proficient: false,
      expertise: false,
      proficiencyLevel: 'none',
      ability: 'STR',
    });
    expect(skills.stealth).toMatchObject({
      bonus: 6,
      proficient: true,
      expertise: true,
      proficiencyLevel: 'expertise',
      ability: 'DEX',
    });
    expect(skills.perception).toMatchObject({
      bonus: 6, // +0 WIS + 2*3 Expertise
      proficient: true,
      expertise: true,
      proficiencyLevel: 'expertise',
      ability: 'WIS',
    });
    expect(skills.arcana).toMatchObject({
      bonus: -1, // -1 INT
      proficient: false,
      expertise: false,
      proficiencyLevel: 'none',
      ability: 'INT',
    });

    const passiveSenses = skillCalc.derivePassiveSenses(skills);
    expect(passiveSenses).toEqual({
      perception: 16,
      investigation: 9,
      insight: 13,
    });
  });
});

describe('CombatCalculator (HP, AC, Weight, Damage & Healing)', () => {
  const combatCalc = new CombatCalculator();

  describe('calculateMaxHp', () => {
    it('computes Level 1 max HP as hitDie + conMod and Levels 2..N using fixed average (hitDie/2 + 1 + conMod)', () => {
      // Rowan Halstead: Level 1 Paladin (d10, CON +2) -> 12
      expect(combatCalc.calculateMaxHp(10, 1, 2)).toBe(12);
      // Level 5 Paladin (d10, CON +2): 12 + 4 * (6 + 2) = 44
      expect(combatCalc.calculateMaxHp(10, 5, 2)).toBe(44);
      // Level 3 Wizard (d6, CON +1): 7 + 2 * (4 + 1) = 17
      expect(combatCalc.calculateMaxHp(6, 3, 1)).toBe(17);
      // With Tough/Dwarven Toughness (+1 HP/level): Level 5 Paladin -> 44 + 5 = 49
      expect(combatCalc.calculateMaxHp(10, 5, 2, 1)).toBe(49);
    });

    it('enforces minimum +1 HP per level even with harsh negative CON modifiers', () => {
      // d6 with CON -5: Level 1 -> min 1; Level 2 -> 1 + min 1 = 2
      expect(combatCalc.calculateMaxHp(6, 1, -5)).toBe(1);
      expect(combatCalc.calculateMaxHp(6, 2, -5)).toBe(2);
    });
  });

  describe('calculateArmorClass', () => {
    it('computes unarmored AC as 10 + DEX when no armor is equipped', () => {
      expect(combatCalc.calculateArmorClass(3, 2, 1, [])).toBe(13);
    });

    it('computes Light, Medium (DEX capped at +2), Heavy (no DEX), and Shield bonuses', () => {
      const leather: EquipmentEntry = {
        itemId: 'leather-armor',
        name: 'Leather Armor',
        quantity: 1,
        equipped: true,
        category: 'armor',
        weightLb: 10,
        acBase: 11,
        armorType: 'light',
      };
      const scaleMail: EquipmentEntry = {
        itemId: 'scale-mail',
        name: 'Scale Mail',
        quantity: 1,
        equipped: true,
        category: 'armor',
        weightLb: 45,
        acBase: 14,
        armorType: 'medium',
        maxDexBonus: 2,
      };
      const chainMail: EquipmentEntry = {
        itemId: 'chain-mail',
        name: 'Chain Mail',
        quantity: 1,
        equipped: true,
        category: 'armor',
        weightLb: 55,
        acBase: 16,
        armorType: 'heavy',
        maxDexBonus: 0,
      };
      const shield: EquipmentEntry = {
        itemId: 'shield',
        name: 'Shield',
        quantity: 1,
        equipped: true,
        category: 'shield',
        weightLb: 6,
        acBase: 2,
        armorType: 'shield',
      };
      const unequippedChainMail: EquipmentEntry = { ...chainMail, equipped: false };

      // Light armor: 11 + DEX (+3) = 14
      expect(combatCalc.calculateArmorClass(3, 1, 0, [leather])).toBe(14);
      // Medium armor: 14 + min(DEX +4, 2) = 16
      expect(combatCalc.calculateArmorClass(4, 1, 0, [scaleMail])).toBe(16);
      // Heavy armor + Shield (Rowan): 16 + 2 = 18 (DEX ignored)
      expect(combatCalc.calculateArmorClass(3, 2, 0, [chainMail, shield])).toBe(18);
      // Unequipped armor does not apply
      expect(combatCalc.calculateArmorClass(2, 0, 0, [unequippedChainMail])).toBe(12);
    });

    it('supports Barbarian (CON) and Monk (WIS) Unarmored Defense when not wearing armor', () => {
      const shield: EquipmentEntry = {
        itemId: 'shield',
        name: 'Shield',
        quantity: 1,
        equipped: true,
        category: 'shield',
        weightLb: 6,
        acBase: 2,
        armorType: 'shield',
      };

      // Barbarian Unarmored Defense: 10 + DEX (+2) + CON (+3) = 15, +2 with shield = 17
      expect(combatCalc.calculateArmorClass(2, 3, 0, [], 'CON')).toBe(15);
      expect(combatCalc.calculateArmorClass(2, 3, 0, [shield], 'CON')).toBe(17);

      // Monk Unarmored Defense: 10 + DEX (+3) + WIS (+3) = 16 (no shield)
      expect(combatCalc.calculateArmorClass(3, 1, 3, [], 'WIS')).toBe(16);
    });
  });

  describe('calculateTotalWeight', () => {
    it('sums weightLb * quantity across both equipped and backpack items', () => {
      const gear: EquipmentEntry[] = [
        {
          itemId: 'chain-mail',
          name: 'Chain Mail',
          quantity: 1,
          equipped: true,
          category: 'armor',
          weightLb: 55,
        },
        {
          itemId: 'javelin',
          name: 'Javelin',
          quantity: 4,
          equipped: false,
          category: 'weapon',
          weightLb: 2,
        },
        {
          itemId: 'torch',
          name: 'Torch',
          quantity: 5,
          equipped: false,
          category: 'gear',
          weightLb: 1,
        },
      ];

      expect(combatCalc.calculateTotalWeight(gear)).toBe(68);
    });
  });

  describe('applyDamage & applyHealing', () => {
    it('absorbs damage into tempHp first, then reduces currentHp down to a floor of 0', () => {
      const initial = makeLiveState({ currentHp: 10, tempHp: 4 });

      const afterSmallHit = combatCalc.applyDamage(initial, 3);
      expect(afterSmallHit.tempHp).toBe(1);
      expect(afterSmallHit.currentHp).toBe(10);

      const afterOverflowHit = combatCalc.applyDamage(afterSmallHit, 6);
      expect(afterOverflowHit.tempHp).toBe(0);
      expect(afterOverflowHit.currentHp).toBe(5);

      const afterMassiveHit = combatCalc.applyDamage(afterOverflowHit, 50);
      expect(afterMassiveHit.currentHp).toBe(0);
      expect(afterMassiveHit.tempHp).toBe(0);
      // Ensure immutability
      expect(initial.currentHp).toBe(10);
    });

    it('caps healing at maxHp and automatically clears deathSaves when currentHp rises above 0', () => {
      const downed = makeLiveState({
        currentHp: 0,
        deathSaves: { successes: 2, failures: 2 },
      });

      const healed = combatCalc.applyHealing(downed, 6, 12);
      expect(healed.currentHp).toBe(6);
      expect(healed.deathSaves).toEqual({ successes: 0, failures: 0 });

      const overhealed = combatCalc.applyHealing(healed, 20, 12);
      expect(overhealed.currentHp).toBe(12);
    });
  });

  describe('deriveWeaponActions & classifyActionFeatures', () => {
    it('derives melee, finesse, and ranged weapon attack bonuses and modifier-inclusive damage', () => {
      const engine = new CharacterDerivationEngine();
      const derived = engine.derive({
        level: 1,
        abilityScores: {
          ...ROWAN_ABILITIES,
          DEX: { base: 14, bonus: 0, otherModifier: 0, overrideScore: null }, // +2 DEX vs +3 STR
        },
        species: HUMAN_SPECIES,
        classRules: PALADIN_CLASS,
        background: SOLDIER_BACKGROUND,
        choices: { speciesChoices: {}, classChoices: {}, backgroundChoices: {} },
        equipment: [],
      });

      const weapons: EquipmentEntry[] = [
        {
          itemId: 'longsword',
          name: 'Longsword',
          quantity: 1,
          equipped: true,
          category: 'weapon',
          weightLb: 3,
          damage: '1d8 slashing',
          mastery: 'Sap',
        },
        {
          itemId: 'longbow',
          name: 'Longbow',
          quantity: 1,
          equipped: true,
          category: 'weapon',
          weightLb: 2,
          damage: '1d8 piercing',
          tooltip: 'Ammunition (150/600), Heavy, Two-Handed.',
        },
        {
          itemId: 'dagger',
          name: 'Dagger',
          quantity: 1,
          equipped: true,
          category: 'weapon',
          weightLb: 1,
          damage: '1d4 piercing',
          tooltip: 'Finesse, Light.',
        },
      ];

      const actions = combatCalc.deriveWeaponActions(weapons, derived);
      expect(actions).toHaveLength(3);
      expect(actions[0]).toMatchObject({
        itemId: 'longsword',
        attackBonus: 5, // +3 STR +2 PB
        damageDisplay: '1d8 + 3 slashing',
      });
      expect(actions[1]).toMatchObject({
        itemId: 'longbow',
        attackBonus: 4, // +2 DEX +2 PB
        damageDisplay: '1d8 + 2 piercing',
      });
      expect(actions[2]).toMatchObject({
        itemId: 'dagger',
        attackBonus: 5, // max(+3 STR, +2 DEX) +2 PB
        damageDisplay: '1d4 + 3 piercing',
      });
    });

    it('classifies Bonus Actions vs active Actions and excludes passive features', () => {
      const features: RulesFeatureDto[] = [
        {
          id: 'paladin-lay-on-hands',
          name: 'Lay on Hands',
          summary: 'Restore HP as a Bonus Action.',
          description: 'As a Bonus Action, restore Hit Points.',
          recharge: 'long_rest',
          maxUses: 1,
        },
        {
          id: 'fighter-action-surge',
          name: 'Action Surge',
          summary: 'Take one extra Action on your turn.',
          description: 'Take an additional Action once per Short Rest.',
          recharge: 'short_rest',
          maxUses: 1,
        },
        {
          id: 'barbarian-unarmored-defense',
          name: 'Unarmored Defense',
          summary: 'While not wearing armor, base AC equals 10 + DEX + CON.',
          description: 'Passive AC formula.',
        },
      ];

      const classified = combatCalc.classifyActionFeatures(features);
      expect(classified.bonusActions.map((f) => f.id)).toEqual(['paladin-lay-on-hands']);
      expect(classified.actions.map((f) => f.id)).toEqual(['fighter-action-surge']);
    });
  });
});

describe('CharacterDerivationEngine (End-to-End Derived Sheet)', () => {
  it('derives complete Level 1 Rowan Halstead stats deterministically', () => {
    const engine = new CharacterDerivationEngine();

    const derived = engine.derive({
      level: 1,
      abilityScores: ROWAN_ABILITIES,
      species: HUMAN_SPECIES,
      classRules: PALADIN_CLASS,
      background: SOLDIER_BACKGROUND,
      choices: {
        speciesChoices: { 'human-skill': ['perception'] },
        classChoices: { 'paladin-skill': ['persuasion'] },
        backgroundChoices: {},
        subclassId: null,
      },
      equipment: [
        {
          itemId: 'chain-mail',
          name: 'Chain Mail',
          quantity: 1,
          equipped: true,
          category: 'armor',
          weightLb: 55,
          acBase: 16,
          armorType: 'heavy',
          maxDexBonus: 0,
        },
        {
          itemId: 'shield',
          name: 'Shield',
          quantity: 1,
          equipped: true,
          category: 'shield',
          weightLb: 6,
          acBase: 2,
          armorType: 'shield',
        },
      ],
    });

    expect(derived.proficiencyBonus).toBe(2);
    expect(derived.maxHp).toBe(12);
    expect(derived.armorClass).toBe(18);
    expect(derived.initiative).toBe(0);
    expect(derived.speedFt).toBe(30);
    expect(derived.totalWeightLb).toBe(61);
    expect(derived.savingThrows.WIS).toMatchObject({ bonus: 2, proficient: true });
    expect(derived.savingThrows.CHA).toMatchObject({ bonus: 4, proficient: true });
    expect(derived.skills.athletics.proficient).toBe(true);
    expect(derived.skills.perception.proficient).toBe(true);
    expect(derived.skills.persuasion.proficient).toBe(true);
    expect(derived.passiveSenses.perception).toBe(12);
    expect(derived.spellSaveDc).toBe(12); // 8 + 2 PB + 2 CHA
    expect(derived.spellAttackBonus).toBe(4); // 2 PB + 2 CHA
    expect(derived.spellSlotsMax).toEqual({ '1': 2 });
  });

  it('applies data-driven bonusHpPerLevel, expertise choice groups, and species languages', () => {
    const engine = new CharacterDerivationEngine();
    const homebrewToughSpecies: SpeciesDto = {
      ...HUMAN_SPECIES,
      id: 'homebrew-stoneborn',
      name: 'Stoneborn',
      source: 'homebrew',
      bonusHpPerLevel: 1,
      languages: ['Common', 'Terran'],
    };

    const derived = engine.derive({
      level: 5,
      abilityScores: ROWAN_ABILITIES,
      species: homebrewToughSpecies,
      classRules: {
        ...PALADIN_CLASS,
        id: 'homebrew-oathkeeper',
        source: 'homebrew',
        spellcastingProgression: 'half',
      },
      background: SOLDIER_BACKGROUND,
      choices: {
        speciesChoices: { 'bonus-language': ['draconic'] },
        classChoices: { 'rogue-expertise': ['stealth'] },
        backgroundChoices: {},
      },
      equipment: [],
    });

    // Level 5 d10 CON +2 + 1 bonusHp/level => 13 + 4 * 9 = 49
    expect(derived.maxHp).toBe(49);
    // Stealth expertise: DEX 0 + 2 * PB(3) = +6
    expect(derived.skills.stealth).toMatchObject({
      proficient: true,
      expertise: true,
      bonus: 6,
    });
    expect(derived.spellSlotsMax).toEqual({ '1': 4, '2': 2 });
    expect(
      deriveKnownLanguages(homebrewToughSpecies, {
        speciesChoices: { 'bonus-language': ['draconic'] },
        classChoices: {},
        backgroundChoices: {},
      }),
    ).toEqual(['Common', 'Terran', 'Draconic']);
  });
});
