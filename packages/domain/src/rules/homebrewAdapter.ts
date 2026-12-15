import type {
  AbilityKey,
  ClassDto,
  HomebrewEntryDto,
  RulesFeatureDto,
  SpeciesDto,
  SpellcastingProgression,
} from '../types/index.js';

const VALID_ABILITY_MAP: Record<string, AbilityKey> = {
  STR: 'STR',
  STRENGTH: 'STR',
  DEX: 'DEX',
  DEXTERITY: 'DEX',
  CON: 'CON',
  CONSTITUTION: 'CON',
  INT: 'INT',
  INTELLIGENCE: 'INT',
  WIS: 'WIS',
  WISDOM: 'WIS',
  CHA: 'CHA',
  CHARISMA: 'CHA',
};

function summarizeText(text: string, fallback: string): string {
  const cleaned = text.trim();
  if (!cleaned) return fallback;
  return cleaned.length > 140 ? `${cleaned.slice(0, 137)}...` : cleaned;
}

function parseAbilityList(raw: unknown, fallback: readonly AbilityKey[]): AbilityKey[] {
  const tokens: string[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string') {
        tokens.push(...item.split(/[^A-Za-z]+/));
      }
    }
  } else if (typeof raw === 'string') {
    tokens.push(...raw.split(/[^A-Za-z]+/));
  }

  const found: AbilityKey[] = [];
  for (const token of tokens) {
    const key = VALID_ABILITY_MAP[token.toUpperCase()];
    if (key && !found.includes(key)) {
      found.push(key);
    }
  }
  return found.length > 0 ? found : [...fallback];
}

function parseHitDie(raw: unknown): 6 | 8 | 10 | 12 {
  const num = typeof raw === 'number' ? raw : Number(String(raw ?? '').replace(/[^0-9]/g, ''));
  if (num === 6 || num === 8 || num === 10 || num === 12) {
    return num;
  }
  return 8;
}

function parseSpellcasting(raw: unknown): {
  spellcastingAbility: 'INT' | 'WIS' | 'CHA' | null;
  spellSlotRecovery: 'long_rest' | 'short_rest' | 'none';
  spellcastingProgression: SpellcastingProgression;
} {
  const text = typeof raw === 'string' ? raw.trim() : '';
  const upper = text.toUpperCase();
  if (!text || upper === 'NONE') {
    return {
      spellcastingAbility: null,
      spellSlotRecovery: 'none',
      spellcastingProgression: 'none',
    };
  }

  const ability: 'INT' | 'WIS' | 'CHA' = upper.includes('WIS')
    ? 'WIS'
    : upper.includes('CHA')
      ? 'CHA'
      : 'INT';

  if (upper.includes('PACT')) {
    return {
      spellcastingAbility: upper.includes('INT') ? 'INT' : upper.includes('WIS') ? 'WIS' : 'CHA',
      spellSlotRecovery: 'short_rest',
      spellcastingProgression: 'pact',
    };
  }

  if (upper.includes('HALF')) {
    return {
      spellcastingAbility: ability,
      spellSlotRecovery: 'long_rest',
      spellcastingProgression: 'half',
    };
  }

  return {
    spellcastingAbility: ability,
    spellSlotRecovery: 'long_rest',
    spellcastingProgression: 'full',
  };
}

function parseStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

/**
 * Pure adapter converting a user-owned Homebrew Forge Species entry
 * into the canonical `SpeciesDto` consumed by Character Builder,
 * CharacterService, and the Live Character Sheet.
 */
export function mapHomebrewSpeciesToSpeciesDto(entry: HomebrewEntryDto): SpeciesDto {
  const payload = entry.payload ?? {};
  const rawSpeed = Number(payload.speedFt);
  const speedFt =
    Number.isFinite(rawSpeed) && rawSpeed >= 5 && rawSpeed <= 120 ? Math.trunc(rawSpeed) : 30;
  const size =
    typeof payload.size === 'string' && payload.size.trim().length > 0
      ? payload.size.trim()
      : 'Medium';
  const lore = entry.description.trim() || entry.shortDescription?.trim() || entry.name;

  const rawTraits = Array.isArray(payload.traits) ? payload.traits : [];
  const features: RulesFeatureDto[] = [];
  for (let i = 0; i < rawTraits.length; i += 1) {
    const trait = rawTraits[i] as Record<string, unknown> | null;
    if (!trait || typeof trait !== 'object') continue;
    const name = typeof trait.name === 'string' && trait.name.trim() ? trait.name.trim() : '';
    if (!name) continue;
    const id =
      typeof trait.id === 'string' && trait.id.trim()
        ? trait.id.trim()
        : `${entry.id}-trait-${i + 1}`;
    const desc =
      typeof trait.description === 'string' && trait.description.trim()
        ? trait.description.trim()
        : 'Custom species trait.';
    features.push({
      id,
      name,
      summary: summarizeText(desc, name),
      description: desc,
    });
  }

  return {
    id: entry.id,
    name: entry.name,
    source: 'homebrew',
    speedFt,
    size,
    lore,
    artworkKey: null,
    features,
    choices: [],
  };
}

/**
 * Pure adapter converting a user-owned Homebrew Forge Full Class entry
 * into the canonical `ClassDto` consumed by Character Builder,
 * CharacterService, and the Live Character Sheet.
 */
export function mapHomebrewClassToClassDto(entry: HomebrewEntryDto): ClassDto {
  const payload = entry.payload ?? {};
  const hitDie = parseHitDie(payload.hitDie);
  const keyStats = parseAbilityList(payload.keyStats, ['STR']);
  const savingThrowProficiencies = parseAbilityList(payload.savingThrows, ['CON', 'WIS']);
  const spellcasting = parseSpellcasting(payload.spellcasting);
  const armorTraining = parseStringArray(payload.armour);
  const weaponProficiencies = parseStringArray(payload.weapons);
  const lore = entry.description.trim() || entry.shortDescription?.trim() || entry.name;

  const rawFeatures = Array.isArray(payload.features) ? payload.features : [];
  const features: RulesFeatureDto[] = [];
  for (let i = 0; i < rawFeatures.length; i += 1) {
    const feat = rawFeatures[i] as Record<string, unknown> | null;
    if (!feat || typeof feat !== 'object') continue;
    const name = typeof feat.name === 'string' && feat.name.trim() ? feat.name.trim() : '';
    if (!name) continue;
    const id =
      typeof feat.id === 'string' && feat.id.trim() ? feat.id.trim() : `${entry.id}-feat-${i + 1}`;
    const rawLevel = Number(feat.level);
    const levelRequired =
      Number.isFinite(rawLevel) && rawLevel >= 1 && rawLevel <= 20 ? Math.trunc(rawLevel) : 1;
    const desc =
      typeof feat.description === 'string' && feat.description.trim()
        ? feat.description.trim()
        : 'Custom class feature.';
    features.push({
      id,
      name,
      summary: summarizeText(desc, name),
      description: desc,
      levelRequired,
    });
  }

  return {
    id: entry.id,
    name: entry.name,
    source: 'homebrew',
    hitDie,
    keyStats,
    savingThrowProficiencies,
    ...(weaponProficiencies.length > 0 ? { weaponProficiencies } : {}),
    ...(armorTraining.length > 0 ? { armorTraining } : {}),
    spellcastingAbility: spellcasting.spellcastingAbility,
    spellSlotRecovery: spellcasting.spellSlotRecovery,
    spellcastingProgression: spellcasting.spellcastingProgression,
    unarmoredDefenseAbility: null,
    lore,
    artworkKey: null,
    features,
    subclasses: [],
    choices: [],
  };
}
