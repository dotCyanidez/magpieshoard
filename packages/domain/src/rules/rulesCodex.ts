import type {
  ArchiveCategoryCardDto,
  BackgroundDto,
  ClassDto,
  CodexArticleDto,
  CodexWeaponPropertyLinkDto,
  CodexWeaponRowDto,
  GlossaryEntryDto,
  ItemDto,
  SpeciesDto,
  SpellDto,
} from '../types/index.js';

export interface RulesCatalogBundle {
  species: readonly SpeciesDto[];
  classes: readonly ClassDto[];
  backgrounds: readonly BackgroundDto[];
  spells: readonly SpellDto[];
  items: readonly ItemDto[];
  glossary: readonly GlossaryEntryDto[];
}

export interface ResolvedArchiveCodex {
  categoryCards: ArchiveCategoryCardDto[];
  allEntries: CodexArticleDto[];
  glossaryTooltipById: Record<string, { title: string; summary: string }>;
}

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

const SIMPLE_WEAPON_FALLBACK_IDS = new Set([
  'dagger',
  'javelin',
  'quarterstaff',
  'shortbow',
  'club',
  'mace',
]);

function detectRelatedTerms(text: string): string[] {
  const matched: string[] = [];
  for (const matcher of RELATED_TERM_MATCHERS) {
    if (matcher.pattern.test(text)) {
      matched.push(matcher.id);
    }
  }
  return matched;
}

function normalizePropertyKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s*\([^)]*\)/g, '')
    .trim();
}

function extractWeaponCategory(item: ItemDto): 'simple' | 'martial' {
  if (item.weaponCategory) return item.weaponCategory;
  return SIMPLE_WEAPON_FALLBACK_IDS.has(item.id) ? 'simple' : 'martial';
}

function mapGlossaryToTag(category: GlossaryEntryDto['category']): string {
  switch (category) {
    case 'condition':
      return 'Condition';
    case 'skill':
      return 'Skill';
    default:
      return 'Rule';
  }
}

function toRuleArticle(entry: GlossaryEntryDto): CodexArticleDto {
  return {
    id: entry.id,
    title: entry.name,
    subtitle: entry.subtitle,
    category: 'Rules',
    tag: mapGlossaryToTag(entry.category),
    stats: entry.stats.map((s) => ({ ...s })),
    description: entry.description,
    collapsibles: (entry.collapsibles ?? []).map((c) => ({ ...c })),
    relatedTerms: entry.relatedTerms ? [...entry.relatedTerms] : undefined,
  };
}

/**
 * Pure domain resolver powering the Magpies Hoard SRD 5.2 Rules Archive Hub.
 */
export class RulesCodexResolver {
  public resolveArchive(catalog: RulesCatalogBundle): ResolvedArchiveCodex {
    const glossaryTooltipById = this.buildTooltipMap(catalog.glossary);
    const allEntries: CodexArticleDto[] = [];

    // 1. Core glossary entries (conditions, rules, skills — excluding weapon properties/masteries/damage types)
    for (const entry of catalog.glossary) {
      if (
        entry.category === 'property' ||
        entry.category === 'mastery' ||
        entry.category === 'damage'
      ) {
        continue;
      }
      allEntries.push(toRuleArticle(entry));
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

    // 6. Simple & Martial weapon reference tables (zero damage dice rolls)
    const allWeapons = catalog.items.filter((i) => i.category === 'weapon');
    allEntries.push(
      this.buildWeaponTableArticle(
        'prof-simple-weapons',
        'Simple Weapons',
        allWeapons.filter((w) => extractWeaponCategory(w) === 'simple'),
      ),
    );
    allEntries.push(
      this.buildWeaponTableArticle(
        'prof-martial-weapons',
        'Martial Weapons',
        allWeapons.filter((w) => extractWeaponCategory(w) === 'martial'),
      ),
    );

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

  private buildWeaponTableArticle(
    id: string,
    title: string,
    weapons: readonly ItemDto[],
  ): CodexArticleDto {
    const weaponRows: CodexWeaponRowDto[] = weapons.map((weapon) => {
      const damageType = weapon.damageType?.trim() || 'Physical';
      const props: CodexWeaponPropertyLinkDto[] = [];

      for (const propLabel of weapon.weaponProperties ?? []) {
        const key = normalizePropertyKey(propLabel);
        const displayLabel =
          (key === 'thrown' || key === 'ammunition') && weapon.rangeDisplay
            ? `${propLabel} (${weapon.rangeDisplay})`
            : propLabel;
        props.push({ label: displayLabel, entryId: null });
      }

      const mastery = weapon.mastery ?? weapon.properties?.mastery;
      if (mastery) {
        props.push({ label: `${mastery} (Mastery)`, entryId: null });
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
      subtitle: 'Weapons · SRD 5.2',
      category: 'Rules',
      tag: 'Weapons',
      stats: [
        { label: 'Training', value: 'Add Prof. Bonus' },
        { label: 'Category', value: title },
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
    const classNames = spell.classIds.map((c) => c.charAt(0).toUpperCase() + c.slice(1)).join(', ');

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
          summary: classNames,
          content: `Included on the SRD 5.2 spell list for: ${classNames}.`,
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
