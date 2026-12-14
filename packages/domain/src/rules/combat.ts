import type { ArmorType, InventoryEntry, ItemDto } from '../types/index.js';

export interface MaxHpInput {
  hitDie: 6 | 8 | 10 | 12;
  level: number;
  conModifier: number;
  bonusPerLevel?: number;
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
}: MaxHpInput): number {
  const clampedLevel = Math.max(1, Math.min(20, Math.trunc(level)));
  const levelOneHp = Math.max(1, hitDie + conModifier + bonusPerLevel);
  if (clampedLevel === 1) {
    return levelOneHp;
  }
  const avgGain = hitDie / 2 + 1;
  const perLevelHp = Math.max(1, avgGain + conModifier + bonusPerLevel);
  return levelOneHp + (clampedLevel - 1) * perLevelHp;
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
    const base =
      ('baseAc' in equippedArmor && equippedArmor.baseAc !== undefined
        ? equippedArmor.baseAc
        : equippedArmor.armorClassBase) ?? 10;

    if (equippedArmor.armorType === 'heavy') {
      return base + shieldBonus;
    }
    if (equippedArmor.armorType === 'medium') {
      return base + Math.min(2, dexModifier) + shieldBonus;
    }
    return base + dexModifier + shieldBonus;
  }

  if (unarmoredDefenseAbility === 'CON') {
    return 10 + dexModifier + (unarmoredAbilityModifier ?? conModifier) + shieldBonus;
  }
  if (unarmoredDefenseAbility === 'WIS') {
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
