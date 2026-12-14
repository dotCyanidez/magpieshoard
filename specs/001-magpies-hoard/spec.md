# Feature Specification: Magpies Hoard — D&D 5e (2024) Character Creator & Live Sheet

**Feature Branch**: `001-magpies-hoard`

**Created**: 2026-12-10

**Status**: Draft

**Input**: User description: "Magpies Hoard — a D&D 5e (2024 rules) Character Creator + Live Character Sheet web application designed for players rolling real physical dice at the table (no digital dice roller), following Figma V8 (Hoard Dark Gold, 26 screens), with official Wizards of the Coast D&D 5e (2024) SRD 5.2 CC-BY-4.0 content (9 species, 12 classes + 1 SRD subclass each, 4 backgrounds, 17 feats, SRD spells & gear), homebrew-ready extensible rules structure (homebrew authoring omitted in v1), public Home + Builder with Google OAuth 2.0 (+ PKCE) and email/password login required to save or view My Characters, and all 7 Live Character Sheet rail tabs navigable (4 V8 tabs fully specified, 3 deferred for content clarification)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create a Character Through the 6-Step Guided Builder (Priority: P1)

A new or returning D&D player visits the Home screen (`00 — Home`), clicks `Create a character →` without needing to log in first, and builds a complete D&D 5e (2024) character step by step across six guided stages: Species, Class, Background, Abilities, Equipment, and Summary. Throughout the builder, beginner-friendly hover tooltips explain dropdown choices and ability keywords, feature lists expand seamlessly inline, and all derived stats update automatically for physical tabletop play.

**Why this priority**: The guided 6-step character creator is the primary entry point and core value proposition of Magpies Hoard, enabling beginners to go from zero to a tabletop-ready character without flipping through rulebooks.

**Independent Test**: Can be fully tested by opening the Home screen as an unauthenticated visitor, completing all six builder steps (selecting a Species, Class, Background with story/appearance options, valid Point Buy Ability scores, Equipment, and reviewing the Summary), and verifying that all derived statistics match D&D 5e (2024) rules with zero digital dice rollers present.

**Acceptance Scenarios**:

1. **Given** a visitor is on `00 — Home`, **When** they click `Create a character →`, **Then** they enter Step I (`Species Grid`) displaying selectable species cards with artwork, and clicking a species opens its 3-column detail view (seamless inline collapsible Species Features | interactive Choice Dropdowns with gold hover tips | Lore + `Continue to Class →`).

2. **Given** a player is on Step II (`Class Grid` and `Class Detail`), **When** they select a class and inspect its 3-column detail view, **Then** the `Level 1 ▾` selector appears directly next to the class name (and does not appear in the top-right header of other builder steps), features expand seamlessly without surrounding boxes, and `Continue to Background →` advances to Step III.

3. **Given** a player is on Step III (`Background`), **When** they configure Origin/background choices and open `Your story`, **Then** `Do you use alignment?` defaults to `No` with the alignment selector hidden until toggled to `Yes`, the 6 appearance inputs (`Hair`, `Skin`, `Eyes`, `Height`, `Age`, `Gender`) are editable, and clicking `Tell us your story ↗` opens the story modal overlay without losing progress.

4. **Given** a player is on Step IV (`Abilities`), **When** they adjust any of the 6 ability steppers (`+ / −`, Base 8–15), **Then** the Point Buy budget updates immediately, all 6 stats show gold stat headers, large gold modifiers, beginner ability keywords, neutral `Score *` pills, class `★ Key Stat` badges on the chosen class's key stats, and a 6-row breakdown (`Total Score`, `Modifier`, `Base Score`, hoverable `Bonus ⓘ` showing source, `Other Modifier`, `Override Score`).

5. **Given** a player completes Step V (`Equipment`) and arrives at Step VI (`Summary`), **When** they review their character, **Then** all selected species, class, level, background, derived ability scores, proficiencies, equipment, and combat readiness numbers are accurately summarized with a `Finish & Open Sheet →` action.

---

### User Story 2 - Sign In (OAuth or Email/Password) and Manage Saved Characters ("My Characters") (Priority: P2)

A player signs in using an OAuth provider (such as **Google**) or creates/uses an email and password account so their characters are saved persistently in their personal hoard. If they built a character while unauthenticated and click `Finish & Open Sheet →` (or click `Explore your hoard` / `My Characters`), they are prompted to sign in while preserving their in-progress builder draft (including across OAuth redirects). Authenticated users can view their roster (empty state with golden d20 or populated character cards), open a character's Live Sheet, edit a character, or delete a character.

**Why this priority**: Persistent accounts with convenient OAuth login (and compliant credential security) turn a one-off builder session into a safe, reusable tabletop companion across multi-session campaigns.

**Independent Test**: Can be fully tested by building a character while logged out, clicking `Finish & Open Sheet →`, completing either Google OAuth sign-in or email/password registration, verifying the character is saved and appears in `My Characters`, logging out and back in to confirm persistence, and confirming a second user cannot see or modify the first user's characters.

**Acceptance Scenarios**:

1. **Given** an unauthenticated visitor clicks `Finish & Open Sheet →` at the end of the builder, **When** they sign in via Google OAuth or register with email and password, **Then** their in-progress character draft is preserved (even across an OAuth redirect), saved to their account, and opened directly in the Live Character Sheet.

2. **Given** a newly authenticated user with no saved characters opens `My Characters`, **When** the page loads, **Then** the empty-state hoard view (`00b — My Characters`) is displayed with a prompt to create their first character.

3. **Given** an authenticated user has one or more saved characters, **When** they open `My Characters`, **Then** each saved character card displays summary identity details (name, species, class, level) and allows opening the Live Character Sheet, editing, or deleting the character (with confirmation before deletion).

4. **Given** User A owns a saved character, **When** User B is logged in and attempts to view, edit, or delete User A's character, **Then** the system denies access and does not expose User A's character data.

---

### User Story 3 - Play at the Table Using the Live Character Sheet (Priority: P3)

During a live tabletop D&D session, an authenticated player opens their saved character into the Live Character Sheet. They use the sheet as a calm, glanceable reference while rolling physical dice: reading ability modifiers (with in-place hover tooltips), toggling Saving Throw proficiencies, checking the Skills table, adjusting Hit Points (`current / max`), tracking clickable Death Saves (`○○○ / ○○○`), changing character level via `Level 1 ▾`, and switching views via the far-right 7-tab octagonal rail (`Abilities, Senses & Saves`, `Inventory`, `Spells`, `Actions`, plus 3 additional navigable rail tabs reserved for future clarification).

**Why this priority**: The Live Character Sheet is where players spend the majority of their session time once a character is created, directly fulfilling the physical-dice tabletop experience.

**Independent Test**: Can be fully tested by opening a saved character on the Live Character Sheet, adjusting HP and Death Saves, toggling a Saving Throw proficiency, navigating across all 7 octagonal rail tabs (verifying rich content on the 4 core tabs and clean navigable views on the 3 deferred tabs), reloading the page to confirm state persistence, and verifying no digital dice roller exists anywhere.

**Acceptance Scenarios**:

1. **Given** a player opens a saved character's Live Character Sheet, **When** the default tab (`Abilities, Senses & Saves`) loads, **Then** they see the top Global Nav, `Level 1 ▾` selector, compact left Ability Score cards with in-place hover tooltips, interactive Saving Throw proficiency toggles, the Skills table, the Hit Points bar (`current / max`), Death Saves (`Saves: ○○○ / ○○○`), and the far-right 7-tab octagonal rail.

2. **Given** a player takes damage or heals at the table, **When** they update their current Hit Points or click Death Save circles, **Then** the displayed HP and Death Save states update immediately and persist across page reloads.

3. **Given** a player clicks each of the 4 core tabs on the far-right octagonal rail (`Abilities, Senses & Saves`, `Inventory`, `Spells`, `Actions`), **When** switching tabs, **Then** each tab displays the character's corresponding derived tabletop reference data (abilities/senses/saves, equipment/inventory items, prepared/known spells & slots, or combat actions/attack bonuses without any roll button).

4. **Given** a player clicks any of the remaining 3 tabs on the 7-tab octagonal rail, **When** the tab activates, **Then** the tab switches cleanly without error and presents a clearly labeled placeholder view noting that its detailed layout/content is planned for a later update.

---

### User Story 4 - Take Short and Long Rests on the Live Sheet (Priority: P4)

During or after an adventure encounter, a player triggers a Short Rest or Long Rest via the Rest modal on the Live Character Sheet to recover resources according to D&D 5e (2024) rules without manual bookkeeping errors.

**Why this priority**: Rest recovery is one of the most frequent and error-prone tabletop bookkeeping tasks for beginners; automating recovery keeps play flowing smoothly.

**Independent Test**: Can be fully tested by reducing a character's HP, expending spell slots or short-rest features, triggering Short Rest and Long Rest from the Rest modal, and verifying exact D&D 5e (2024) recovery rules and persistence.

**Acceptance Scenarios**:

1. **Given** a character has taken damage and expended rest-limited resources, **When** the player opens the Rest modal and selects **Long Rest**, **Then** current HP restores to maximum HP, expended spell slots and long/short-rest features reset, Death Saves clear, and the updated state is saved.

2. **Given** a character has taken damage or expended short-rest features, **When** the player opens the Rest modal and selects **Short Rest**, **Then** short-rest features reset, any optional Hit Dice spending updates HP cleanly up to maximum HP, and the updated state is saved.

---

### User Story 5 - Full Free-to-Use D&D 5e (2024 SRD) Catalog & Level Scaling (Priority: P5)

A player can choose from the full catalog of free-to-use D&D 5e (2024 SRD) species, classes, backgrounds, equipment, and spells, and adjust their character's level via the `Level 1 ▾` selector (on Class Detail and the Live Character Sheet) with accurate recalculation of proficiency bonus, hit points, unlocked class features, and spell slots. The underlying rules catalog is structured cleanly so homebrew entries can be supported in a future release without redesigning the builder or sheet.

**Why this priority**: Supporting the full free-to-use SRD catalog and level scaling ensures the application works for real campaigns beyond a single level-1 demo character while establishing clean architectural extensibility.

**Independent Test**: Can be fully tested by creating characters across multiple SRD species, classes, and backgrounds, changing character level (e.g., Level 1 → Level 5), and verifying that proficiency bonus, HP, features, and spell slots recalculate accurately against D&D 5e (2024 SRD) rules.

**Acceptance Scenarios**:

1. **Given** a player browses Species, Class, Background, Equipment, or Spells, **When** viewing available options, **Then** all free-to-use D&D 5e (2024 SRD) options are available with descriptions and beginner tooltips (with the featured 6 species and 6 classes prominently represented with artwork).

2. **Given** a player changes a character's level using the `Level 1 ▾` selector on Class Detail or the Live Character Sheet, **When** a new level (1–20) is selected, **Then** proficiency bonus, hit points, available class features, and spell slots recalculate automatically according to D&D 5e (2024) rules.

---

### User Story 6 - Create and Manage Custom Homebrew Content ("Homebrew Forge") (Priority: P4)

An authenticated player opens `My Homebrew` (showing the `"What will you forge next?"` empty state when empty, or their saved vault with category filters when populated), picks a creation type (`Species`, `Full Class`, `Subclass`, `Background`, `Magic Item`, or `Feat`), chooses whether to `Create from Scratch` or `Copy SRD 5.2 Template` before crafting, and builds custom D&D 5e (2024) content using shared modular mechanics modals (`Prerequisites`, `Modifiers`, `Spells`, `Options`, `Actions`, `Action Level Overrides`, `Level Scaling`, `Creatures`). Saved private homebrew entries automatically become selectable inside the owner's Character Creator.

**Why this priority**: Enables players and DMs to bring custom lineages, classes, subclasses, backgrounds, items, and feats to the table while reusing the exact same deterministic rules engine and Hoard Dark Gold UX.

**Independent Test**: Can be fully tested by opening `My Homebrew`, creating a custom Feat and Species via the Pre-Craft modal and modular attachment modals, saving them to the vault, confirming they appear in the owner's Character Creator (and NOT in another user's account), and editing/deleting them cleanly.

**Acceptance Scenarios**:

1. **Given** an authenticated user with no homebrew opens `My Homebrew`, **When** the page loads, **Then** the empty-state forge view (`HB-00`) displays `"What will you forge next?"` and `Start a new homebrew →`, which opens the 3×2 Type Hub (`HB-01`).

2. **Given** a user picks a creation type on `HB-01`, **When** they click a type card, **Then** the Pre-Craft modal (`HB-m0`) prompts them to `Create from Scratch` or `Copy SRD 5.2 Template` before entering the creator screen.

3. **Given** a user creates and saves a custom Homebrew Species, Feat, Item, Background, Subclass, or Class, **When** they open the Character Creator while logged in, **Then** their private homebrew entry appears alongside official SRD 5.2 options and calculates derived stats accurately with zero digital dice rollers.

---

### Edge Cases

- **Unauthenticated Save / Session Expiry**: If a user completes the builder while logged out (or their session expires mid-build) and clicks `Finish & Open Sheet →`, the builder draft MUST be preserved across login/registration so no selections are lost.

- **Point Buy Boundaries & Overrides**: Ability base scores MUST be constrained to 8–15 under Point Buy (27-point budget); attempting to increment beyond available points or above 15 (or decrement below 8) MUST be prevented cleanly. If an `Override Score` is entered, it takes precedence over `Base + Bonus + Other` for the final `Total Score` and `Modifier` while keeping base values intact.

- **Mid-Flow Re-Selection**: If a player navigates back from Step IV to Step I/II/III and changes their Species, Class, or Background, dependent choices (such as class skill proficiencies, background bonuses, or starting equipment) MUST re-validate or reset cleanly so invalid combinations cannot be saved.

- **Hit Points & Death Saves Boundaries**: Current HP MUST NOT drop below 0 or exceed Max HP (except via separate Temporary HP if supported); reaching 0 HP enables Death Save tracking; healing above 0 HP clears Death Save marks; marking 3 Death Save successes or 3 failures clearly indicates Stabilized or Dead status.

- **Unauthorized Character Access**: Requesting a character belonging to another user MUST return an authorization/not-found error without leaking character metadata.

- **Deferred Octagonal Rail Tabs**: Selecting any of the 3 deferred rail tabs on the Live Character Sheet MUST render a clean, styled placeholder state rather than a broken view or dead button.

- **Save Failure Recovery**: If saving a character or updating live play state fails (e.g., transient connectivity loss), the UI MUST display a clear error notice and preserve local unsaved edits so the user can retry.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001 (Physical Dice Only)**: The application MUST NOT contain any digital dice roller, click-to-roll button, randomizer trigger, or automated roll history anywhere in the user interface.

- **FR-002 (Hoard Dark Gold Visual & UX Fidelity)**: The interface MUST follow the Figma V8 (`Hoard Dark Gold`) visual language, including color semantics (gold reserved for hover info, active focus, stat headers/modifiers, and `★ Key Stat` badges — never static expanded accordions), seamless borderless inline collapsible feature rows, beginner hover tooltips on dropdown choices and compact sheet stats, and placement of `Level 1 ▾` exclusively next to the class name on Class Detail and on the Live Character Sheet.

- **FR-003 (Public Landing & Builder Access)**: Unauthenticated visitors MUST be able to view the Home screen (`00 — Home`) and complete all 6 steps of the Character Creator without prior login.

- **FR-004 (OAuth & Email/Password Authentication)**: Users MUST be able to sign in with OAuth (Google in v1, extensible to additional providers) as well as register and log in with email and password, log out, and remain authenticated across page reloads. User credentials and sensitive identity data MUST be protected in compliance with modern password hashing and data protection rules. If a Google OAuth login matches an existing email/password account and Google confirms `email_verified = true`, the system MUST automatically link Google to that account; if an OAuth-only user attempts email/password login, the system MUST display a clear message instructing them to sign in with Google.

- **FR-005 (Draft Preservation Across Auth & OAuth Redirects)**: When an unauthenticated user triggers an action requiring an account (`Finish & Open Sheet →` or saving a character), the system MUST prompt for sign-in (Google OAuth or email/password) and preserve the in-progress character draft across both inline login and external OAuth redirects so it saves seamlessly upon authentication.

- **FR-006 (Personal Character Roster & Edit Flow)**: Authenticated users MUST be able to view `My Characters` (showing the empty-state hoard view when empty, or saved character cards when populated), open any owned character in the Live Character Sheet, edit a character (reopening the 6-step Builder pre-filled in an edit session isolated from any new-character draft, preserving `live_state` and clamping `currentHp` to the new `maxHp` on save), and delete a character with confirmation.

- **FR-007 (Strict Ownership Isolation)**: Every saved character read, update, and delete operation MUST enforce that the authenticated user is the owner of that character.

- **FR-008 (Step I — Species Selection)**: Players MUST be able to browse all free-to-use D&D 5e (2024 SRD) species, inspect seamless collapsible species features, make species-specific choices via dropdowns with beginner hover tips, and read species lore.

- **FR-009 (Step II — Class Selection)**: Players MUST be able to browse all free-to-use D&D 5e (2024 SRD) classes, inspect seamless collapsible class features, adjust preview level via `Level 1 ▾` next to the class name, make class-specific choices (e.g., skill proficiencies, fighting style, starting spells) via dropdowns with beginner hover tips, and read class lore.

- **FR-010 (Step III — Background, Character Name & Story)**: Players MUST be able to select from SRD 5.2 backgrounds (`Acolyte`, `Criminal`, `Sage`, `Soldier`), view seamless collapsible background features, configure Origin/ability bonuses/proficiencies/equipment with hover tips and Origin lore popup, enter their **character name** (`1..80` chars) in `Your story`, toggle `Do you use alignment?` (`Yes / No`, defaulting to `No` with alignment hidden until `Yes`), enter 6 appearance fields (`Hair`, `Skin`, `Eyes`, `Height`, `Age`, `Gender`), and edit backstory via the `Tell us your story ↗` modal.

- **FR-011 (Step IV — Point Buy Abilities)**: Players MUST be able to allocate ability scores using 6 interactive `+ / −` steppers (Base 8–15, standard 27-point Point Buy budget), see beginner ability keywords and class `★ Key Stat` badges, and inspect the 6-row breakdown (`Total Score`, `Modifier`, `Base Score`, hoverable `Bonus ⓘ` with source breakdown, `Other Modifier`, `Override Score`).

- **FR-012 (Step V — Equipment)**: Players MUST be able to select starting equipment packages or gear from D&D 5e (2024 SRD 5.2) options appropriate to their class and background.

- **FR-013 (Step VI — Summary & Finalization)**: Players MUST be able to review a complete summary of their character's identity (with editable character name), derived combat statistics, proficiencies, features, and equipment, edit previous steps if needed, and finalize via `Finish & Open Sheet →`.

- **FR-014 (Deterministic D&D 5e 2024 Rules Calculation)**: The system MUST deterministically compute all derived character statistics (ability totals, modifiers, proficiency bonus, saving throws, skills, passive senses, hit points, armor class, initiative, spell save DC, spell attack bonus, and spell slots) from the character's selections and level.

- **FR-015 (Live Character Sheet — Core 4 Tabs)**: The Live Character Sheet MUST provide the 4 core V8 tabs via the far-right octagonal rail: `Abilities, Senses & Saves` (compact left ability cards with in-place hover tooltips, interactive Saving Throw proficiency toggles, Skills table, passive senses), `Inventory` (equipped and carried gear with AC/weight/quantity tracking), `Spells` (spellcasting stats, prepared/known spells, and trackable spell slot usage), and `Actions` (weapon attacks, class actions, and bonus actions with tabletop reference bonuses).

- **FR-016 (Live Character Sheet — 7-Tab Rail & Tabs 5–7)**: All 7 tabs on the far-right octagonal rail MUST be rendered and navigable, including Tabs 5–7 as designed in Figma V8: `Feats, Traits & Proficiencies` (`09e`: seamless inline collapsible features + proficiencies/languages grid), `Background` (`09f`: Character Bio 6 appearance fields + optional alignment + Your Story), and `Extra` (`09g-v2`: Your Creatures with inline-collapsible creature stat blocks and interactive `Mark as fav` / `Unmark` toggle).

- **FR-017 (Live Play State — HP, Death Saves & Level)**: On the Live Character Sheet, players MUST be able to adjust current Hit Points (`current / max`), toggle Death Save successes and failures (`○○○ / ○○○`), toggle Saving Throw proficiencies, and change character level via `Level 1 ▾`, with all changes persisted to the saved character.

- **FR-018 (Short & Long Rest Recovery)**: Players MUST be able to open the Rest modal from the Live Character Sheet and trigger a Short Rest or Long Rest that restores eligible HP, spell slots, Death Saves, and rest-limited feature uses according to D&D 5e (2024) rules and persists the updated state.

- **FR-019 (SRD 5.2 Rules Catalog, Homebrew Forge & Legal Attribution)**: All rules reference data MUST be modeled as structured, source-tagged reference entries (`srd-2024` or user-owned `homebrew`) covering the official **D&D 5e (2024) SRD 5.2 (CC-BY-4.0)** scope (**9 Species**, **12 Classes (L1–20) with 1 SRD Subclass each**, **4 Backgrounds**, **17 Feats**, core equipment, and SRD spells) PLUS private authenticated **Homebrew Forge** creation, editing, viewing, and deletion for `Species`, `Full Class`, `Subclass`, `Background`, `Magic Item`, and `Feat` (with pre-craft Scratch vs. Copy SRD 5.2 modal and shared modular mechanics modals). Private homebrew entries MUST be visible only to their owning user and automatically available in their Character Creator. The application footer and documentation MUST include the verbatim Wizards of the Coast CC-BY-4.0 SRD 5.2 attribution notice without extra endorsement wording.

### Key Entities *(include if feature involves data)*

- **User Account**: Represents a registered player; key attributes include unique identifier, email address, optional securely hashed password credential (for email/password accounts), linked external identity providers (e.g., Google OAuth), display name (optional), and creation timestamp. Owns zero or more Characters.

- **Character**: Represents a player's D&D 5e (2024) character; belongs to one User Account; includes identity & story fields (name, optional alignment + alignment-enabled toggle, 6 appearance fields, backstory text), rules selections (species reference, class reference, level 1–20, background reference, origin/feature choices, base ability scores 8–15, bonus allocations, other modifiers, override scores, selected equipment, prepared/known spells), and live play state (current HP, temporary HP, death save successes/failures, expended spell slots, expended feature uses, saving throw proficiency overrides).

- **Rules Reference Entry**: Structured, data-driven definition for D&D 5e (2024 SRD) game content — covering Species, Class (including level progression and key stats), Background (including Origin), Feature, Equipment Item, and Spell — each carrying a content source tag (`srd-2024`, extensible for future `homebrew`) and beginner-friendly tooltip/description text.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time user can complete the entire 6-step Character Creator from `00 — Home` through `Finish & Open Sheet →` (including account registration) in under 5 minutes without external rulebook lookup.

- **SC-002**: 100% of derived character statistics (ability modifiers, Point Buy totals, proficiency bonus, saving throws, skills, HP, AC, spell slots, and rest recovery) match official D&D 5e (2024 SRD) rules across levels 1–20 with zero calculation discrepancies.

- **SC-003**: 0 digital dice roller controls or automated roll buttons exist on any screen of the application.

- **SC-004**: 100% of character builder drafts initiated while unauthenticated survive the login/registration prompt and save intact on the first attempt.

- **SC-005**: 100% of unauthorized cross-user character access attempts are blocked, and all authenticated character state updates (HP, Death Saves, Rests, Level, Inventory, Spells) persist reliably across sessions and page reloads.

- **SC-006**: All 4 core Live Character Sheet tabs and all 7 octagonal rail navigation slots respond to user switching instantaneously (perceived latency under 200ms) with zero broken navigation states or unexpected errors.

- **SC-007**: All 26 core V8 flows (Home, Empty/Saved Roster, 6-step Builder, Story/Rest Modals, and 4-tab Live Sheet) visually conform to the Hoard Dark Gold design tokens, seamless collapsible rules, and hover tooltip guidelines on the `1280×840` desktop reference viewport.

## Assumptions

- **Target Viewport**: Desktop-first (`1280×840` reference layout from Figma V8); responsive mobile/tablet layouts are out of scope for v1.

- **Ruleset & Licensing**: v1 includes official Wizards of the Coast **System Reference Document 5.2 (SRD 5.2, CC-BY-4.0)** content: 9 Species (*Dragonborn, Dwarf, Elf, Gnome, Goliath, Halfling, Human, Orc, Tiefling*), 12 Classes (Levels 1–20) with 1 SRD Subclass each (*Berserker, Lore, Life, Land, Champion, Open Hand, Devotion, Hunter, Thief, Draconic, Fiend, Evocation*), 4 Backgrounds (*Acolyte, Criminal, Sage, Soldier*), 17 Feats, core equipment, and SRD spells. Non-SRD content (such as Aasimar or proprietary subclasses) is excluded. The required CC-BY-4.0 attribution statement is displayed in the app footer and README.

- **Homebrew Scope (v1)**: Private user-owned Homebrew Forge creation, editing, viewing, and deletion are included in v1 (prioritizing Feat, Species, and Magic Item first, followed by Background, Subclass, and Full Class); public community homebrew publishing/sharing is deferred to a future release.

- **Deferred Sheet Rail Tabs**: The far-right octagonal rail displays all 7 tabs as navigable controls, with tabs 1–4 (`Abilities, Senses & Saves`, `Inventory`, `Spells`, `Actions`) fully specified in v1 and tabs 5–7 intentionally deferred pending future content clarification (noted here for follow-up).

- **Authentication Scope**: Google OAuth sign-in (extensible to additional OAuth providers) and standard email + password registration/login are supported in v1; email verification and password-reset email delivery flows are out of scope for v1.

- **Single-Class Focus (v1)**: Characters in v1 have a single class (Levels 1–20); multiclassing is out of scope for v1.

- **Artwork Assets**: Existing Figma V8 illustrations (logo, magpie hero, featured species and class art) will be exported and bundled as static assets, with clean fallback styling for additional SRD entries that do not yet have custom artwork.
