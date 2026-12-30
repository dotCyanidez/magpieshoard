import type {
  ArmorType,
  ClassifiedActionFeaturesDto,
  DerivedCharacterStatsDto,
  DerivedWeaponActionDto,
  EquipmentEntry,
  HpCalculationMode,
  HpRollsMap,
  InventoryEntry,
  ItemDto,
  LiveStateDto,
  RulesFeatureDto,
} from '../types/index.js';

const FINESSE_WEAPON_IDS = new Set(['shortsword', 'dagger', 'rapier', 'scimitar', 'whip']);
const RANGED_WEAPON_PATTERN = /\b(bow|longbow|shortbow|crossbow|sling|dart|blowgun)\b/i;

function formatDamageWithModifier(baseDamage: string | null | undefined, mod: number): string {
  if (!baseDamage) return 'Weapon die';
  if (mod === 0) return baseDamage;
  const trimmed = baseDamage.trim();
  const spaceIdx = trimmed.indexOf(' ');
  const signedMod = mod > 0 ? `+ ${mod}` : `- ${Math.abs(mod)}`;
  if (spaceIdx === -1) {
    return `${trimmed} ${signedMod}`;
  }
  const dicePart = trimmed.slice(0, spaceIdx);
  const typePart = trimmed.slice(spaceIdx + 1);
  return `${dicePart} ${signedMod} ${typePart}`;
}

/**
 * Pure D&D 5e (2024 SRD 5.2) Combat calculator: Max HP, Armor Class, Weight, Actions, Damage & Healing.
 */
export class CombatCalculator {
  public calculateMaxHp(
    hitDie: number,
    level: number,
    conModifier: number,
    bonusHpPerLevel = 0,
    hpMode: HpCalculationMode = 'fixed',
    hpRolls?: Readonly<HpRollsMap>,
  ): number {
    const clampedLevel = Math.max(1, Math.min(20, Math.trunc(level)));
    const level1Hp = Math.max(1, hitDie + conModifier + bonusHpPerLevel);
    if (clampedLevel <= 1) {
      return level1Hp;
    }
    const fixedGain = Math.floor(hitDie / 2) + 1;
    if (hpMode === 'rolled') {
      let total = level1Hp;
      for (let lv = 2; lv <= clampedLevel; lv += 1) {
        const rawRoll = hpRolls?.[String(lv)];
        const dieValue =
          typeof rawRoll === 'number' && Number.isFinite(rawRoll)
            ? Math.max(1, Math.min(hitDie, Math.trunc(rawRoll)))
            : fixedGain;
        total += Math.max(1, dieValue + conModifier + bonusHpPerLevel);
      }
      return total;
    }
    const perSubsequentLevel = Math.max(1, fixedGain + conModifier + bonusHpPerLevel);
    return level1Hp + (clampedLevel - 1) * perSubsequentLevel;
  }

  public calculateArmorClass(
    dexMod: number,
    conMod: number,
    wisMod: number,
    equipment: readonly EquipmentEntry[],
    unarmoredDefenseAbility: 'CON' | 'WIS' | null = null,
  ): number {
    const equippedArmor = equipment.find(
      (item) =>
        item.equipped &&
        item.category === 'armor' &&
        item.armorType !== 'shield' &&
        item.acBase != null,
    );
    const equippedShield = equipment.find(
      (item) => item.equipped && (item.category === 'shield' || item.armorType === 'shield'),
    );
    const shieldBonus = equippedShield ? (equippedShield.acBase ?? 2) : 0;

    if (equippedArmor && equippedArmor.acBase != null) {
      let armorAc = equippedArmor.acBase;
      if (equippedArmor.armorType === 'light') {
        armorAc += dexMod;
      } else if (equippedArmor.armorType === 'medium') {
        const cap = equippedArmor.maxDexBonus ?? 2;
        armorAc += Math.min(dexMod, cap);
      }
      // heavy armor adds no DEX modifier
      return armorAc + shieldBonus;
    }

    if (unarmoredDefenseAbility === 'CON') {
      return 10 + dexMod + conMod + shieldBonus;
    }

    if (unarmoredDefenseAbility === 'WIS' && !equippedShield) {
      return 10 + dexMod + wisMod;
    }

    return 10 + dexMod + shieldBonus;
  }

  public calculateTotalWeight(equipment: readonly EquipmentEntry[]): number {
    const raw = equipment.reduce((sum, item) => sum + item.weightLb * item.quantity, 0);
    return Math.round(raw * 100) / 100;
  }

  public deriveWeaponActions(
    equipment: readonly EquipmentEntry[],
    derived: DerivedCharacterStatsDto,
  ): DerivedWeaponActionDto[] {
    const strMod = derived.abilities.STR.modifier;
    const dexMod = derived.abilities.DEX.modifier;

    return equipment
      .filter((item) => item.equipped && item.category === 'weapon')
      .map((weapon) => {
        const tooltip = weapon.tooltip ?? '';
        let abilityMod = strMod;

        if (/\bfinesse\b/i.test(tooltip) || FINESSE_WEAPON_IDS.has(weapon.itemId)) {
          abilityMod = Math.max(strMod, dexMod);
        } else if (
          /\bammunition\b/i.test(tooltip) ||
          RANGED_WEAPON_PATTERN.test(weapon.itemId) ||
          RANGED_WEAPON_PATTERN.test(weapon.name)
        ) {
          abilityMod = dexMod;
        }

        return {
          itemId: weapon.itemId,
          name: weapon.name,
          attackBonus: abilityMod + derived.proficiencyBonus,
          damageDisplay: formatDamageWithModifier(weapon.damage, abilityMod),
          mastery: weapon.mastery ?? null,
          tooltip: tooltip || 'Equipped weapon — add physical d20 to Hit bonus.',
        };
      });
  }

  public classifyActionFeatures(features: readonly RulesFeatureDto[]): ClassifiedActionFeaturesDto {
    const actions: RulesFeatureDto[] = [];
    const bonusActions: RulesFeatureDto[] = [];

    for (const feature of features) {
      const combined = `${feature.summary} ${feature.description}`;
      if (/\bbonus action\b/i.test(combined)) {
        bonusActions.push(feature);
      } else if (
        feature.recharge != null ||
        /\b(?:take an? (?:extra )?action|as an action|magic action|attack action|action surge|channel divinity)\b/i.test(
          combined,
        )
      ) {
        actions.push(feature);
      }
    }

    return { actions, bonusActions };
  }

  public applyDamage(liveState: LiveStateDto, amount: number): LiveStateDto {
    const dmg = Math.max(0, Math.floor(amount));
    const absorbedByTemp = Math.min(liveState.tempHp, dmg);
    const remainingDmg = dmg - absorbedByTemp;
    const nextTempHp = liveState.tempHp - absorbedByTemp;
    const nextCurrentHp = Math.max(0, liveState.currentHp - remainingDmg);

    return {
      ...liveState,
      currentHp: nextCurrentHp,
      tempHp: nextTempHp,
      deathSaves: { ...liveState.deathSaves },
      expendedSpellSlots: { ...liveState.expendedSpellSlots },
      expendedFeatures: { ...liveState.expendedFeatures },
      savingThrowProficiencyOverrides: { ...liveState.savingThrowProficiencyOverrides },
      ...(liveState.skillProficiencyOverrides
        ? { skillProficiencyOverrides: { ...liveState.skillProficiencyOverrides } }
        : {}),
      currency: { ...liveState.currency },
      ...(liveState.creatureFavorites
        ? { creatureFavorites: { ...liveState.creatureFavorites } }
        : {}),
    };
  }

  public applyHealing(liveState: LiveStateDto, amount: number, maxHp: number): LiveStateDto {
    const heal = Math.max(0, Math.floor(amount));
    const nextCurrentHp = Math.min(maxHp, liveState.currentHp + heal);
    const deathSaves =
      nextCurrentHp > 0 ? { successes: 0, failures: 0 } : { ...liveState.deathSaves };

    return {
      ...liveState,
      currentHp: nextCurrentHp,
      deathSaves,
      expendedSpellSlots: { ...liveState.expendedSpellSlots },
      expendedFeatures: { ...liveState.expendedFeatures },
      savingThrowProficiencyOverrides: { ...liveState.savingThrowProficiencyOverrides },
      ...(liveState.skillProficiencyOverrides
        ? { skillProficiencyOverrides: { ...liveState.skillProficiencyOverrides } }
        : {}),
      currency: { ...liveState.currency },
      ...(liveState.creatureFavorites
        ? { creatureFavorites: { ...liveState.creatureFavorites } }
        : {}),
    };
  }
}

export interface MaxHpInput {
  hitDie: 6 | 8 | 10 | 12;
  level: number;
  conModifier: number;
  bonusPerLevel?: number;
  hpMode?: HpCalculationMode;
  hpRolls?: Readonly<HpRollsMap>;
}

export interface ArmorSpec {
  armorType?: ArmorType;
  baseAc?: number;
  armorClassBase?: number;
}

export interface ArmorClassInput {
  dexModifier: number;
  equippedArmor?: ArmorSpec | ItemDto | null;
  hasShield?: boolean;
  unarmoredDefenseAbility?: 'CON' | 'WIS' | null;
  unarmoredAbilityModifier?: number;
  conModifier?: number;
  wisModifier?: number;
}

export type WeightEntry = InventoryEntry | { weightLb: number; quantity?: number };

export function calculateProficiencyBonus(level: number): number {
  const clamped = Math.max(1, Math.min(20, Math.trunc(level)));
  return Math.floor((clamped - 1) / 4) + 2;
}

export function calculateMaxHp({
  hitDie,
  level,
  conModifier,
  bonusPerLevel = 0,
  hpMode = 'fixed',
  hpRolls,
}: MaxHpInput): number {
  return new CombatCalculator().calculateMaxHp(
    hitDie,
    level,
    conModifier,
    bonusPerLevel,
    hpMode,
    hpRolls,
  );
}

export function calculateArmorClass({
  dexModifier,
  equippedArmor = null,
  hasShield = false,
  unarmoredDefenseAbility = null,
  unarmoredAbilityModifier,
  conModifier = 0,
  wisModifier = 0,
}: ArmorClassInput): number {
  const shieldBonus = hasShield ? 2 : 0;

  if (equippedArmor) {
    const props = 'properties' in equippedArmor ? equippedArmor.properties : undefined;
    const base =
      ('baseAc' in equippedArmor && equippedArmor.baseAc !== undefined
        ? equippedArmor.baseAc
        : (equippedArmor.armorClassBase ?? props?.acBase)) ?? 10;
    const resolvedArmorType = equippedArmor.armorType ?? props?.armorType ?? undefined;

    if (resolvedArmorType === 'heavy') {
      return base + shieldBonus;
    }
    if (resolvedArmorType === 'medium') {
      return base + Math.min(2, dexModifier) + shieldBonus;
    }
    return base + dexModifier + shieldBonus;
  }

  if (unarmoredDefenseAbility === 'CON') {
    return 10 + dexModifier + (unarmoredAbilityModifier ?? conModifier) + shieldBonus;
  }
  if (unarmoredDefenseAbility === 'WIS' && !hasShield) {
    return 10 + dexModifier + (unarmoredAbilityModifier ?? wisModifier);
  }

  return 10 + dexModifier + shieldBonus;
}

export function calculateInitiative(dexModifier: number, bonus = 0): number {
  return dexModifier + bonus;
}

export function calculateCarryCapacityLb(strScore: number): number {
  return Math.max(0, Math.trunc(strScore)) * 15;
}

export function calculateTotalWeightLb(inventory: readonly WeightEntry[]): number {
  const raw = inventory.reduce((sum, entry) => {
    const weight = 'item' in entry ? entry.item.weightLb : entry.weightLb;
    const qty = entry.quantity ?? 1;
    return sum + weight * qty;
  }, 0);
  return Math.round(raw * 100) / 100;
}
