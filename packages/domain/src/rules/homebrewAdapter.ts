import type {
  AbilityKey,
  ClassDto,
  FeatCategory,
  FeatDto,
  HomebrewEntryDto,
  RulesChoiceGroupDto,
  RulesChoiceOptionDto,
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

export const SRD_STANDARD_LANGUAGES: readonly RulesChoiceOptionDto[] = [
  {
    id: 'common-sign-language',
    label: 'Common Sign Language',
    tooltip: 'A widely understood visual language used across settlements and trade routes.',
  },
  {
    id: 'draconic',
    label: 'Draconic',
    tooltip: 'The ancient tongue of dragons, dragonborn, and arcane scholarship.',
  },
  {
    id: 'dwarvish',
    label: 'Dwarvish',
    tooltip: 'Spoken by dwarves, known for its crisp consonants and runic script.',
  },
  {
    id: 'elvish',
    label: 'Elvish',
    tooltip: 'A fluid, melodic language shared by elves and steeped in poetry and magic.',
  },
  {
    id: 'giant',
    label: 'Giant',
    tooltip: 'The booming language of giants, goliaths, and mountain folk.',
  },
  {
    id: 'gnomish',
    label: 'Gnomish',
    tooltip: 'A lively language prized by gnomes for technical manuals and folklore.',
  },
  {
    id: 'goblin',
    label: 'Goblin',
    tooltip: 'Spoken by goblins, hobgoblins, and bugbears across wild frontiers.',
  },
  {
    id: 'halfling',
    label: 'Halfling',
    tooltip: 'A warm, conversational tongue spoken among halfling communities.',
  },
  {
    id: 'orc',
    label: 'Orc',
    tooltip: 'A direct, forceful language spoken by orcs and borderland clans.',
  },
];

export function createLanguageChoices(
  extraLanguages: readonly RulesChoiceOptionDto[] = [],
): RulesChoiceGroupDto[] {
  const seen = new Set<string>();
  const options: RulesChoiceOptionDto[] = [];
  for (const lang of [...SRD_STANDARD_LANGUAGES, ...extraLanguages]) {
    const key = lang.id.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      options.push(lang);
    }
  }
  return [
    {
      id: 'species-language-1',
      label: 'Language 1',
      count: 1,
      required: true,
      options,
    },
    {
      id: 'species-language-2',
      label: 'Language 2',
      count: 1,
      required: true,
      options,
    },
  ];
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
  const choices: RulesChoiceGroupDto[] = [];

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

    // If a homebrew trait defines attached options (e.g. subspecies/lineage choices), expose them in Builder
    const attachments = trait.attachments as Record<string, unknown> | undefined;
    const rawOptions = Array.isArray(attachments?.options) ? attachments.options : [];
    const mappedOptions: RulesChoiceOptionDto[] = [];
    for (let j = 0; j < rawOptions.length; j += 1) {
      const opt = rawOptions[j] as Record<string, unknown> | null;
      if (!opt || typeof opt !== 'object') continue;
      const optLabel = typeof opt.label === 'string' ? opt.label.trim() : '';
      if (!optLabel) continue;
      const optDetail =
        typeof opt.detail === 'string' && opt.detail.trim() ? opt.detail.trim() : optLabel;
      const optId =
        typeof opt.id === 'string' && opt.id.trim() ? opt.id.trim() : `${id}-opt-${j + 1}`;
      mappedOptions.push({
        id: optId,
        label: optLabel,
        tooltip: summarizeText(optDetail, optLabel),
        detailSummary: summarizeText(optDetail, optLabel),
        detailDescription: optDetail,
      });
    }
    if (mappedOptions.length > 0) {
      choices.push({
        id: `${id}-choice`,
        label: name,
        count: 1,
        required: true,
        options: mappedOptions,
      });
    }
  }

  // Ensure every homebrew species also has the standard 2024 Language feature & 2 extra language choices
  if (
    !features.some(
      (f) => f.name.toLowerCase() === 'language' || f.name.toLowerCase() === 'languages',
    )
  ) {
    features.push({
      id: `${entry.id}-language`,
      name: 'Language',
      summary: 'Common + 2 extra languages of your choice.',
      description:
        'All characters know Common by default and can choose 2 extra languages from the standard language list (including homebrew languages).',
    });
  }
  choices.push(...createLanguageChoices());

  return {
    id: entry.id,
    name: entry.name,
    source: 'homebrew',
    speedFt,
    size,
    lore,
    artworkKey: null,
    languages: ['Common'],
    features,
    choices,
  };
}

/**
 * Pure adapter converting a user-owned Homebrew Forge Feat entry
 * into the canonical `FeatDto` consumed by Character Builder (e.g. Human Versatile).
 */
export function mapHomebrewFeatToFeatDto(entry: HomebrewEntryDto): FeatDto {
  const payload = entry.payload ?? {};
  const rawCategory =
    typeof payload.category === 'string' ? payload.category.toLowerCase() : 'origin';
  const category: FeatCategory =
    rawCategory === 'general' || rawCategory === 'fighting_style' || rawCategory === 'epic_boon'
      ? rawCategory
      : 'origin';
  const description = entry.description.trim() || entry.shortDescription?.trim() || entry.name;
  const summary = entry.shortDescription?.trim() || summarizeText(description, entry.name);
  return {
    id: entry.id,
    name: entry.name,
    category,
    repeatable: Boolean(payload.repeatable),
    summary,
    description,
    source: 'homebrew',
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
