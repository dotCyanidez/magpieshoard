import type {
  ClassDto,
  RulesChoiceGroupDto,
  RulesChoiceOptionDto,
  RulesFeatureDto,
  SubclassDto,
} from '../types/index.js';

/**
 * Class progression helpers (spec 004 FR-001).
 *
 * Pure functions that answer "what has this class unlocked at level N?" for
 * features, the subclass and the level-gated choice groups. Shared by the
 * builder ViewModel and any other consumer so the rules live in one place.
 */

export interface UnlockedFeatureEntry {
  feature: RulesFeatureDto;
  source: 'class' | 'subclass';
  level: number;
}

interface LeveledEntry<T> {
  item: T;
  level: number;
  rank: number;
}

function sortByLevel<T>(entries: LeveledEntry<T>[]): T[] {
  return [...entries]
    .sort((a, b) => a.level - b.level || a.rank - b.rank)
    .map((entry) => entry.item);
}

function optionLevel(option: RulesChoiceOptionDto): number {
  return option.levelRequired ?? 1;
}

function isOptionEligible(option: RulesChoiceOptionDto, level: number): boolean {
  return optionLevel(option) <= level;
}

/** Lowest unlockLevel among the class's subclasses, or null when it has none. */
export function getSubclassUnlockLevel(cls: ClassDto): number | null {
  if (cls.subclasses.length === 0) return null;
  return Math.min(...cls.subclasses.map((sc) => sc.unlockLevel));
}

/**
 * The subclass active at `level`: the unlocked subclass matching
 * `preferredSubclassId`, else the first unlocked one, else null.
 */
export function getUnlockedSubclass(
  cls: ClassDto,
  level: number,
  preferredSubclassId?: string | null,
): SubclassDto | null {
  const unlocked = cls.subclasses.filter((sc) => sc.unlockLevel <= level);
  if (unlocked.length === 0) return null;
  return unlocked.find((sc) => sc.id === preferredSubclassId) ?? unlocked[0] ?? null;
}

/** Class + subclass features unlocked at `level`, in level order (class first on ties). */
export function getUnlockedClassFeatures(
  cls: ClassDto,
  subclass: SubclassDto | null,
  level: number,
): UnlockedFeatureEntry[] {
  const entries: LeveledEntry<UnlockedFeatureEntry>[] = [];
  let rank = 0;
  for (const feature of cls.features) {
    const featureLevel = feature.levelRequired ?? 1;
    if (featureLevel <= level) {
      entries.push({
        item: { feature, source: 'class', level: featureLevel },
        level: featureLevel,
        rank: rank++,
      });
    }
  }
  const subclassUnlock = subclass?.unlockLevel ?? 1;
  for (const feature of subclass?.features ?? []) {
    const featureLevel = feature.levelRequired ?? subclassUnlock;
    if (featureLevel <= level) {
      entries.push({
        item: { feature, source: 'subclass', level: featureLevel },
        level: featureLevel,
        rank: rank++,
      });
    }
  }
  return sortByLevel(entries);
}

/** Class + active-subclass choice groups unlocked at `level`, in level order. */
export function getVisibleChoiceGroups(
  cls: ClassDto,
  subclass: SubclassDto | null,
  level: number,
): RulesChoiceGroupDto[] {
  const entries: LeveledEntry<RulesChoiceGroupDto>[] = [];
  let rank = 0;
  for (const group of cls.choices) {
    const groupLevel = group.levelRequired ?? 1;
    if (groupLevel <= level) entries.push({ item: group, level: groupLevel, rank: rank++ });
  }
  const subclassUnlock = subclass?.unlockLevel ?? 1;
  for (const group of subclass?.choices ?? []) {
    const groupLevel = group.levelRequired ?? subclassUnlock;
    if (groupLevel <= level) entries.push({ item: group, level: groupLevel, rank: rank++ });
  }
  return sortByLevel(entries);
}

/**
 * Options a group may offer right now: level-eligible, and not already taken
 * (non-repeatable) by another visible group in the same pool.
 */
export function getAvailableChoiceOptions(
  group: RulesChoiceGroupDto,
  visibleGroups: readonly RulesChoiceGroupDto[],
  picks: Readonly<Record<string, string>>,
  level: number,
): RulesChoiceOptionDto[] {
  const takenElsewhere = new Set<string>();
  if (group.poolId) {
    for (const other of visibleGroups) {
      if (other.id === group.id || other.poolId !== group.poolId) continue;
      const picked = picks[other.id];
      if (picked) takenElsewhere.add(picked);
    }
  }
  return group.options.filter(
    (option) =>
      isOptionEligible(option, level) && (option.repeatable || !takenElsewhere.has(option.id)),
  );
}

/**
 * The picks that actually count at `level`: one per visible group, only when
 * the option exists, is level-eligible and is not a duplicate inside its pool
 * (the earlier group wins).
 */
export function resolveEffectiveChoices(
  visibleGroups: readonly RulesChoiceGroupDto[],
  picks: Readonly<Record<string, string>>,
  level: number,
): Record<string, string> {
  const effective: Record<string, string> = {};
  const keptByPool = new Map<string, Set<string>>();
  for (const group of visibleGroups) {
    const picked = picks[group.id];
    if (!picked) continue;
    const option = group.options.find((o) => o.id === picked);
    if (!option || !isOptionEligible(option, level)) continue;
    if (group.poolId && !option.repeatable) {
      const kept = keptByPool.get(group.poolId) ?? new Set<string>();
      if (kept.has(option.id)) continue;
      kept.add(option.id);
      keptByPool.set(group.poolId, kept);
    }
    effective[group.id] = option.id;
  }
  return effective;
}
