import type {
  ArchiveCategoryCardDto,
  BackgroundDto,
  CharacterCreatureDto,
  ClassDto,
  CodexArticleDto,
  CodexLevelTableDto,
  CodexWeaponPropertyLinkDto,
  CodexWeaponRowDto,
  FeatDto,
  GlossaryEntryDto,
  ItemDto,
  SpeciesDto,
  SpellDto,
} from '../types/index.js';
import { calculateProficiencyBonus } from './combat.js';
import { SpellcastingCalculator } from './spells.js';

export interface RulesCatalogBundle {
  species: readonly SpeciesDto[];
  classes: readonly ClassDto[];
  backgrounds: readonly BackgroundDto[];
  spells: readonly SpellDto[];
  items: readonly ItemDto[];
  glossary: readonly GlossaryEntryDto[];
  feats?: readonly FeatDto[];
  monsters?: readonly CharacterCreatureDto[];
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

const SRD_SOURCE_LABEL = 'SRD 5.2 (CC-BY-4.0)';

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

function sortAlphabetically<T extends { title: string }>(entries: T[]): T[] {
  return [...entries].sort((a, b) => a.title.localeCompare(b.title));
}

function toRuleArticle(entry: GlossaryEntryDto): CodexArticleDto {
  return {
    id: entry.id,
    title: entry.name,
    subtitle: entry.subtitle,
    category: 'Rules',
    archiveSection: 'Rules',
    sourceLabel: SRD_SOURCE_LABEL,
    tag: mapGlossaryToTag(entry.category),
    stats: entry.stats.map((s) => ({ ...s })),
    description: entry.description,
    collapsibles: (entry.collapsibles ?? []).map((c) => ({ ...c })),
    relatedTerms: entry.relatedTerms ? [...entry.relatedTerms] : undefined,
  };
}

function formatOrdinalLevel(slotLevel: number): string {
  if (slotLevel === 1) return '1st';
  if (slotLevel === 2) return '2nd';
  if (slotLevel === 3) return '3rd';
  return `${slotLevel}th`;
}

/**
 * Pure domain resolver powering the Magpies Hoard SRD 5.2 Archive.
 */
export class RulesCodexResolver {
  private readonly spellCalc = new SpellcastingCalculator();

  public resolveArchive(catalog: RulesCatalogBundle): ResolvedArchiveCodex {
    const glossaryTooltipById = this.buildTooltipMap(catalog.glossary);

    // 1. Rules (core glossary: conditions, rules, skills — sorted A–Z)
    const ruleEntries: CodexArticleDto[] = [];
    for (const entry of catalog.glossary) {
      if (
        entry.category === 'property' ||
        entry.category === 'mastery' ||
        entry.category === 'damage'
      ) {
        continue;
      }
      ruleEntries.push(toRuleArticle(entry));
    }

    // 2. Weapons & Armour (individual items + Simple/Martial reference tables — sorted A–Z)
    const weaponAndArmorEntries: CodexArticleDto[] = [];
    const allWeapons = catalog.items.filter((i) => i.category === 'weapon');
    for (const item of catalog.items) {
      if (item.category === 'weapon' || item.category === 'armor' || item.category === 'shield') {
        weaponAndArmorEntries.push(this.buildEquipmentArticle(item, 'Weapons & Armour'));
      }
    }
    weaponAndArmorEntries.push(
      this.buildWeaponTableArticle(
        'prof-simple-weapons',
        'Simple Weapons',
        allWeapons.filter((w) => extractWeaponCategory(w) === 'simple'),
      ),
    );
    weaponAndArmorEntries.push(
      this.buildWeaponTableArticle(
        'prof-martial-weapons',
        'Martial Weapons',
        allWeapons.filter((w) => extractWeaponCategory(w) === 'martial'),
      ),
    );

    // 3. Spells (sorted A–Z)
    const spellEntries = sortAlphabetically(
      catalog.spells.map((spell) => this.buildSpellArticle(spell)),
    );

    // 4. Classes & Subclasses (classes sorted A–Z, each subclass linked via parentClassId)
    const classAndSubclassEntries: CodexArticleDto[] = [];
    const sortedClasses = [...catalog.classes].sort((a, b) => a.name.localeCompare(b.name));
    for (const cls of sortedClasses) {
      const classArticleId = `class-${cls.id}`;
      const stats = [
        { label: 'Hit Die', value: `d${cls.hitDie}` },
        { label: 'Key Stats', value: cls.keyStats.join(' · ') },
        { label: 'Saves', value: cls.savingThrowProficiencies.join(', ') },
      ];
      if (cls.spellcastingAbility) {
        stats.push({ label: 'Spellcasting', value: cls.spellcastingAbility });
      }
      classAndSubclassEntries.push({
        id: classArticleId,
        title: cls.name,
        subtitle: 'Playable Class',
        category: 'Classes & Subclasses',
        archiveSection: 'Official Content',
        sourceLabel: SRD_SOURCE_LABEL,
        tag: `d${cls.hitDie}`,
        stats,
        description: cls.lore,
        levelTable: this.buildClassLevelTable(cls),
        collapsibles: [...cls.features]
          .sort((a, b) => (a.levelRequired ?? 1) - (b.levelRequired ?? 1))
          .map((f) => ({
            title: `${f.name} (Lv ${f.levelRequired ?? 1})`,
            summary: f.summary,
            content: f.description,
          })),
      });

      const sortedSubs = [...cls.subclasses].sort((a, b) => a.name.localeCompare(b.name));
      for (const sub of sortedSubs) {
        classAndSubclassEntries.push({
          id: `subclass-${cls.id}-${sub.id}`,
          title: sub.name,
          subtitle: `${cls.name} Subclass · Unlocks Lv ${sub.unlockLevel}`,
          category: 'Classes & Subclasses',
          archiveSection: 'Official Content',
          sourceLabel: SRD_SOURCE_LABEL,
          tag: 'Subclass',
          parentClassId: classArticleId,
          isSubclass: true,
          stats: [
            { label: 'Parent Class', value: cls.name },
            { label: 'Unlock Level', value: `Level ${sub.unlockLevel}` },
          ],
          description: sub.summary,
          collapsibles: [...sub.features]
            .sort(
              (a, b) => (a.levelRequired ?? sub.unlockLevel) - (b.levelRequired ?? sub.unlockLevel),
            )
            .map((f) => ({
              title: `${f.name} (Lv ${f.levelRequired ?? sub.unlockLevel})`,
              summary: f.summary,
              content: f.description,
            })),
        });
      }
    }

    // 5. Species (sorted A–Z)
    const speciesEntries = sortAlphabetically(
      catalog.species.map((sp) => ({
        id: `species-${sp.id}`,
        title: sp.name,
        subtitle: 'Playable Species',
        category: 'Species' as const,
        archiveSection: 'Official Content' as const,
        sourceLabel: SRD_SOURCE_LABEL,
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
      })),
    );

    // 6. Feats & Backgrounds (combined & sorted A–Z)
    const featEntries: CodexArticleDto[] = (catalog.feats ?? []).map((feat) => ({
      id: `feat-${feat.id}`,
      title: feat.name,
      subtitle: `${feat.category} Feat`,
      category: 'Feats & Backgrounds',
      archiveSection: 'Official Content',
      sourceLabel: SRD_SOURCE_LABEL,
      tag: 'Feat',
      stats: [
        { label: 'Category', value: feat.category },
        { label: 'Repeatable', value: feat.repeatable ? 'Yes' : 'No' },
      ],
      description: feat.description,
      collapsibles: [],
    }));
    const backgroundEntries: CodexArticleDto[] = catalog.backgrounds.map((bg) => ({
      id: `bg-${bg.id}`,
      title: bg.name,
      subtitle: 'Background',
      category: 'Feats & Backgrounds',
      archiveSection: 'Official Content',
      sourceLabel: SRD_SOURCE_LABEL,
      tag: 'Background',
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
    }));
    const featsAndBackgroundsEntries = sortAlphabetically([...featEntries, ...backgroundEntries]);

    // 7. Monsters (sorted A–Z)
    const monsterEntries = sortAlphabetically(
      (catalog.monsters ?? []).map((m) => ({
        id: `monster-${m.monsterId}`,
        title: m.name,
        subtitle: `${m.size} ${m.creatureType}`,
        category: 'Monsters' as const,
        archiveSection: 'Official Content' as const,
        sourceLabel: SRD_SOURCE_LABEL,
        tag: `CR ${m.challengeRating}`,
        stats: [
          { label: 'Armor Class', value: String(m.armorClass) },
          { label: 'Hit Points', value: String(m.hitPoints) },
          { label: 'Speed', value: m.speed },
          { label: 'Challenge', value: `CR ${m.challengeRating}` },
        ],
        description: m.summary ?? `${m.size} ${m.creatureType} (CR ${m.challengeRating}).`,
        collapsibles: (m.actions ?? []).map((action) => ({
          title: action.name,
          summary: 'Action',
          content: action.description,
        })),
      })),
    );

    // 8. Items (gear, pack, tool — sorted A–Z)
    const itemEntries = sortAlphabetically(
      catalog.items
        .filter((i) => i.category === 'gear' || i.category === 'pack' || i.category === 'tool')
        .map((item) => this.buildEquipmentArticle(item, 'Items')),
    );

    const sortedRules = sortAlphabetically(ruleEntries);
    const sortedWeaponsAndArmour = sortAlphabetically(weaponAndArmorEntries);

    const allEntries: CodexArticleDto[] = [
      ...sortedRules,
      ...sortedWeaponsAndArmour,
      ...spellEntries,
      ...classAndSubclassEntries,
      ...speciesEntries,
      ...featsAndBackgroundsEntries,
      ...monsterEntries,
      ...itemEntries,
    ];

    const categoryCards: ArchiveCategoryCardDto[] = [
      {
        id: 'arch-rules',
        num: '01',
        title: 'Rules',
        description:
          'Core tabletop rules, conditions, resting, skills, and glossary terms sorted alphabetically.',
        targetSection: 'Rules',
        targetCategory: 'Rules',
        firstEntryId: sortedRules[0]?.id ?? null,
      },
      {
        id: 'arch-official',
        num: '02',
        title: 'Official Content',
        description:
          'Weapons & armour, spells, classes & subclasses, species, feats & backgrounds, monsters, and items from SRD 5.2.',
        targetSection: 'Official Content',
        targetCategory: 'Weapons & Armour',
        firstEntryId: sortedWeaponsAndArmour[0]?.id ?? null,
      },
    ];

    return {
      categoryCards,
      allEntries,
      glossaryTooltipById,
    };
  }

  private buildClassLevelTable(cls: ClassDto): CodexLevelTableDto {
    const maxSlotsByLevel = Array.from({ length: 20 }, (_, i) =>
      this.spellCalc.getSpellSlotsForClass(cls.id, i + 1, cls.spellcastingProgression),
    );
    const highestSlotLevel = maxSlotsByLevel.reduce((max, slots) => {
      const keys = Object.keys(slots).map(Number);
      return Math.max(max, ...keys, 0);
    }, 0);

    const slotLevels = Array.from({ length: highestSlotLevel }, (_, i) => i + 1);
    const columns = ['Level', 'Prof. Bonus', 'Features', ...slotLevels.map(formatOrdinalLevel)];

    const rows: string[][] = [];
    for (let lv = 1; lv <= 20; lv += 1) {
      const prof = `+${calculateProficiencyBonus(lv)}`;
      const unlockedNames = cls.features
        .filter((f) => (f.levelRequired ?? 1) === lv)
        .map((f) => f.name);
      const hasSubclassUnlock = cls.subclasses.some((sc) => sc.unlockLevel === lv);
      if (hasSubclassUnlock && !unlockedNames.some((n) => /subclass/i.test(n))) {
        unlockedNames.push(`${cls.name} Subclass`);
      }
      const featureCell = unlockedNames.length > 0 ? unlockedNames.join(', ') : '—';
      const slots = maxSlotsByLevel[lv - 1] ?? {};
      const slotCells = slotLevels.map((sl) => {
        const count = slots[String(sl)] ?? 0;
        return count > 0 ? String(count) : '—';
      });
      rows.push([String(lv), prof, featureCell, ...slotCells]);
    }

    return { columns, rows };
  }

  private buildEquipmentArticle(
    item: ItemDto,
    category: 'Weapons & Armour' | 'Items',
  ): CodexArticleDto {
    const stats = [
      { label: 'Category', value: item.category.charAt(0).toUpperCase() + item.category.slice(1) },
      { label: 'Weight', value: `${item.weightLb} lb.` },
    ];
    const damageLabel =
      item.damageDice && item.damageType
        ? `${item.damageDice} ${item.damageType}`
        : (item.damageDice ?? item.properties?.damage);
    if (damageLabel) {
      stats.unshift({
        label: 'Damage',
        value: String(damageLabel),
      });
    }
    if (item.armorClassBase ?? item.properties?.acBase) {
      stats.unshift({
        label: 'Armor Class',
        value: `AC ${item.armorClassBase ?? item.properties?.acBase}`,
      });
    }
    const mastery = item.mastery ?? item.properties?.mastery;
    if (mastery) {
      stats.push({ label: 'Mastery', value: mastery });
    }
    const propsText =
      item.weaponProperties && item.weaponProperties.length > 0
        ? `Properties: ${item.weaponProperties.join(', ')}.`
        : '';
    const desc =
      item.summary?.trim() ||
      item.properties?.tooltip?.trim() ||
      propsText ||
      `${item.name} (${item.category}).`;

    return {
      id: `item-${item.id}`,
      title: item.name,
      subtitle:
        item.category === 'weapon'
          ? `${extractWeaponCategory(item) === 'martial' ? 'Martial' : 'Simple'} Weapon`
          : item.category === 'armor'
            ? 'Armor'
            : item.category === 'shield'
              ? 'Shield'
              : item.category.charAt(0).toUpperCase() + item.category.slice(1),
      category,
      archiveSection: 'Official Content',
      sourceLabel: SRD_SOURCE_LABEL,
      tag:
        item.category === 'weapon'
          ? 'Weapon'
          : item.category === 'armor'
            ? 'Armour'
            : item.category === 'shield'
              ? 'Shield'
              : item.category.charAt(0).toUpperCase() + item.category.slice(1),
      stats: stats.slice(0, 4),
      description: desc,
      collapsibles: [],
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
      subtitle: 'Weapons Overview',
      category: 'Weapons & Armour',
      archiveSection: 'Official Content',
      sourceLabel: SRD_SOURCE_LABEL,
      tag: 'Table',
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
    const levelLabel =
      spell.level === 0 ? `${spell.school} Cantrip` : `Level ${spell.level} ${spell.school}`;
    const relatedTerms = detectRelatedTerms(`${spell.duration} ${spell.description}`);
    const classNames = spell.classIds.map((c) => c.charAt(0).toUpperCase() + c.slice(1)).join(', ');

    let description = spell.description;
    let higherLevels = spell.higherLevels;

    if (!higherLevels && spell.level === 0) {
      const paragraphs = spell.description.split(/\n\n+/);
      const last = paragraphs[paragraphs.length - 1] ?? '';
      if (paragraphs.length > 1 && /5th level|11th level|17th level|damage increases/i.test(last)) {
        higherLevels = last;
        description = paragraphs.slice(0, -1).join('\n\n');
      }
    }

    return {
      id: `spell-${spell.id}`,
      title: spell.name,
      subtitle: classNames ? `${levelLabel} (${classNames})` : levelLabel,
      category: 'Spells',
      archiveSection: 'Official Content',
      sourceLabel: SRD_SOURCE_LABEL,
      tag: spell.level === 0 ? 'Cantrip' : `Lv ${spell.level}`,
      stats: [
        { label: 'Casting Time', value: spell.castingTime },
        { label: 'Range', value: spell.range },
        { label: 'Components', value: spell.components },
        { label: 'Duration', value: spell.duration },
      ],
      description,
      higherLevels,
      collapsibles: [],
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
