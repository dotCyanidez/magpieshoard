# Feature Specification: Complete Class Features, Subclass Features & Feature Choices

**Feature Branch**: `feature/class-features`

**Created**: 2026-12-29

**Status**: Draft

**Input**: Team request: "Implement Class features and Your choices for Class under character creation. All classes are missing a large part of the features that belong to them (base class table + subclass features for all classes). Check whether the data already exists in the database so we don't make a mess, and implement all class features, subclass features and all the choices you get through the features."

## Context & Data Audit

- Class rules live in **one** data source: `apps/backend/src/db/seed/classes.json`. The Postgres `features` table is seeded from it at boot (`migrate.ts`, `onConflictDoNothing`), so extending the JSON is the only change needed — no second copy, no new tables.
- Before this feature each class had only 3–9 class features, 1–2 subclass features and 0–1 choice groups.
- Existing feature ids and choice-group ids are referenced by saved characters (`character_choices`, `character_expended_features`) and MUST be kept.
- Rules text follows the official SRD 5.2 (2024) and is written in the project's beginner-friendly plain English style. (Constitution II: data-driven, `source: srd-2024`.)

## User Scenarios & Testing *(mandatory)*

### User Story 1 – See every class and subclass feature for my level (P1)

On the Class detail step of the Character Builder, the **Class features** panel lists every feature my class has unlocked at the chosen character level, including the subclass features once the subclass unlock level is reached.

**Acceptance Scenarios**

1. **Given** Paladin at Level 1, **Then** the Class features panel lists Hit Points, Saving Throws, Lay on Hands, Spellcasting and Weapon Mastery, and no Level 2+ feature.
2. **Given** Paladin at Level 1, **Then** the panel says the subclass unlocks at Level 3 (text: `Subclass unlocks at level 3`).
3. **Given** Paladin at Level 3, **Then** the Oath of Devotion is shown as the active subclass and its Level 3 features (Sacred Weapon, Oath of Devotion Spells) are listed, each labelled with the subclass name.
4. **Given** Paladin at Level 20, **Then** every Paladin class feature and every Oath of Devotion feature is listed, in level order.

### User Story 2 – Make every choice my features give me (P1)

The **Your choices** panel shows one dropdown per choice group that is unlocked at the chosen level (class groups and active-subclass groups), and hides groups that unlock later.

**Acceptance Scenarios**

1. **Given** Fighter at Level 1, **Then** the choices are 2 skill proficiencies, 1 Fighting Style and 3 Weapon Masteries; **When** I raise the level to 4, **Then** a 4th Weapon Mastery and an Ability Score Improvement feat choice appear and Continue is disabled until they are filled.
2. **Given** two groups in the same pool (e.g. Skill Proficiency 1 and 2), **When** I pick Athletics in the first, **Then** the second does not offer Athletics.
3. **Given** a repeatable option (the Ability Score Improvement feat), **Then** it stays available in every feat group even after it was picked in another.
4. **Given** a Warlock at Level 1, **Then** the invocation dropdown does not offer invocations with a Level 2+ prerequisite.
5. **Given** I lower the level so a group is hidden, **Then** that group no longer blocks Continue and is not saved; raising the level again restores my earlier pick.
6. **Given** Ranger at Level 3, **Then** the Hunter subclass choice "Hunter's Prey" is shown.

### User Story 3 – My choices and subclass are saved on the character (P1)

**Acceptance Scenarios**

1. **Given** a Level 3+ character, **When** I save, **Then** the payload carries `subclassIndex` and `choices.subclassId` = the active subclass id. Below the unlock level both are `null`.
2. **When** I save, **Then** `choices.classChoices` contains exactly the picks of groups visible at my level (each wrapped as `[optionId]`).
3. **When** I edit an existing character, **Then** its saved subclass and class choices are restored.

## Requirements *(mandatory)*

### Contract changes (packages/domain `types/index.ts` + `contracts/openapi.yaml`)

| Type | New optional field | Meaning |
|---|---|---|
| `RulesChoiceGroupDto` | `levelRequired?: number` | Level at which the group appears. Default 1 for class groups; default `subclass.unlockLevel` for subclass groups. |
| `RulesChoiceGroupDto` | `poolId?: string` | Groups with the same `poolId` (within one class + its subclasses) cannot pick the same non-repeatable option. |
| `RulesChoiceGroupDto` | `sourceFeature?: string` | Name of the feature granting the choice (shown as a caption). |
| `RulesChoiceOptionDto` | `levelRequired?: number` | Option only offered from that level (prerequisite). Default 1. |
| `RulesChoiceOptionDto` | `repeatable?: boolean` | Never excluded by pool rules. |
| `SubclassDto` | `choices?: RulesChoiceGroupDto[]` | Choices granted by subclass features. |

`count` stays `1` for every group; a multi-pick ("choose 2 skills") is expressed as several groups sharing a `poolId`. No new endpoint: `GET /api/rules/classes` returns the fuller data.

### FR-001 Domain progression helpers (`packages/domain/src/rules/classProgression.ts`, re-exported from the package root)

```ts
export interface UnlockedFeatureEntry {
  feature: RulesFeatureDto;
  source: 'class' | 'subclass';
  level: number; // feature.levelRequired ?? 1 (class) / ?? subclass.unlockLevel (subclass)
}

/** Lowest unlockLevel among cls.subclasses, or null when the class has none. */
export function getSubclassUnlockLevel(cls: ClassDto): number | null;

/** null when no subclass has unlockLevel <= level. Otherwise the unlocked subclass whose id === preferredSubclassId, else the first unlocked subclass (array order). */
export function getUnlockedSubclass(cls: ClassDto, level: number, preferredSubclassId?: string | null): SubclassDto | null;

/** Class features with level <= `level`, then (if subclass given) subclass features with level <= `level`; sorted by level ascending, class entries before subclass entries at the same level, original order otherwise. */
export function getUnlockedClassFeatures(cls: ClassDto, subclass: SubclassDto | null, level: number): UnlockedFeatureEntry[];

/** cls.choices + (subclass?.choices ?? []) whose effective levelRequired <= level; sorted by effective level ascending, class groups before subclass groups at the same level, original order otherwise. Returned groups are the original objects (not copies). */
export function getVisibleChoiceGroups(cls: ClassDto, subclass: SubclassDto | null, level: number): RulesChoiceGroupDto[];

/** Options of `group` with (option.levelRequired ?? 1) <= level, minus non-repeatable options picked (picks[otherGroup.id]) by another group in `visibleGroups` that has the same defined poolId. A group without poolId is never filtered by picks. */
export function getAvailableChoiceOptions(group: RulesChoiceGroupDto, visibleGroups: readonly RulesChoiceGroupDto[], picks: Readonly<Record<string, string>>, level: number): RulesChoiceOptionDto[];

/** Walks visibleGroups in order and keeps picks[group.id] only when that option exists in the group, is level-eligible, and (unless repeatable) was not already kept by an earlier group with the same poolId. Groups without a valid pick are omitted. */
export function resolveEffectiveChoices(visibleGroups: readonly RulesChoiceGroupDto[], picks: Readonly<Record<string, string>>, level: number): Record<string, string>;
```

### FR-002 Tough via class feats

`CharacterDerivationEngine` (domain, `deriveCharacter.ts`) MUST also count a class choice option `tough` (e.g. picked as an Ability Score Improvement feat) for the Tough +2 HP per level bonus, like species/background choices already do. The builder's HP preview does the same using the effective class picks.

### FR-003 Builder ViewModel (`apps/frontend/src/viewmodels/builderViewModel.ts`)

New `BuilderSnapshot` fields:

| Field | Value |
|---|---|
| `selectedSubclassId: string \| null` | The raw preferred subclass id (from `setSubclass`, an edited character or a draft). |
| `activeSubclass: SubclassDto \| null` | `getUnlockedSubclass(selectedClass, previewLevel, selectedSubclassId)` (null without a class). |
| `subclassUnlockLevel: number \| null` | `getSubclassUnlockLevel(selectedClass)` (null without a class). |
| `unlockedClassFeatures: UnlockedFeatureEntry[]` | `getUnlockedClassFeatures(selectedClass, activeSubclass, previewLevel)` ([] without a class). |
| `visibleClassChoiceGroups: RulesChoiceGroupDto[]` | Visible groups, each a **copy** whose `options` = `getAvailableChoiceOptions(...)` for the current raw picks. |
| `missingClassChoiceLabels: string[]` | Labels of visible groups that have no effective pick, in visible order. |

Behaviour changes:

- `canContinueFromClass` = a class is selected AND every visible group has an effective pick (`resolveEffectiveChoices`). Hidden groups never block.
- New method `setSubclass(subclassId: string)`: ignored unless the id belongs to the selected class's subclasses; otherwise stores it as `selectedSubclassId` and notifies.
- `selectClass(otherId)` resets `selectedSubclassId` to `null` (as it already resets `classChoices`).
- `setClassChoice(groupId, optionId)` keeps working as today (raw picks are retained even when a group is hidden, so raising the level restores them).
- `buildCreatePayload()`: `subclassIndex` and `choices.subclassId` = `activeSubclass?.id ?? null`; `choices.classChoices` = `wrapChoices(effective picks)` (hidden/invalid picks are dropped).
- `characterSummary` uses effective class picks (skills, Tough).
- Editing an existing character sets `selectedSubclassId` from `detail.choices.subclassId`.
- Session drafts persist and restore `selectedSubclassId` (missing in old drafts ⇒ `null`).

### FR-004 Class detail view (`ClassDetailView.tsx`)

- **Class features** panel (`aria-label="Class features"`): Hit Points, Saving Throws, then every `unlockedClassFeatures` entry as a seamless collapsible (title = feature name, summary = feature summary). Subclass entries show the subclass name as a small label next to the title. When the class has subclasses and `previewLevel < subclassUnlockLevel`, it shows the text `Subclass unlocks at level N`.
- **Your choices** panel (`aria-label="Class choices and spells"`): when `activeSubclass` is set, a native `<select aria-label="Subclass">` listing the class's unlocked subclasses with the active one selected (calls `setSubclass`). Then one `ChoiceDropdown` per `visibleClassChoiceGroups` entry (id `class-choice-${group.id}`, label = `group.label`, options = the filtered `group.options`), each with a caption `"<sourceFeature> · Level <n>"` when `sourceFeature` is set. With zero visible groups it shows `No required choices for <Class> at level <n>.`
- The missing-choices hint lists `missingClassChoiceLabels`.
- No dice-rolling control is added (Constitution I). Gold stays reserved for hover/focus/headers (Constitution III).

### FR-005 Class data (`apps/backend/src/db/seed/classes.json`)

Every SRD class MUST contain the class features below (feature `name` exactly as listed, `levelRequired` = the level). "ASI" = a feature named `Ability Score Improvement`. Existing feature ids are kept; Evoker's existing `Sculpt Spells` moves to Level 6 (2024 rules).

| Class | Features by level |
|---|---|
| Barbarian | 1 Rage, Unarmored Defense, Weapon Mastery · 2 Danger Sense, Reckless Attack · 3 Primal Knowledge · 4 ASI · 5 Extra Attack, Fast Movement · 7 Feral Instinct, Instinctive Pounce · 8 ASI · 9 Brutal Strike · 11 Relentless Rage · 12 ASI · 13 Improved Brutal Strike · 15 Persistent Rage · 16 ASI · 17 Improved Brutal Strike · 18 Indomitable Might · 19 Epic Boon · 20 Primal Champion |
| Bard | 1 Bardic Inspiration, Spellcasting · 2 Expertise, Jack of All Trades · 4 ASI · 5 Font of Inspiration · 7 Countercharm · 8 ASI · 9 Expertise · 10 Magical Secrets · 12 ASI · 16 ASI · 18 Superior Inspiration · 19 Epic Boon · 20 Words of Creation |
| Cleric | 1 Spellcasting, Divine Order · 2 Channel Divinity · 4 ASI · 5 Sear Undead · 7 Blessed Strikes · 8 ASI · 10 Divine Intervention · 12 ASI · 14 Improved Blessed Strikes · 16 ASI · 19 Epic Boon · 20 Greater Divine Intervention |
| Druid | 1 Spellcasting, Druidic, Primal Order · 2 Wild Shape, Wild Companion · 4 ASI · 5 Wild Resurgence · 7 Elemental Fury · 8 ASI · 12 ASI · 15 Improved Elemental Fury · 16 ASI · 18 Beast Spells · 19 Epic Boon · 20 Archdruid |
| Fighter | 1 Fighting Style, Second Wind, Weapon Mastery · 2 Action Surge, Tactical Mind · 4 ASI · 5 Extra Attack, Tactical Shift · 6 ASI · 8 ASI · 9 Indomitable, Tactical Master · 11 Two Extra Attacks · 12 ASI · 13 Indomitable (Two Uses), Studied Attacks · 14 ASI · 16 ASI · 17 Action Surge (Two Uses), Indomitable (Three Uses) · 19 Epic Boon · 20 Three Extra Attacks |
| Monk | 1 Martial Arts, Unarmored Defense · 2 Monk's Focus, Unarmored Movement, Uncanny Metabolism · 3 Deflect Attacks · 4 ASI, Slow Fall · 5 Extra Attack, Stunning Strike · 6 Empowered Strikes · 7 Evasion · 8 ASI · 9 Acrobatic Movement · 10 Heightened Focus, Self-Restoration · 12 ASI · 13 Deflect Energy · 14 Disciplined Survivor · 15 Perfect Focus · 16 ASI · 18 Superior Defense · 19 Epic Boon · 20 Body and Mind |
| Paladin | 1 Lay on Hands, Spellcasting, Weapon Mastery · 2 Fighting Style, Paladin's Smite · 3 Channel Divinity · 4 ASI · 5 Extra Attack, Faithful Steed · 6 Aura of Protection · 8 ASI · 9 Abjure Foes · 10 Aura of Courage · 11 Radiant Strikes · 12 ASI · 14 Restoring Touch · 16 ASI · 18 Aura Expansion · 19 Epic Boon |
| Ranger | 1 Spellcasting, Favored Enemy, Weapon Mastery · 2 Deft Explorer, Fighting Style · 4 ASI · 5 Extra Attack · 6 Roving · 8 ASI · 9 Expertise · 10 Tireless · 12 ASI · 13 Relentless Hunter · 14 Nature's Veil · 16 ASI · 17 Precise Hunter · 18 Feral Senses · 19 Epic Boon · 20 Foe Slayer |
| Rogue | 1 Expertise, Sneak Attack, Thieves' Cant, Weapon Mastery · 2 Cunning Action · 3 Steady Aim · 4 ASI · 5 Cunning Strike, Uncanny Dodge · 6 Expertise · 7 Evasion, Reliable Talent · 8 ASI · 10 ASI · 11 Improved Cunning Strike · 12 ASI · 14 Devious Strikes · 15 Slippery Mind · 16 ASI · 18 Elusive · 19 Epic Boon · 20 Stroke of Luck |
| Sorcerer | 1 Spellcasting, Innate Sorcery · 2 Font of Magic, Metamagic · 4 ASI · 5 Sorcerous Restoration · 7 Sorcery Incarnate · 8 ASI · 10 Additional Metamagic · 12 ASI · 16 ASI · 17 Additional Metamagic · 19 Epic Boon · 20 Arcane Apotheosis |
| Warlock | 1 Eldritch Invocations, Pact Magic · 2 Magical Cunning · 4 ASI · 8 ASI · 9 Contact Patron · 11 Mystic Arcanum · 12 ASI · 13 Mystic Arcanum (Level 7 Spell) · 15 Mystic Arcanum (Level 8 Spell) · 16 ASI · 17 Mystic Arcanum (Level 9 Spell) · 19 Epic Boon · 20 Eldritch Master |
| Wizard | 1 Spellcasting, Ritual Adept, Arcane Recovery · 2 Scholar · 4 ASI · 5 Memorize Spell · 8 ASI · 12 ASI · 16 ASI · 18 Spell Mastery · 19 Epic Boon · 20 Signature Spells |

Subclass features (each subclass keeps `unlockLevel: 3`):

| Subclass (id) | Features by level |
|---|---|
| Path of the Berserker | 3 Frenzy · 6 Mindless Rage · 10 Retaliation · 14 Intimidating Presence |
| College of Lore | 3 Bonus Proficiencies, Cutting Words · 6 Magical Discoveries · 14 Peerless Skill |
| Life Domain | 3 Disciple of Life, Life Domain Spells, Preserve Life · 6 Blessed Healer · 17 Supreme Healing |
| Circle of the Land | 3 Circle of the Land Spells, Land's Aid · 6 Natural Recovery · 10 Nature's Ward · 14 Nature's Sanctuary |
| Champion | 3 Improved Critical, Remarkable Athlete · 7 Additional Fighting Style · 10 Heroic Warrior · 15 Superior Critical · 18 Survivor |
| Warrior of the Open Hand | 3 Open Hand Technique · 6 Wholeness of Body · 11 Fleet Step · 17 Quivering Palm |
| Oath of Devotion | 3 Sacred Weapon, Oath of Devotion Spells · 7 Aura of Devotion · 15 Smite of Protection · 20 Holy Nimbus |
| Hunter | 3 Hunter's Lore, Hunter's Prey · 7 Defensive Tactics · 11 Superior Hunter's Prey · 15 Superior Hunter's Defense |
| Thief | 3 Fast Hands, Second-Story Work · 9 Supreme Sneak · 13 Use Magic Device · 17 Thief's Reflexes |
| Draconic Sorcery | 3 Draconic Resilience, Draconic Spells · 6 Elemental Affinity · 14 Dragon Wings · 18 Dragon Companion |
| Fiend Patron | 3 Dark One's Blessing, Fiend Spells · 6 Dark One's Own Luck · 10 Fiendish Resilience · 14 Hurl Through Hell |
| Evoker | 3 Evocation Savant, Potent Cantrip · 6 Sculpt Spells · 10 Empowered Evocation · 14 Overchannel |

All feature ids are unique across the whole file (they are the `features` table primary key) and at most 64 characters; every feature has a non-empty `summary` and `description`.

### FR-006 Choice groups (`classes.json`)

General rules: every group `count: 1`; group ids unique within a class + its subclasses, ≤ 64 chars; option ids unique within a group; every option has a non-empty `label` and `tooltip`; every `levelRequired` is 1–20; groups granting expertise have `expertise` in their id and skill-id options; groups granting languages have `language` in their id. Skill option ids use the SRD skill ids with hyphens (`sleight-of-hand`, `animal-handling`).

**Skill proficiencies** — ids `<class>-skill`, `<class>-skill-2`, … (Level 1, `poolId: "<class>-skill"`, `sourceFeature: "Skill Proficiencies"`):

| Class | Picks | Options |
|---|---|---|
| Barbarian | 2 | animal-handling, athletics, intimidation, nature, perception, survival |
| Bard | 3 | all 18 skills |
| Cleric | 2 | history, insight, medicine, persuasion, religion |
| Druid | 2 | arcana, animal-handling, insight, medicine, nature, perception, religion, survival |
| Fighter | 2 | acrobatics, animal-handling, athletics, history, insight, intimidation, persuasion, perception, survival |
| Monk | 2 | acrobatics, athletics, history, insight, religion, stealth |
| Paladin | 2 | athletics, insight, intimidation, medicine, persuasion, religion |
| Ranger | 3 | animal-handling, athletics, insight, investigation, nature, perception, stealth, survival |
| Rogue | 4 | acrobatics, athletics, deception, insight, intimidation, investigation, perception, persuasion, sleight-of-hand, stealth |
| Sorcerer | 2 | arcana, deception, insight, intimidation, persuasion, religion |
| Warlock | 2 | arcana, deception, history, intimidation, investigation, nature, religion |
| Wizard | 2 | arcana, history, insight, investigation, medicine, nature, religion |

**Weapon Mastery** — ids `<class>-weapon-mastery`, `-2`, … (`poolId: "<class>-weapon-mastery"`, `sourceFeature: "Weapon Mastery"`); option ids are weapon ids from `items.json` that have a mastery property:

| Class | Groups by level | Weapons offered |
|---|---|---|
| Barbarian | 2 at L1, +1 at L4, +1 at L10 | Simple + Martial Melee |
| Fighter | 3 at L1, +1 at L4, +1 at L10, +1 at L16 | all |
| Paladin | 2 at L1 | all |
| Ranger | 2 at L1 | all |
| Rogue | 2 at L1 | Simple + Martial with Finesse or Light |

**Feats** (`poolId: "<class>-feat"`): one group per ASI level, id `<class>-feat-<level>`, `sourceFeature: "Ability Score Improvement"`, options include `ability-score-improvement` (`repeatable: true`) and `grappler` plus the origin feats (`magic-initiate` and `skilled` repeatable); Fighter/Paladin/Ranger also get the fighting-style feats. One group at Level 19, id `<class>-epic-boon`, `sourceFeature: "Epic Boon"`, options include all five `boon-of-*` feats. Every feat option id except `blessed-warrior` / `druidic-warrior` exists in `feats.json`.

**Fighting Style** (`poolId: "<class>-feat"`, `sourceFeature: "Fighting Style"`): `fighter-fighting-style` (L1), `paladin-fighting-style` (L2, + `blessed-warrior`), `ranger-fighting-style` (L2, + `druidic-warrior`); options include the five fighting-style feats.

**Expertise** (`poolId: "<class>-expertise"`): Rogue `rogue-expertise`, `rogue-expertise-2` (L1), `rogue-expertise-3`, `rogue-expertise-4` (L6); Bard `bard-expertise`, `-2` (L2), `-3`, `-4` (L9); Ranger `ranger-deft-explorer-expertise` (L2), `ranger-expertise`, `ranger-expertise-2` (L9); Wizard `wizard-scholar-expertise` (L2; arcana, history, investigation, medicine, nature, religion).

**Languages**: Rogue `rogue-thieves-cant-language` (L1); Ranger `ranger-language`, `ranger-language-2` (L2, `poolId: "ranger-language"`).

**Other class choices**: `cleric-order` (L1: protector, thaumaturge); `cleric-blessed-strikes` (L7: divine-strike, potent-spellcasting); `druid-primal-order` (L1: magician, warden); `druid-elemental-fury` (L7: potent-spellcasting, primal-strike); `barbarian-primal-knowledge` (L3, `poolId: "barbarian-skill"`, barbarian skill list); Sorcerer `sorcerer-metamagic`, `-2` (L2), `-3`, `-4` (L10), `-5`, `-6` (L17), `poolId: "sorcerer-metamagic"`, 10 Metamagic options; Warlock `warlock-invocation`, `-2` … `-10` at levels 1, 2, 2, 5, 5, 7, 9, 12, 15, 18, `poolId: "warlock-invocation"`, invocation options carry their SRD level prerequisite as `levelRequired` (Pact of the Blade/Chain/Tome, Armor of Shadows and Eldritch Mind have none; e.g. Agonizing Blast 2, Ascendant Step 5, Witch Sight 15).

**Subclass choices** (in `subclasses[].choices`): Hunter `hunter-prey-choice` (L3: colossus-slayer, horde-breaker) and `hunter-defensive-tactics` (L7: escape-the-horde, multiattack-defense); Champion `champion-fighting-style` (L7, `poolId: "fighter-feat"`); College of Lore `lore-bonus-proficiency`, `-2`, `-3` (L3, `poolId: "bard-skill"`, all 18 skills); Draconic Sorcery `draconic-elemental-affinity` (L6: acid, cold, fire, lightning, poison); Circle of the Land `land-circle-type` (L3: arid, polar, temperate, tropical).

Existing group ids kept: `paladin-skill`, `fighter-fighting-style`, `wizard-skill`, `rogue-expertise`, `cleric-order`, `ranger-skill`.

### FR-007 Database stays in sync with the seed (no duplicate data)

`seedDatabase` (`apps/backend/src/db/migrate.ts`) MUST upsert `features` rows by `index` (insert new ids, update `name`, `class_index`, `level`, `recharge`, `max_uses`, `summary` of existing ids) instead of skipping existing rows, so an existing database picks up corrected levels/texts (e.g. `evoker-sculpt-spells` → level 6) without duplicates. Re-running the seed is idempotent (row count unchanged).

### Out of scope

- Spell picks granted by features (Magical Secrets, Magical Discoveries, Blessed/Druidic Warrior cantrips, Mystic Arcanum) use the existing Starting Spells picker.
- Tool and instrument proficiency choices; automatic ability-score changes from the Ability Score Improvement feat (the player enters the increase on the Abilities step); scaling `maxUses` per level.

## Success Criteria

- SC-001: All 12 SRD classes list every Level 1–20 feature from FR-005, and all 12 subclasses list their features.
- SC-002: Every choice in FR-006 can be made in the builder at the right level, and saved characters keep their choices and subclass.
- SC-003: Typecheck, lint, format, unit, integration, e2e, coverage (domain ≥ 85 %) and build all pass.
