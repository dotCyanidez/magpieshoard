# Feature Specification: Rules Reference Page

**Feature Branch**: `feature/rules`
**Created**: 2026-12-14
**Status**: Approved design (Claude Design canvas "Rules — design-forslag", board `11 — Rules`)
**Parent spec**: `specs/001-magpies-hoard/spec.md`
**Contract**: `GET /api/rules/reference` in `specs/001-magpies-hoard/contracts/openapi.yaml`
(`RulesReferenceDto` and friends in `packages/domain/src/types/index.ts`)

## User Story — Look up a rule at the table (Priority: P2)

A player in the middle of a session opens **Rules** from the global navigation, searches or
picks a chapter, and reads a plain-English explanation of a D&D 5e (2024) rule — what it does
and which number matters — without leaving the app and without any digital dice roller.

**Independent Test**: Open `/rules` signed out, search "grappled", read the Grappled condition
detail; pick the "Actions" chapter and see the 12 actions; clear the search.

### Acceptance Scenarios

1. **Given** any visitor (signed in or not), **When** they click `Rules` in the global
   navigation, **Then** `/rules` opens and the `Rules` nav link is the active link.
2. **Given** the page has loaded, **Then** it shows a Quick reference section (6 topic cards),
   a Conditions section (15 condition buttons + the detail of the selected condition) and an
   Actions section (12 actions).
3. **Given** the visitor types in the search box, **Then** only topics, conditions and actions
   whose text matches (case-insensitive) stay visible; with no match an empty state offers
   `Clear search`.
4. **Given** the visitor picks a chapter in the sidebar, **Then** only that chapter's content is
   shown; `Quick reference` shows everything again.
5. **Given** the visitor clicks a condition, **Then** its effects and how it ends are shown.
6. **Given** the visitor clicks `Read the rule` on a topic card, **Then** the card expands with
   extra detail and the button reads `Hide details`.
7. The page never offers to roll dice (Constitution I).

## Functional Requirements

- **FR-R01** `GET /api/rules/reference` is public (no auth) and returns `RulesReferenceDto` with
  `source: 'srd-2024'`, served from the SRD seed (`apps/backend/src/db/seed/rulesReference.json`)
  through `IRulesRepository.findRulesReference()` → `RulesService.getRulesReference()` →
  `RulesController`.
- **FR-R02** Chapters, in order (`id` → `name`): `conditions` → `Conditions`, `actions` →
  `Actions`, `combat` → `Combat`, `resting` → `Resting`, `spellcasting` → `Spellcasting`,
  `basics` → `The basics`.
- **FR-R03** Topics, in order (`id` / `chapterId` / `name` / `keyValue`):
  `advantage` / `basics` / `Advantage` / `2d20`;
  `difficulty-class` / `basics` / `Difficulty Class` / `DC` (with a 6-step `scale`:
  5 Very easy, 10 Easy, 15 Medium, 20 Hard, 25 Very hard, 30 Nearly impossible);
  `death-saves` / `combat` / `Death saves` / `DC 10`;
  `concentration` / `spellcasting` / `Concentration` / `CON`;
  `cover` / `combat` / `Cover` / `+2 / +5`;
  `resting` / `resting` / `Resting` / `1 h / 8 h`.
  Every topic has a non-empty `summary` and at least one `details` entry.
- **FR-R04** Conditions: exactly the 15 SRD 5.2 conditions in alphabetical order — Blinded,
  Charmed, Deafened, Exhaustion, Frightened, Grappled, Incapacitated, Invisible, Paralyzed,
  Petrified, Poisoned, Prone, Restrained, Stunned, Unconscious (`id` = lower-case name). Each has
  a non-empty `summary`, at least one effect and a non-empty `howItEnds`. Grappled's effect
  labels are `Speed 0`, `Attacks`, `Movable`, `Escape`.
- **FR-R05** Actions: exactly the 12 SRD 5.2 actions in this order — Attack, Dash, Disengage,
  Dodge, Help, Hide, Influence, Magic, Ready, Search, Study, Utilize (`id` = lower-case name),
  each with a non-empty `summary`.

## Frontend contract (3-layer MVVM)

### Model — `apps/frontend/src/models/rulesReferenceModel.ts`

```ts
export interface IRulesReferenceModel {
  getRulesReference(): Promise<RulesReferenceDto>;
}
export class RulesReferenceModel implements IRulesReferenceModel // GET /api/rules/reference via IApiClient
```

### ViewModel — `apps/frontend/src/viewmodels/rulesViewModel.ts`

`export class RulesViewModel` — `constructor(model: IRulesReferenceModel)`, plus
`export function useRulesViewModel(): { vm: RulesViewModel; state: RulesSnapshot }`.

- `subscribe(listener: () => void): () => void` — listeners are called after every state change.
- `getSnapshot(): RulesSnapshot`
- `load(): Promise<void>` — `isLoading` is `true` while fetching; on success `hasLoaded` becomes
  `true`; on failure `error` is the thrown `Error`'s message (fallback `'Failed to load rules'`)
  and a later `load()` can retry (clearing `error`).
- `setSearchQuery(query: string)`, `clearSearch()`
- `selectChapter(id: string)` — `'all'` or a chapter id; unknown ids are ignored.
- `selectCondition(id: string)` — also re-expands the condition detail.
- `toggleConditionExpanded()`
- `toggleTopic(id: string)` — expands / collapses that topic's details.

```ts
export const ALL_CHAPTER_ID = 'all';
export const POPULAR_SEARCHES = ['Grappled', 'Opportunity Attack', 'Short Rest', 'Concentration'];

export interface RulesChapterNavItem { id: string; name: string; isActive: boolean }
export interface RulesTopicView extends RulesTopicDto { isExpanded: boolean }
export interface RulesConditionChip { id: string; name: string; isSelected: boolean }

export interface RulesSnapshot {
  isLoading: boolean;
  error: string | null;
  hasLoaded: boolean;
  searchQuery: string;
  popularSearches: string[];          // POPULAR_SEARCHES
  activeChapterId: string;            // default 'all'
  chapters: RulesChapterNavItem[];    // [{ id: 'all', name: 'Quick reference' }, ...API chapters]
  topicsHeading: string;              // 'Quick reference' for 'all', else the active chapter's name
  topics: RulesTopicView[];           // visible topics
  conditions: RulesConditionChip[];   // visible conditions
  selectedCondition: RulesConditionDto | null;
  isConditionExpanded: boolean;       // default true
  actions: RulesActionDto[];          // visible actions
  resultCount: number;                // topics + conditions + actions visible
}
```

Visibility rules:

- Chapter `all` → every topic, condition and action. `conditions` → only conditions.
  `actions` → only actions. Any other chapter → only topics with that `chapterId`.
- Search (trimmed, case-insensitive substring) is AND-ed with the chapter. It matches a topic's
  `name`, `keyValue`, `summary`, `details` and `scale` labels; a condition's `name`, `summary`,
  effect `label`s / `text`s and `howItEnds`; an action's `name` and `summary`.
- `selectedCondition` = the visible condition whose id was last selected, otherwise the first
  visible condition, otherwise `null`. Exactly that chip has `isSelected: true`.

### View — `apps/frontend/src/views/pages/RulesPage.tsx`, route `/rules` (public)

- `GlobalNav`: `Rules` becomes a link to `/rules` (active styling + `aria-current="page"`).
- Header: eyebrow `THE TABLE COMPANION`, `<h1>` `Rules`, subtitle
  `D&D 5e (2024) rules in plain English. You roll the dice — we explain the numbers.`,
  badge `SRD 5.2 · CC-BY-4.0`.
- Search: `<input type="search">` labelled `Search the rules`, placeholder
  `Search the rules — e.g. grappled, short rest, advantage`. `Popular:` buttons fill the search.
- Sidebar: `<nav aria-label="Rules chapters">` of buttons with `aria-pressed` for the active
  chapter; note card `Your dice, your table.`
- Quick reference: `<h2>` = `topicsHeading`; each topic is an `<article>` with `<h3>` name,
  key value, summary (or the scale for Difficulty Class) and a `Read the rule` button
  (`aria-expanded`; reads `Hide details` when open, revealing the `details` list).
- Conditions: eyebrow `CONDITIONS · {visible count}`, `<h2>` `What's happening to me?`,
  `role="group"` `aria-label="Conditions"` of buttons (`aria-pressed` on the selected one), then
  the selected condition: `<h3>` name, `Collapse`/`Expand` button (`aria-expanded`), effects list
  (`label.` + text) and `How it ends:` line.
- Actions: eyebrow `ON YOUR TURN · {n} ACTIONS` (`ACTION` when 1), `<h2>` `Actions`, one card per
  action (`<h4>` name + summary).
- A section is only rendered when it has visible items. No results →
  `<section aria-label="No matching rules">` with `No rules match "{query}"` and a
  `Clear search` button. Loading → `Loading rules…`. Error → `role="alert"` with the message and
  a `Retry` button.
- No element anywhere offers to roll dice.
