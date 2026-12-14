import type {
  AbilityKey,
  ArchiveCategoryCardDto,
  BackgroundDto,
  ClassDto,
  CodexArticleDto,
  CodexWeaponPropertyLinkDto,
  CodexWeaponRowDto,
  EquipmentEntry,
  GlossaryEntryDto,
  ItemDto,
  ProficiencyChipDto,
  SkillKey,
  SpeciesDto,
  SpellDto,
} from '../types/index.js';
import { SRD_SKILLS } from './skills.js';

export interface RulesCatalogBundle {
  species: readonly SpeciesDto[];
  classes: readonly ClassDto[];
  backgrounds: readonly BackgroundDto[];
  spells: readonly SpellDto[];
  items: readonly ItemDto[];
  glossary: readonly GlossaryEntryDto[];
}

export interface CharacterRulesContextInput {
  name: string;
  level: number;
  species: SpeciesDto | null;
  classRules: ClassDto | null;
  background: BackgroundDto | null;
  subclassId?: string | null;
  strengthScore?: number;
  proficientSkills: readonly SkillKey[];
  proficientSaves: readonly AbilityKey[];
  knownLanguages: readonly string[];
  equipment: readonly EquipmentEntry[];
  spellIds: readonly string[];
}

export interface ResolvedCharacterRulesCodex {
  proficiencyChips: ProficiencyChipDto[];
  proficiencyArticlesById: Record<string, CodexArticleDto>;
  codexEntries: CodexArticleDto[];
  glossaryTooltipById: Record<string, { title: string; summary: string }>;
}

export interface ResolvedArchiveCodex {
  categoryCards: ArchiveCategoryCardDto[];
  allEntries: CodexArticleDto[];
  glossaryTooltipById: Record<string, { title: string; summary: string }>;
}

const ABILITY_FULL_NAME: Readonly<Record<AbilityKey, string>> = {
  STR: 'Strength',
  DEX: 'Dexterity',
  CON: 'Constitution',
  INT: 'Intelligence',
  WIS: 'Wisdom',
  CHA: 'Charisma',
};

const CORE_RULE_IDS: readonly string[] = [
  'cond-grappled',
  'cond-prone',
  'rule-concentration',
  'rule-advantage',
  'rule-short-rest',
  'rule-long-rest',
  'rule-cover',
  'rule-combat-actions',
];

const DAMAGE_TYPE_KEYWORDS: ReadonlyArray<{ keyword: RegExp; id: string }> = [
  { keyword: /\bslashing\b/i, id: 'damage-slashing' },
  { keyword: /\bpiercing\b/i, id: 'damage-piercing' },
  { keyword: /\bbludgeoning\b/i, id: 'damage-bludgeoning' },
  { keyword: /\bradiant\b/i, id: 'damage-radiant' },
  { keyword: /\bfire\b/i, id: 'damage-fire' },
  { keyword: /\bcold\b/i, id: 'damage-cold' },
  { keyword: /\blightning\b/i, id: 'damage-lightning' },
  { keyword: /\bforce\b/i, id: 'damage-force' },
  { keyword: /\bnecrotic\b/i, id: 'damage-necrotic' },
  { keyword: /\bacid\b/i, id: 'damage-acid' },
  { keyword: /\bpoison\b/i, id: 'damage-poison' },
  { keyword: /\bpsychic\b/i, id: 'damage-psychic' },
  { keyword: /\bthunder\b/i, id: 'damage-thunder' },
];

const PROPERTY_TOKEN_TO_ID: Readonly<Record<string, string>> = {
  thrown: 'prop-thrown',
  finesse: 'prop-finesse',
  versatile: 'prop-versatile',
  light: 'prop-light',
  heavy: 'prop-heavy',
  'two-handed': 'prop-two-handed',
  ammunition: 'prop-ammunition',
  reach: 'prop-reach',
};

const RELATED_TERM_MATCHERS: ReadonlyArray<{ pattern: RegExp; id: string }> = [
  { pattern: /\bconcentration\b/i, id: 'rule-concentration' },
  { pattern: /\badvantage\b|\bdisadvantage\b/i, id: 'rule-advantage' },
  { pattern: /\bgrappled\b/i, id: 'cond-grappled' },
  { pattern: /\bprone\b/i, id: 'cond-prone' },
  { pattern: /\bshort rest\b/i, id: 'rule-short-rest' },
  { pattern: /\blong rest\b/i, id: 'rule-long-rest' },
  { pattern: /\bsaving throw\b/i, id: 'rule-saving-throws' },
  { pattern: /\bcover\b/i, id: 'rule-cover' },
];

function detectRelatedTerms(text: string): string[] {
  const matched: string[] = [];
  for (const matcher of RELATED_TERM_MATCHERS) {
    if (matcher.pattern.test(text)) {
      matched.push(matcher.id);
    }
  }
  return matched;
}

const SKILL_NAME_BY_ID: Readonly<Record<string, string>> = Object.fromEntries(
  SRD_SKILLS.map((s) => [s.id, s.name]),
);

function normalizePropertyKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s*\([^)]*\)/g, '')
    .trim();
}

function extractDamageTypeFromItem(item: ItemDto): string {
  if (item.damageType && item.damageType.trim().length > 0) {
    return item.damageType.trim();
  }
  const combined = `${item.properties?.damage ?? ''} ${item.summary ?? ''}`;
  for (const entry of DAMAGE_TYPE_KEYWORDS) {
    if (entry.keyword.test(combined)) {
      const key = entry.id.replace('damage-', '');
      return key.charAt(0).toUpperCase() + key.slice(1);
    }
  }
  return 'Physical';
}

function extractPropertiesFromItem(item: ItemDto): string[] {
  if (item.weaponProperties && item.weaponProperties.length > 0) {
    return [...item.weaponProperties];
  }
  const found: string[] = [];
  const text = `${item.properties?.tooltip ?? ''} ${item.summary ?? ''}`;
  for (const key of Object.keys(PROPERTY_TOKEN_TO_ID)) {
    const pattern = new RegExp(`\\b${key}\\b`, 'i');
    if (pattern.test(text)) {
      found.push(
        key
          .split('-')
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
          .join('-'),
      );
    }
  }
  return found;
}

function extractWeaponCategory(item: ItemDto): 'simple' | 'martial' {
  if (item.weaponCategory) return item.weaponCategory;
  const simpleIds = new Set(['dagger', 'javelin', 'quarterstaff', 'shortbow', 'club', 'mace']);
  return simpleIds.has(item.id) ? 'simple' : 'martial';
}

function mapGlossaryToCodexCategory(
  category: GlossaryEntryDto['category'],
): CodexArticleDto['category'] {
  switch (category) {
    case 'property':
    case 'mastery':
      return 'Properties';
    case 'damage':
      return 'Damage';
    case 'condition':
    case 'rule':
    case 'skill':
      return 'Rules';
  }
}

function mapGlossaryToTag(category: GlossaryEntryDto['category']): string {
  switch (category) {
    case 'property':
      return 'Property';
    case 'mastery':
      return 'Mastery';
    case 'damage':
      return 'Damage';
    case 'condition':
      return 'Condition';
    case 'skill':
      return 'Skill';
    case 'rule':
      return 'Rule';
  }
}

function toCodexArticle(
  entry: GlossaryEntryDto,
  categoryOverride?: CodexArticleDto['category'],
): CodexArticleDto {
  return {
    id: entry.id,
    title: entry.name,
    subtitle: entry.subtitle,
    category: categoryOverride ?? mapGlossaryToCodexCategory(entry.category),
    tag: mapGlossaryToTag(entry.category),
    stats: entry.stats.map((s) => ({ ...s })),
    description: entry.description,
    collapsibles: (entry.collapsibles ?? []).map((c) => ({ ...c })),
    relatedTerms: entry.relatedTerms ? [...entry.relatedTerms] : undefined,
  };
}

/**
 * Pure domain resolver powering the Magpies Hoard Rules Encyclopedia & Split Codex.
 * Strictly separates left-card Character Proficiencies from right-pane Split Codex rules
 * and dynamically adapts weapon properties, damage types, and carry/throw scaling.
 */
export class RulesCodexResolver {
  public resolveForCharacter(
    context: CharacterRulesContextInput,
    catalog: RulesCatalogBundle,
  ): ResolvedCharacterRulesCodex {
    const glossaryById = new Map(catalog.glossary.map((g) => [g.id, g]));
    const spellsById = new Map(catalog.spells.map((spell) => [spell.id, spell]));
    const glossaryTooltipById = this.buildTooltipMap(catalog.glossary);

    const proficiencyChips: ProficiencyChipDto[] = [];
    const proficiencyArticlesById: Record<string, CodexArticleDto> = {};

    // 1. Left Card: Weapons Proficiency (no damage rolls — only Name, Damage Type, Properties)
    const weaponProfs = context.classRules?.weaponProficiencies ?? ['Simple Weapons'];
    const allWeapons = catalog.items.filter((i) => i.category === 'weapon');

    for (const label of weaponProfs) {
      const normalized = label.toLowerCase();
      if (normalized.includes('simple')) {
        const entryId = 'prof-simple-weapons';
        proficiencyChips.push({
          id: entryId,
          label: 'Simple Weapons',
          group: 'Weapons',
          targetEntryId: entryId,
        });
        proficiencyArticlesById[entryId] = this.buildWeaponProficiencyArticle(
          entryId,
          'Simple Weapons',
          'Weapon Proficiency · SRD 5.2',
          context.classRules?.name ?? 'Character',
          allWeapons.filter((w) => extractWeaponCategory(w) === 'simple'),
        );
      } else if (normalized.includes('martial')) {
        const entryId = 'prof-martial-weapons';
        proficiencyChips.push({
          id: entryId,
          label: 'Martial Weapons',
          group: 'Weapons',
          targetEntryId: entryId,
        });
        proficiencyArticlesById[entryId] = this.buildWeaponProficiencyArticle(
          entryId,
          'Martial Weapons',
          'Weapon Proficiency · SRD 5.2',
          context.classRules?.name ?? 'Character',
          allWeapons.filter((w) => extractWeaponCategory(w) === 'martial'),
        );
      } else {
        const entryId = `prof-weapon-${normalized.replace(/[^a-z0-9]+/g, '-')}`;
        proficiencyChips.push({
          id: entryId,
          label,
          group: 'Weapons',
          targetEntryId: entryId,
        });
        proficiencyArticlesById[entryId] = this.buildWeaponProficiencyArticle(
          entryId,
          label,
          'Weapon Proficiency · SRD 5.2',
          context.classRules?.name ?? 'Character',
          allWeapons.filter(
            (w) =>
              extractWeaponCategory(w) === 'simple' ||
              extractPropertiesFromItem(w).some((p) => /finesse|light/i.test(p)),
          ),
        );
      }
    }

    // 2. Left Card: Armor Training
    const armorTraining = context.classRules?.armorTraining ?? [];
    if (armorTraining.length > 0) {
      const armorGlossary = glossaryById.get('rule-armor-training');
      const armorArticle: CodexArticleDto = armorGlossary
        ? toCodexArticle(armorGlossary, 'Proficiency')
        : {
            id: 'rule-armor-training',
            title: 'Armor & Shields',
            subtitle: 'Armor Training · SRD 5.2',
            category: 'Proficiency',
            tag: 'Armor',
            stats: [
              { label: 'Light', value: 'Base + DEX' },
              { label: 'Medium', value: 'Base + DEX (max 2)' },
              { label: 'Heavy', value: 'Flat AC (No DEX)' },
              { label: 'Shield', value: '+2 AC' },
            ],
            description:
              'Armor training lets you wear armor and carry a shield without penalties to your d20 Tests or spellcasting.',
            collapsibles: [],
          };
      proficiencyArticlesById['rule-armor-training'] = armorArticle;

      for (const training of armorTraining) {
        proficiencyChips.push({
          id: `prof-armor-${training.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          label: training,
          group: 'Armor',
          targetEntryId: 'rule-armor-training',
        });
      }
    }

    // 3. Left Card: Skills
    const uniqueSkills = Array.from(new Set(context.proficientSkills));
    for (const skillId of uniqueSkills) {
      const entryId = `skill-${skillId}`;
      const skillGlossary = glossaryById.get(entryId);
      const skillName = SKILL_NAME_BY_ID[skillId] ?? skillId;
      proficiencyChips.push({
        id: entryId,
        label: skillName,
        group: 'Skills',
        targetEntryId: entryId,
      });
      proficiencyArticlesById[entryId] = skillGlossary
        ? toCodexArticle(skillGlossary, 'Proficiency')
        : {
            id: entryId,
            title: skillName,
            subtitle: 'Skill Proficiency · SRD 5.2',
            category: 'Proficiency',
            tag: 'Skill',
            stats: [{ label: 'Roll', value: 'd20 + Ability + Prof.' }],
            description: `Proficiency in ${skillName} lets you add your Proficiency Bonus to ability checks using this skill.`,
            collapsibles: [],
          };
    }

    // 4. Left Card: Saving Throws
    const savesGlossary = glossaryById.get('rule-saving-throws');
    proficiencyArticlesById['rule-saving-throws'] = savesGlossary
      ? toCodexArticle(savesGlossary, 'Proficiency')
      : {
          id: 'rule-saving-throws',
          title: 'Saving Throws',
          subtitle: 'Core d20 Test · SRD 5.2',
          category: 'Proficiency',
          tag: 'Core',
          stats: [
            { label: 'Formula', value: 'd20 + Ability + Prof.' },
            { label: 'Target', value: 'Save DC' },
          ],
          description:
            'An instant response to resist a threat like a spell, trap, or poison. Proficient saves add your Proficiency Bonus.',
          collapsibles: [],
        };

    const uniqueSaves = Array.from(new Set(context.proficientSaves));
    for (const saveKey of uniqueSaves) {
      proficiencyChips.push({
        id: `prof-save-${saveKey.toLowerCase()}`,
        label: ABILITY_FULL_NAME[saveKey],
        group: 'Saving Throws',
        targetEntryId: 'rule-saving-throws',
      });
    }

    // 5. Left Card: Languages (if present)
    const languagesGlossary = glossaryById.get('rule-languages');
    if (context.knownLanguages.length > 0 && languagesGlossary) {
      proficiencyArticlesById['rule-languages'] = toCodexArticle(languagesGlossary, 'Proficiency');
      for (const lang of Array.from(new Set(context.knownLanguages))) {
        proficiencyChips.push({
          id: `prof-lang-${lang.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          label: lang,
          group: 'Languages',
          targetEntryId: 'rule-languages',
        });
      }
    }

    // =========================================================================
    // RIGHT 3/5 SPLIT CODEX LIST (NO proficiencies, weapon properties, or damage types)
    // =========================================================================
    const codexEntries: CodexArticleDto[] = [];
    const addedIds = new Set<string>();

    const pushUnique = (article: CodexArticleDto | null) => {
      if (!article || addedIds.has(article.id)) return;
      addedIds.add(article.id);
      codexEntries.push(article);
    };

    // A. Spells (prepared/known or class-available in builder)
    const resolvedSpells: SpellDto[] = [];
    for (const spellId of Array.from(new Set(context.spellIds))) {
      const found = spellsById.get(spellId);
      if (found) resolvedSpells.push(found);
    }
    if (resolvedSpells.length === 0 && context.classRules?.spellcastingAbility) {
      const classSpells = catalog.spells
        .filter((s) => s.classIds.includes(context.classRules!.id) && s.level <= 1)
        .slice(0, 6);
      resolvedSpells.push(...classSpells);
    }

    // B. Features (Species + Class up to level + Subclass + Background Origin Feat)
    const unlockedFeatures: Array<{
      id: string;
      name: string;
      subtitle: string;
      tag: string;
      summary: string;
      description: string;
      recharge?: 'short_rest' | 'long_rest' | null;
      levelRequired?: number;
    }> = [];

    if (context.classRules) {
      for (const feat of context.classRules.features) {
        if ((feat.levelRequired ?? 1) <= context.level) {
          unlockedFeatures.push({
            id: `feat-${feat.id}`,
            name: feat.name,
            subtitle: `${context.classRules.name} · Level ${feat.levelRequired ?? 1}`,
            tag: 'Feature',
            summary: feat.summary,
            description: feat.description,
            recharge: feat.recharge,
            levelRequired: feat.levelRequired,
          });
        }
      }
      const activeSubclass =
        context.classRules.subclasses.find((sc) => sc.id === context.subclassId) ??
        (context.level >= (context.classRules.subclasses[0]?.unlockLevel ?? 3)
          ? context.classRules.subclasses[0]
          : undefined);
      if (activeSubclass && context.level >= activeSubclass.unlockLevel) {
        for (const feat of activeSubclass.features) {
          if ((feat.levelRequired ?? activeSubclass.unlockLevel) <= context.level) {
            unlockedFeatures.push({
              id: `feat-${feat.id}`,
              name: feat.name,
              subtitle: `${activeSubclass.name} · Level ${feat.levelRequired ?? activeSubclass.unlockLevel}`,
              tag: 'Subclass',
              summary: feat.summary,
              description: feat.description,
              recharge: feat.recharge,
              levelRequired: feat.levelRequired,
            });
          }
        }
      }
    }

    if (context.species) {
      for (const feat of context.species.features) {
        unlockedFeatures.push({
          id: `feat-${feat.id}`,
          name: feat.name,
          subtitle: `${context.species.name} Species Trait`,
          tag: 'Trait',
          summary: feat.summary,
          description: feat.description,
        });
      }
    }

    if (context.background) {
      for (const feat of context.background.features) {
        unlockedFeatures.push({
          id: `feat-${feat.id}`,
          name: feat.name,
          subtitle: `${context.background.name} · Origin Feat`,
          tag: 'Origin',
          summary: feat.summary,
          description: feat.description,
        });
      }
    }

    // Push Spells
    for (const spell of resolvedSpells) {
      pushUnique(this.buildSpellArticle(spell));
    }

    // Push Features
    for (const feat of unlockedFeatures) {
      const stats: Array<{ label: string; value: string }> = [{ label: 'Source', value: feat.tag }];
      if (feat.levelRequired) {
        stats.push({ label: 'Unlocks', value: `Level ${feat.levelRequired}` });
      }
      if (feat.recharge) {
        stats.push({
          label: 'Recovery',
          value: feat.recharge === 'short_rest' ? 'Short Rest' : 'Long Rest',
        });
      }
      const relatedTerms = detectRelatedTerms(`${feat.summary} ${feat.description}`);
      pushUnique({
        id: feat.id,
        title: feat.name,
        subtitle: feat.subtitle,
        category: 'Features',
        tag: feat.tag,
        stats,
        description: feat.description,
        collapsibles: [],
        relatedTerms: relatedTerms.length > 0 ? relatedTerms : undefined,
      });
    }

    // C. Core Tabletop Rules
    for (const coreId of CORE_RULE_IDS) {
      const raw = glossaryById.get(coreId);
      if (raw) pushUnique(toCodexArticle(raw, 'Rules'));
    }

    return {
      proficiencyChips,
      proficiencyArticlesById,
      codexEntries,
      glossaryTooltipById,
    };
  }

  public resolveArchive(catalog: RulesCatalogBundle): ResolvedArchiveCodex {
    const glossaryTooltipById = this.buildTooltipMap(catalog.glossary);
    const allEntries: CodexArticleDto[] = [];

    // 1. Glossary entries (core rules, conditions, and skills — excluding weapon properties/masteries/damage types)
    for (const entry of catalog.glossary) {
      if (
        entry.category === 'property' ||
        entry.category === 'mastery' ||
        entry.category === 'damage'
      ) {
        continue;
      }
      allEntries.push(toCodexArticle(entry));
    }

    // 2. Spells
    for (const spell of catalog.spells) {
      allEntries.push(this.buildSpellArticle(spell));
    }

    // 3. Classes
    for (const cls of catalog.classes) {
      const stats = [
        { label: 'Hit Die', value: `d${cls.hitDie}` },
        { label: 'Key Stats', value: cls.keyStats.join(' · ') },
        { label: 'Saves', value: cls.savingThrowProficiencies.join(', ') },
      ];
      if (cls.spellcastingAbility) {
        stats.push({ label: 'Spellcasting', value: cls.spellcastingAbility });
      }
      allEntries.push({
        id: `class-${cls.id}`,
        title: cls.name,
        subtitle: 'Playable Class · SRD 5.2',
        category: 'Classes',
        tag: `d${cls.hitDie}`,
        stats,
        description: cls.lore,
        collapsibles: cls.features.map((f) => ({
          title: `${f.name} (Lv ${f.levelRequired ?? 1})`,
          summary: f.summary,
          content: f.description,
        })),
      });
    }

    // 4. Species
    for (const sp of catalog.species) {
      allEntries.push({
        id: `species-${sp.id}`,
        title: sp.name,
        subtitle: 'Playable Species · SRD 5.2',
        category: 'Species',
        tag: `${sp.speedFt} ft`,
        stats: [
          { label: 'Size', value: sp.size },
          { label: 'Speed', value: `${sp.speedFt} ft` },
          { label: 'Languages', value: (sp.languages ?? ['Common']).join(', ') },
        ],
        description: sp.lore,
        collapsibles: sp.features.map((f) => ({
          title: f.name,
          summary: f.summary,
          content: f.description,
        })),
      });
    }

    // 5. Backgrounds
    for (const bg of catalog.backgrounds) {
      allEntries.push({
        id: `bg-${bg.id}`,
        title: bg.name,
        subtitle: 'Background · SRD 5.2',
        category: 'Backgrounds',
        tag: 'Origin',
        stats: [
          { label: 'Origin Feat', value: bg.originFeatName },
          { label: 'Ability Options', value: bg.abilityBonusOptions.join(' · ') },
        ],
        description: bg.originLore,
        collapsibles: bg.features.map((f) => ({
          title: f.name,
          summary: f.summary,
          content: f.description,
        })),
      });
    }

    // 6. Weapon tables in Archive as well
    const allWeapons = catalog.items.filter((i) => i.category === 'weapon');
    const simpleArticle = this.buildWeaponProficiencyArticle(
      'prof-simple-weapons',
      'Simple Weapons',
      'Weapons · SRD 5.2',
      'Simple Weapons',
      allWeapons.filter((w) => extractWeaponCategory(w) === 'simple'),
    );
    simpleArticle.category = 'Rules';
    simpleArticle.tag = 'Weapons';
    allEntries.push(simpleArticle);

    const martialArticle = this.buildWeaponProficiencyArticle(
      'prof-martial-weapons',
      'Martial Weapons',
      'Weapons · SRD 5.2',
      'Martial Weapons',
      allWeapons.filter((w) => extractWeaponCategory(w) === 'martial'),
    );
    martialArticle.category = 'Rules';
    martialArticle.tag = 'Weapons';
    allEntries.push(martialArticle);

    const firstByCat = (cat: CodexArticleDto['category']) =>
      allEntries.find((e) => e.category === cat)?.id ?? null;

    const categoryCards: ArchiveCategoryCardDto[] = [
      {
        id: 'arch-glossary',
        num: '01',
        title: 'Rules Glossary',
        description: 'Conditions, Actions, Resting & d20 Tests',
        targetCategory: 'Rules',
        firstEntryId: 'cond-grappled',
      },
      {
        id: 'arch-spells',
        num: '02',
        title: 'Spells',
        description: 'SRD 5.2 spells by level, school & class',
        targetCategory: 'Spells',
        firstEntryId: firstByCat('Spells'),
      },
      {
        id: 'arch-classes',
        num: '03',
        title: 'Classes',
        description: `${catalog.classes.length} playable classes & Level 1–20 features`,
        targetCategory: 'Classes',
        firstEntryId: firstByCat('Classes'),
      },
      {
        id: 'arch-species',
        num: '04',
        title: 'Species',
        description: `${catalog.species.length} playable SRD 5.2 species & traits`,
        targetCategory: 'Species',
        firstEntryId: firstByCat('Species'),
      },
      {
        id: 'arch-backgrounds',
        num: '05',
        title: 'Backgrounds',
        description: `${catalog.backgrounds.length} origins & Origin Feats`,
        targetCategory: 'Backgrounds',
        firstEntryId: firstByCat('Backgrounds'),
      },
      {
        id: 'arch-weapons',
        num: '06',
        title: 'Weapons & Armor',
        description: 'Simple & Martial weapons + Armor training rules',
        targetCategory: 'Rules',
        firstEntryId: 'prof-martial-weapons',
      },
    ];

    return {
      categoryCards,
      allEntries,
      glossaryTooltipById,
    };
  }

  private buildWeaponProficiencyArticle(
    id: string,
    title: string,
    subtitle: string,
    sourceLabel: string,
    weapons: readonly ItemDto[],
  ): CodexArticleDto {
    const weaponRows: CodexWeaponRowDto[] = weapons.map((weapon) => {
      const damageType = extractDamageTypeFromItem(weapon);
      const props: CodexWeaponPropertyLinkDto[] = [];

      for (const propLabel of extractPropertiesFromItem(weapon)) {
        const key = normalizePropertyKey(propLabel);
        const displayLabel =
          key === 'thrown' && weapon.rangeDisplay
            ? `Thrown (${weapon.rangeDisplay})`
            : key === 'ammunition' && weapon.rangeDisplay
              ? `Ammunition (${weapon.rangeDisplay})`
              : propLabel;
        props.push({
          label: displayLabel,
          entryId: null,
        });
      }

      const mastery = weapon.mastery ?? weapon.properties?.mastery;
      if (mastery) {
        props.push({
          label: `${mastery} (Mastery)`,
          entryId: null,
        });
      }

      return {
        id: weapon.id,
        name: weapon.name,
        damageType,
        damageTypeEntryId: null,
        properties: props,
      };
    });

    return {
      id,
      title,
      subtitle,
      category: 'Proficiency',
      tag: 'Weapons',
      stats: [
        { label: 'Training', value: 'Add Prof. Bonus' },
        { label: 'Source', value: sourceLabel },
      ],
      description:
        'Proficiency allows you to add your Proficiency Bonus to attack rolls with these weapons.',
      weaponRows,
      collapsibles: [],
    };
  }

  private buildSpellArticle(spell: SpellDto): CodexArticleDto {
    const levelLabel = spell.level === 0 ? 'Cantrip' : `Level ${spell.level}`;
    const relatedTerms = detectRelatedTerms(`${spell.duration} ${spell.description}`);
    return {
      id: `spell-${spell.id}`,
      title: spell.name,
      subtitle: `${levelLabel} ${spell.school}`,
      category: 'Spells',
      tag: spell.level === 0 ? 'Cantrip' : `Lv ${spell.level}`,
      stats: [
        { label: 'Casting', value: spell.castingTime },
        { label: 'Range', value: spell.range },
        { label: 'Components', value: spell.components },
        { label: 'Duration', value: spell.duration },
      ],
      description: spell.description,
      collapsibles: [
        {
          title: 'Available Classes',
          summary: spell.classIds.map((c) => c.charAt(0).toUpperCase() + c.slice(1)).join(', '),
          content: `Included on the SRD 5.2 spell list for: ${spell.classIds
            .map((c) => c.charAt(0).toUpperCase() + c.slice(1))
            .join(', ')}.`,
        },
      ],
      relatedTerms: relatedTerms.length > 0 ? relatedTerms : undefined,
    };
  }

  private buildTooltipMap(
    glossary: readonly GlossaryEntryDto[],
  ): Record<string, { title: string; summary: string }> {
    const map: Record<string, { title: string; summary: string }> = {};
    for (const g of glossary) {
      map[g.id] = { title: g.name, summary: g.summary };
    }
    return map;
  }
}
