import type {
  ClassDto,
  FeatDto,
  ItemDto,
  RulesChoiceGroupDto,
  RulesFeatureDto,
  SubclassDto,
} from '@magpies-hoard/domain';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

/**
 * Spec 004 (feature/class-features) — FR-005 class & subclass features and
 * FR-006 level-gated choice groups, verified through GET /api/rules/classes.
 */

const ASI = 'Ability Score Improvement';

type LevelTable = Record<number, string[]>;

// FR-005 — class features by level (names exactly as listed in the spec).
const CLASS_FEATURES: Record<string, LevelTable> = {
  barbarian: {
    1: ['Rage', 'Unarmored Defense', 'Weapon Mastery'],
    2: ['Danger Sense', 'Reckless Attack'],
    3: ['Primal Knowledge'],
    4: [ASI],
    5: ['Extra Attack', 'Fast Movement'],
    7: ['Feral Instinct', 'Instinctive Pounce'],
    8: [ASI],
    9: ['Brutal Strike'],
    11: ['Relentless Rage'],
    12: [ASI],
    13: ['Improved Brutal Strike'],
    15: ['Persistent Rage'],
    16: [ASI],
    17: ['Improved Brutal Strike'],
    18: ['Indomitable Might'],
    19: ['Epic Boon'],
    20: ['Primal Champion'],
  },
  bard: {
    1: ['Bardic Inspiration', 'Spellcasting'],
    2: ['Expertise', 'Jack of All Trades'],
    4: [ASI],
    5: ['Font of Inspiration'],
    7: ['Countercharm'],
    8: [ASI],
    9: ['Expertise'],
    10: ['Magical Secrets'],
    12: [ASI],
    16: [ASI],
    18: ['Superior Inspiration'],
    19: ['Epic Boon'],
    20: ['Words of Creation'],
  },
  cleric: {
    1: ['Spellcasting', 'Divine Order'],
    2: ['Channel Divinity'],
    4: [ASI],
    5: ['Sear Undead'],
    7: ['Blessed Strikes'],
    8: [ASI],
    10: ['Divine Intervention'],
    12: [ASI],
    14: ['Improved Blessed Strikes'],
    16: [ASI],
    19: ['Epic Boon'],
    20: ['Greater Divine Intervention'],
  },
  druid: {
    1: ['Spellcasting', 'Druidic', 'Primal Order'],
    2: ['Wild Shape', 'Wild Companion'],
    4: [ASI],
    5: ['Wild Resurgence'],
    7: ['Elemental Fury'],
    8: [ASI],
    12: [ASI],
    15: ['Improved Elemental Fury'],
    16: [ASI],
    18: ['Beast Spells'],
    19: ['Epic Boon'],
    20: ['Archdruid'],
  },
  fighter: {
    1: ['Fighting Style', 'Second Wind', 'Weapon Mastery'],
    2: ['Action Surge', 'Tactical Mind'],
    4: [ASI],
    5: ['Extra Attack', 'Tactical Shift'],
    6: [ASI],
    8: [ASI],
    9: ['Indomitable', 'Tactical Master'],
    11: ['Two Extra Attacks'],
    12: [ASI],
    13: ['Indomitable (Two Uses)', 'Studied Attacks'],
    14: [ASI],
    16: [ASI],
    17: ['Action Surge (Two Uses)', 'Indomitable (Three Uses)'],
    19: ['Epic Boon'],
    20: ['Three Extra Attacks'],
  },
  monk: {
    1: ['Martial Arts', 'Unarmored Defense'],
    2: ["Monk's Focus", 'Unarmored Movement', 'Uncanny Metabolism'],
    3: ['Deflect Attacks'],
    4: [ASI, 'Slow Fall'],
    5: ['Extra Attack', 'Stunning Strike'],
    6: ['Empowered Strikes'],
    7: ['Evasion'],
    8: [ASI],
    9: ['Acrobatic Movement'],
    10: ['Heightened Focus', 'Self-Restoration'],
    12: [ASI],
    13: ['Deflect Energy'],
    14: ['Disciplined Survivor'],
    15: ['Perfect Focus'],
    16: [ASI],
    18: ['Superior Defense'],
    19: ['Epic Boon'],
    20: ['Body and Mind'],
  },
  paladin: {
    1: ['Lay on Hands', 'Spellcasting', 'Weapon Mastery'],
    2: ['Fighting Style', "Paladin's Smite"],
    3: ['Channel Divinity'],
    4: [ASI],
    5: ['Extra Attack', 'Faithful Steed'],
    6: ['Aura of Protection'],
    8: [ASI],
    9: ['Abjure Foes'],
    10: ['Aura of Courage'],
    11: ['Radiant Strikes'],
    12: [ASI],
    14: ['Restoring Touch'],
    16: [ASI],
    18: ['Aura Expansion'],
    19: ['Epic Boon'],
  },
  ranger: {
    1: ['Spellcasting', 'Favored Enemy', 'Weapon Mastery'],
    2: ['Deft Explorer', 'Fighting Style'],
    4: [ASI],
    5: ['Extra Attack'],
    6: ['Roving'],
    8: [ASI],
    9: ['Expertise'],
    10: ['Tireless'],
    12: [ASI],
    13: ['Relentless Hunter'],
    14: ["Nature's Veil"],
    16: [ASI],
    17: ['Precise Hunter'],
    18: ['Feral Senses'],
    19: ['Epic Boon'],
    20: ['Foe Slayer'],
  },
  rogue: {
    1: ['Expertise', 'Sneak Attack', "Thieves' Cant", 'Weapon Mastery'],
    2: ['Cunning Action'],
    3: ['Steady Aim'],
    4: [ASI],
    5: ['Cunning Strike', 'Uncanny Dodge'],
    6: ['Expertise'],
    7: ['Evasion', 'Reliable Talent'],
    8: [ASI],
    10: [ASI],
    11: ['Improved Cunning Strike'],
    12: [ASI],
    14: ['Devious Strikes'],
    15: ['Slippery Mind'],
    16: [ASI],
    18: ['Elusive'],
    19: ['Epic Boon'],
    20: ['Stroke of Luck'],
  },
  sorcerer: {
    1: ['Spellcasting', 'Innate Sorcery'],
    2: ['Font of Magic', 'Metamagic'],
    4: [ASI],
    5: ['Sorcerous Restoration'],
    7: ['Sorcery Incarnate'],
    8: [ASI],
    10: ['Additional Metamagic'],
    12: [ASI],
    16: [ASI],
    17: ['Additional Metamagic'],
    19: ['Epic Boon'],
    20: ['Arcane Apotheosis'],
  },
  warlock: {
    1: ['Eldritch Invocations', 'Pact Magic'],
    2: ['Magical Cunning'],
    4: [ASI],
    8: [ASI],
    9: ['Contact Patron'],
    11: ['Mystic Arcanum'],
    12: [ASI],
    13: ['Mystic Arcanum (Level 7 Spell)'],
    15: ['Mystic Arcanum (Level 8 Spell)'],
    16: [ASI],
    17: ['Mystic Arcanum (Level 9 Spell)'],
    19: ['Epic Boon'],
    20: ['Eldritch Master'],
  },
  wizard: {
    1: ['Spellcasting', 'Ritual Adept', 'Arcane Recovery'],
    2: ['Scholar'],
    4: [ASI],
    5: ['Memorize Spell'],
    8: [ASI],
    12: [ASI],
    16: [ASI],
    18: ['Spell Mastery'],
    19: ['Epic Boon'],
    20: ['Signature Spells'],
  },
};

// FR-005 — subclass features by level (each subclass keeps unlockLevel 3).
const SUBCLASS_FEATURES: Record<string, { classId: string; name: string; levels: LevelTable }> = {
  'path-of-the-berserker': {
    classId: 'barbarian',
    name: 'Path of the Berserker',
    levels: {
      3: ['Frenzy'],
      6: ['Mindless Rage'],
      10: ['Retaliation'],
      14: ['Intimidating Presence'],
    },
  },
  'college-of-lore': {
    classId: 'bard',
    name: 'College of Lore',
    levels: {
      3: ['Bonus Proficiencies', 'Cutting Words'],
      6: ['Magical Discoveries'],
      14: ['Peerless Skill'],
    },
  },
  'life-domain': {
    classId: 'cleric',
    name: 'Life Domain',
    levels: {
      3: ['Disciple of Life', 'Life Domain Spells', 'Preserve Life'],
      6: ['Blessed Healer'],
      17: ['Supreme Healing'],
    },
  },
  'circle-of-the-land': {
    classId: 'druid',
    name: 'Circle of the Land',
    levels: {
      3: ['Circle of the Land Spells', "Land's Aid"],
      6: ['Natural Recovery'],
      10: ["Nature's Ward"],
      14: ["Nature's Sanctuary"],
    },
  },
  champion: {
    classId: 'fighter',
    name: 'Champion',
    levels: {
      3: ['Improved Critical', 'Remarkable Athlete'],
      7: ['Additional Fighting Style'],
      10: ['Heroic Warrior'],
      15: ['Superior Critical'],
      18: ['Survivor'],
    },
  },
  'warrior-of-the-open-hand': {
    classId: 'monk',
    name: 'Warrior of the Open Hand',
    levels: {
      3: ['Open Hand Technique'],
      6: ['Wholeness of Body'],
      11: ['Fleet Step'],
      17: ['Quivering Palm'],
    },
  },
  'oath-of-devotion': {
    classId: 'paladin',
    name: 'Oath of Devotion',
    levels: {
      3: ['Sacred Weapon', 'Oath of Devotion Spells'],
      7: ['Aura of Devotion'],
      15: ['Smite of Protection'],
      20: ['Holy Nimbus'],
    },
  },
  hunter: {
    classId: 'ranger',
    name: 'Hunter',
    levels: {
      3: ["Hunter's Lore", "Hunter's Prey"],
      7: ['Defensive Tactics'],
      11: ["Superior Hunter's Prey"],
      15: ["Superior Hunter's Defense"],
    },
  },
  thief: {
    classId: 'rogue',
    name: 'Thief',
    levels: {
      3: ['Fast Hands', 'Second-Story Work'],
      9: ['Supreme Sneak'],
      13: ['Use Magic Device'],
      17: ["Thief's Reflexes"],
    },
  },
  'draconic-sorcery': {
    classId: 'sorcerer',
    name: 'Draconic Sorcery',
    levels: {
      3: ['Draconic Resilience', 'Draconic Spells'],
      6: ['Elemental Affinity'],
      14: ['Dragon Wings'],
      18: ['Dragon Companion'],
    },
  },
  'fiend-patron': {
    classId: 'warlock',
    name: 'Fiend Patron',
    levels: {
      3: ["Dark One's Blessing", 'Fiend Spells'],
      6: ["Dark One's Own Luck"],
      10: ['Fiendish Resilience'],
      14: ['Hurl Through Hell'],
    },
  },
  evoker: {
    classId: 'wizard',
    name: 'Evoker',
    levels: {
      3: ['Evocation Savant', 'Potent Cantrip'],
      6: ['Sculpt Spells'],
      10: ['Empowered Evocation'],
      14: ['Overchannel'],
    },
  },
};

// Feature ids that existed before this feature (referenced by saved characters):
// id -> [owner (class or subclass id), name, level].
const EXISTING_FEATURE_IDS: Record<string, [string, string, number]> = {
  'paladin-lay-on-hands': ['paladin', 'Lay on Hands', 1],
  'paladin-spellcasting': ['paladin', 'Spellcasting', 1],
  'paladin-divine-smite': ['paladin', "Paladin's Smite", 2],
  'paladin-channel-divinity': ['paladin', 'Channel Divinity', 3],
  'paladin-extra-attack': ['paladin', 'Extra Attack', 5],
  'paladin-aura-of-protection': ['paladin', 'Aura of Protection', 6],
  'paladin-radiant-strikes': ['paladin', 'Radiant Strikes', 11],
  'paladin-restoring-touch': ['paladin', 'Restoring Touch', 14],
  'paladin-epic-boon': ['paladin', 'Epic Boon', 19],
  'devotion-sacred-weapon': ['oath-of-devotion', 'Sacred Weapon', 3],
  'devotion-holy-nimbus': ['oath-of-devotion', 'Holy Nimbus', 20],
  'fighter-second-wind': ['fighter', 'Second Wind', 1],
  'fighter-action-surge': ['fighter', 'Action Surge', 2],
  'fighter-extra-attack': ['fighter', 'Extra Attack', 5],
  'fighter-indomitable': ['fighter', 'Indomitable', 9],
  'champion-improved-critical': ['champion', 'Improved Critical', 3],
  'wizard-spellcasting': ['wizard', 'Spellcasting', 1],
  'wizard-arcane-recovery': ['wizard', 'Arcane Recovery', 1],
  'wizard-memorize-spell': ['wizard', 'Memorize Spell', 5],
  'wizard-spell-mastery': ['wizard', 'Spell Mastery', 18],
  'wizard-signature-spells': ['wizard', 'Signature Spells', 20],
  'evoker-sculpt-spells': ['evoker', 'Sculpt Spells', 6],
  'rogue-sneak-attack': ['rogue', 'Sneak Attack', 1],
  'rogue-cunning-action': ['rogue', 'Cunning Action', 2],
  'rogue-uncanny-dodge': ['rogue', 'Uncanny Dodge', 5],
  'rogue-evasion': ['rogue', 'Evasion', 7],
  'rogue-stroke-of-luck': ['rogue', 'Stroke of Luck', 20],
  'thief-fast-hands': ['thief', 'Fast Hands', 3],
  'cleric-spellcasting': ['cleric', 'Spellcasting', 1],
  'cleric-divine-order': ['cleric', 'Divine Order', 1],
  'cleric-channel-divinity': ['cleric', 'Channel Divinity', 2],
  'cleric-divine-intervention': ['cleric', 'Divine Intervention', 10],
  'life-disciple-of-life': ['life-domain', 'Disciple of Life', 3],
  'ranger-favored-enemy': ['ranger', 'Favored Enemy', 1],
  'ranger-deft-explorer': ['ranger', 'Deft Explorer', 2],
  'ranger-extra-attack': ['ranger', 'Extra Attack', 5],
  'ranger-natures-veil': ['ranger', "Nature's Veil", 14],
  'hunter-prey': ['hunter', "Hunter's Prey", 3],
  'barbarian-rage': ['barbarian', 'Rage', 1],
  'barbarian-unarmored-defense': ['barbarian', 'Unarmored Defense', 1],
  'barbarian-reckless-attack': ['barbarian', 'Reckless Attack', 2],
  'barbarian-extra-attack': ['barbarian', 'Extra Attack', 5],
  'barbarian-primal-champion': ['barbarian', 'Primal Champion', 20],
  'berserker-frenzy': ['path-of-the-berserker', 'Frenzy', 3],
  'bard-inspiration': ['bard', 'Bardic Inspiration', 1],
  'bard-font-of-inspiration': ['bard', 'Font of Inspiration', 5],
  'bard-magical-secrets': ['bard', 'Magical Secrets', 10],
  'lore-cutting-words': ['college-of-lore', 'Cutting Words', 3],
  'druid-primal-order': ['druid', 'Primal Order', 1],
  'druid-wild-shape': ['druid', 'Wild Shape', 2],
  'druid-wild-resurgence': ['druid', 'Wild Resurgence', 5],
  'druid-archdruid': ['druid', 'Archdruid', 20],
  'land-aid': ['circle-of-the-land', "Land's Aid", 3],
  'monk-martial-arts': ['monk', 'Martial Arts', 1],
  'monk-unarmored-defense': ['monk', 'Unarmored Defense', 1],
  'monk-focus': ['monk', "Monk's Focus", 2],
  'monk-extra-attack': ['monk', 'Extra Attack', 5],
  'open-hand-technique': ['warrior-of-the-open-hand', 'Open Hand Technique', 3],
  'sorcerer-innate-sorcery': ['sorcerer', 'Innate Sorcery', 1],
  'sorcerer-metamagic': ['sorcerer', 'Metamagic', 2],
  'sorcerer-arcane-apotheosis': ['sorcerer', 'Arcane Apotheosis', 20],
  'draconic-resilience': ['draconic-sorcery', 'Draconic Resilience', 3],
  'warlock-pact-magic': ['warlock', 'Pact Magic', 1],
  'warlock-eldritch-invocations': ['warlock', 'Eldritch Invocations', 1],
  'warlock-magical-cunning': ['warlock', 'Magical Cunning', 2],
  'warlock-mystic-arcanum': ['warlock', 'Mystic Arcanum', 11],
  'fiend-dark-ones-blessing': ['fiend-patron', "Dark One's Blessing", 3],
};

const EXISTING_GROUP_IDS: Array<[string, string]> = [
  ['paladin', 'paladin-skill'],
  ['fighter', 'fighter-fighting-style'],
  ['wizard', 'wizard-skill'],
  ['rogue', 'rogue-expertise'],
  ['cleric', 'cleric-order'],
  ['ranger', 'ranger-skill'],
];

const ALL_SKILLS = [
  'acrobatics',
  'animal-handling',
  'arcana',
  'athletics',
  'deception',
  'history',
  'insight',
  'intimidation',
  'investigation',
  'medicine',
  'nature',
  'perception',
  'performance',
  'persuasion',
  'religion',
  'sleight-of-hand',
  'stealth',
  'survival',
];

// FR-006 — skill proficiency groups: picks + allowed options.
const SKILL_GROUPS: Record<string, { picks: number; options: string[] }> = {
  barbarian: {
    picks: 2,
    options: ['animal-handling', 'athletics', 'intimidation', 'nature', 'perception', 'survival'],
  },
  bard: { picks: 3, options: ALL_SKILLS },
  cleric: { picks: 2, options: ['history', 'insight', 'medicine', 'persuasion', 'religion'] },
  druid: {
    picks: 2,
    options: [
      'arcana',
      'animal-handling',
      'insight',
      'medicine',
      'nature',
      'perception',
      'religion',
      'survival',
    ],
  },
  fighter: {
    picks: 2,
    options: [
      'acrobatics',
      'animal-handling',
      'athletics',
      'history',
      'insight',
      'intimidation',
      'persuasion',
      'perception',
      'survival',
    ],
  },
  monk: {
    picks: 2,
    options: ['acrobatics', 'athletics', 'history', 'insight', 'religion', 'stealth'],
  },
  paladin: {
    picks: 2,
    options: ['athletics', 'insight', 'intimidation', 'medicine', 'persuasion', 'religion'],
  },
  ranger: {
    picks: 3,
    options: [
      'animal-handling',
      'athletics',
      'insight',
      'investigation',
      'nature',
      'perception',
      'stealth',
      'survival',
    ],
  },
  rogue: {
    picks: 4,
    options: [
      'acrobatics',
      'athletics',
      'deception',
      'insight',
      'intimidation',
      'investigation',
      'perception',
      'persuasion',
      'sleight-of-hand',
      'stealth',
    ],
  },
  sorcerer: {
    picks: 2,
    options: ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion'],
  },
  warlock: {
    picks: 2,
    options: [
      'arcana',
      'deception',
      'history',
      'intimidation',
      'investigation',
      'nature',
      'religion',
    ],
  },
  wizard: {
    picks: 2,
    options: ['arcana', 'history', 'insight', 'investigation', 'medicine', 'nature', 'religion'],
  },
};

// SRD 5.2 weapon table (category + properties relevant to mastery eligibility).
const SIMPLE_MELEE = [
  'club',
  'dagger',
  'greatclub',
  'handaxe',
  'javelin',
  'light-hammer',
  'mace',
  'quarterstaff',
  'sickle',
  'spear',
];
const SIMPLE_RANGED = ['dart', 'light-crossbow', 'shortbow', 'sling'];
const MARTIAL_MELEE = [
  'battleaxe',
  'flail',
  'glaive',
  'greataxe',
  'greatsword',
  'halberd',
  'lance',
  'longsword',
  'maul',
  'morningstar',
  'pike',
  'rapier',
  'scimitar',
  'shortsword',
  'trident',
  'warhammer',
  'war-pick',
  'whip',
];
const MARTIAL_RANGED = [
  'blowgun',
  'hand-crossbow',
  'heavy-crossbow',
  'longbow',
  'musket',
  'pistol',
];
// Martial weapons with the Finesse or Light property (Rogue Weapon Mastery eligibility).
const MARTIAL_FINESSE_OR_LIGHT = ['rapier', 'scimitar', 'shortsword', 'whip', 'hand-crossbow'];

type WeaponScope = 'all' | 'simple+martial-melee' | 'simple+martial-finesse-light';

// FR-006 — weapon mastery groups: levels of each group (in id order) + allowed weapons.
const WEAPON_MASTERY: Record<string, { levels: number[]; scope: WeaponScope }> = {
  barbarian: { levels: [1, 1, 4, 10], scope: 'simple+martial-melee' },
  fighter: { levels: [1, 1, 1, 4, 10, 16], scope: 'all' },
  paladin: { levels: [1, 1], scope: 'all' },
  ranger: { levels: [1, 1], scope: 'all' },
  rogue: { levels: [1, 1], scope: 'simple+martial-finesse-light' },
};

const ORIGIN_FEATS = [
  'alert',
  'magic-initiate-cleric',
  'magic-initiate-druid',
  'magic-initiate-wizard',
  'savage-attacker',
  'skilled',
  'tough',
];
const FIGHTING_STYLE_FEATS = [
  'archery',
  'defense',
  'dueling',
  'great-weapon-fighting',
  'two-weapon-fighting',
];
const EPIC_BOONS = [
  'boon-of-combat-prowess',
  'boon-of-dimensional-travel',
  'boon-of-fate',
  'boon-of-irresistible-offense',
  'boon-of-spell-recall',
];
const NON_CATALOG_FEAT_OPTIONS = new Set(['blessed-warrior', 'druidic-warrior']);
const MARTIAL_FEAT_CLASSES = new Set(['fighter', 'paladin', 'ranger']);

// FR-006 — expertise groups: [group id, level].
const EXPERTISE_GROUPS: Record<string, Array<[string, number]>> = {
  rogue: [
    ['rogue-expertise', 1],
    ['rogue-expertise-2', 1],
    ['rogue-expertise-3', 6],
    ['rogue-expertise-4', 6],
  ],
  bard: [
    ['bard-expertise', 2],
    ['bard-expertise-2', 2],
    ['bard-expertise-3', 9],
    ['bard-expertise-4', 9],
  ],
  ranger: [
    ['ranger-deft-explorer-expertise', 2],
    ['ranger-expertise', 9],
    ['ranger-expertise-2', 9],
  ],
  wizard: [['wizard-scholar-expertise', 2]],
};

const METAMAGIC_NAMES = [
  'Careful Spell',
  'Distant Spell',
  'Empowered Spell',
  'Extended Spell',
  'Heightened Spell',
  'Quickened Spell',
  'Seeking Spell',
  'Subtle Spell',
  'Transmuted Spell',
  'Twinned Spell',
];

const INVOCATION_LEVELS = [1, 2, 2, 5, 5, 7, 9, 12, 15, 18];
// SRD 5.2 Eldritch Invocation level prerequisites. Required ids are always checked;
// the others are checked when present.
const REQUIRED_INVOCATION_PREREQS: Record<string, number> = {
  'pact-of-the-blade': 1,
  'pact-of-the-chain': 1,
  'pact-of-the-tome': 1,
  'armor-of-shadows': 1,
  'eldritch-mind': 1,
  'agonizing-blast': 2,
  'ascendant-step': 5,
  'witch-sight': 15,
};
const OPTIONAL_INVOCATION_PREREQS: Record<string, number> = {
  'devils-sight': 2,
  'eldritch-spear': 2,
  'fiendish-vigor': 2,
  'lessons-of-the-first-ones': 2,
  'mask-of-many-faces': 2,
  'misty-visions': 2,
  'otherworldly-leap': 2,
  'repelling-blast': 2,
  'eldritch-smite': 5,
  'gaze-of-two-minds': 5,
  'gift-of-the-depths': 5,
  'investment-of-the-chain-master': 5,
  'master-of-myriad-forms': 5,
  'one-with-shadows': 5,
  'thirsting-blade': 5,
  'whispers-of-the-grave': 7,
  'gift-of-the-protectors': 9,
  lifedrinker: 9,
  'visions-of-distant-realms': 9,
  'devouring-blade': 12,
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const sorted = (values: readonly string[]): string[] => [...values].sort();
const optionIds = (group: RulesChoiceGroupDto): string[] => group.options.map((o) => o.id);
const classLevel = (f: RulesFeatureDto): number => f.levelRequired ?? 1;
const subclassLevel = (f: RulesFeatureDto, sc: SubclassDto): number =>
  f.levelRequired ?? sc.unlockLevel;
const classGroupLevel = (g: RulesChoiceGroupDto): number => g.levelRequired ?? 1;
const subclassGroupLevel = (g: RulesChoiceGroupDto, sc: SubclassDto): number =>
  g.levelRequired ?? sc.unlockLevel;

/** Groups matching `<base>`, `<base>-2`, `<base>-3`, … sorted by suffix. */
function numberedGroups(groups: readonly RulesChoiceGroupDto[], base: string) {
  const pattern = new RegExp(`^${base}(?:-(\\d+))?$`);
  return groups
    .map((g) => ({ g, m: pattern.exec(g.id) }))
    .filter((x): x is { g: RulesChoiceGroupDto; m: RegExpExecArray } => x.m !== null)
    .map(({ g, m }) => ({ g, n: m[1] ? Number(m[1]) : 1 }))
    .sort((a, b) => a.n - b.n);
}

function expectFeatureTable(
  features: readonly RulesFeatureDto[],
  table: LevelTable,
  levelOf: (f: RulesFeatureDto) => number,
  owner: string,
): void {
  const missing: string[] = [];
  for (const [levelStr, names] of Object.entries(table)) {
    const level = Number(levelStr);
    for (const name of names) {
      const expectedCount = names.filter((n) => n === name).length;
      const actualCount = features.filter((f) => f.name === name && levelOf(f) === level).length;
      if (actualCount < expectedCount) missing.push(`${owner}: L${level} ${name}`);
    }
  }
  expect(missing).toEqual([]);
}

function allGroupsOf(cls: ClassDto): RulesChoiceGroupDto[] {
  return [...cls.choices, ...cls.subclasses.flatMap((sc) => sc.choices ?? [])];
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Spec 004 — GET /api/rules/classes: complete class & subclass features (FR-005)', () => {
  const app = createApp();
  let classes: ClassDto[] = [];
  const byId = (id: string): ClassDto => {
    const cls = classes.find((c) => c.id === id);
    expect(cls, `class ${id}`).toBeDefined();
    return cls!;
  };

  beforeAll(async () => {
    const res = await request(app).get('/api/rules/classes');
    expect(res.status).toBe(200);
    classes = res.body as ClassDto[];
  });

  it.each(Object.keys(CLASS_FEATURES))(
    '%s lists every class feature at its level (FR-005)',
    (classId) => {
      const cls = byId(classId);
      expectFeatureTable(cls.features, CLASS_FEATURES[classId]!, classLevel, classId);
    },
  );

  it.each(Object.keys(CLASS_FEATURES))(
    '%s has one Ability Score Improvement feature per ASI level',
    (classId) => {
      const cls = byId(classId);
      const expectedAsiLevels = Object.entries(CLASS_FEATURES[classId]!)
        .filter(([, names]) => names.includes(ASI))
        .map(([lv]) => Number(lv));
      const actualAsiLevels = cls.features
        .filter((f) => f.name === ASI)
        .map(classLevel)
        .sort((a, b) => a - b);
      expect(actualAsiLevels).toEqual(expectedAsiLevels);
    },
  );

  it.each(Object.keys(SUBCLASS_FEATURES))(
    'subclass %s keeps unlockLevel 3 and lists every subclass feature at its level',
    (subclassId) => {
      const spec = SUBCLASS_FEATURES[subclassId]!;
      const cls = byId(spec.classId);
      const sc = cls.subclasses.find((s) => s.id === subclassId);
      expect(sc, `subclass ${subclassId}`).toBeDefined();
      expect(sc!.name).toBe(spec.name);
      expect(sc!.unlockLevel).toBe(3);
      expectFeatureTable(sc!.features, spec.levels, (f) => subclassLevel(f, sc!), subclassId);
    },
  );

  it('keeps every pre-existing feature id with its name and level (Sculpt Spells moves to 6)', () => {
    const problems: string[] = [];
    for (const [featureId, [owner, name, level]] of Object.entries(EXISTING_FEATURE_IDS)) {
      const cls = classes.find((c) => c.id === owner);
      const sc = classes.flatMap((c) => c.subclasses).find((s) => s.id === owner);
      const feature = cls
        ? cls.features.find((f) => f.id === featureId)
        : sc?.features.find((f) => f.id === featureId);
      if (!feature) {
        problems.push(`${featureId} missing from ${owner}`);
        continue;
      }
      const actualLevel = cls ? classLevel(feature) : subclassLevel(feature, sc!);
      if (feature.name !== name) problems.push(`${featureId} name ${feature.name} != ${name}`);
      if (actualLevel !== level) problems.push(`${featureId} level ${actualLevel} != ${level}`);
    }
    expect(problems).toEqual([]);
  });

  it('Evoker Sculpt Spells is a Level 6 feature', () => {
    const evoker = byId('wizard').subclasses.find((s) => s.id === 'evoker');
    const sculpt = evoker?.features.find((f) => f.id === 'evoker-sculpt-spells');
    expect(sculpt?.levelRequired).toBe(6);
  });

  it('feature ids are unique across all classes and subclasses and at most 64 characters', () => {
    const allIds = classes.flatMap((c) => [
      ...c.features.map((f) => f.id),
      ...c.subclasses.flatMap((sc) => sc.features.map((f) => f.id)),
    ]);
    const duplicates = allIds.filter((id, i) => allIds.indexOf(id) !== i);
    expect(duplicates).toEqual([]);
    expect(allIds.filter((id) => id.length > 64)).toEqual([]);
    expect(allIds.filter((id) => id.trim().length === 0)).toEqual([]);
  });

  it('every class and subclass feature has a non-empty name, summary and description', () => {
    const problems: string[] = [];
    for (const c of classes) {
      const all = [...c.features, ...c.subclasses.flatMap((sc) => sc.features)];
      for (const f of all) {
        if (!f.name?.trim()) problems.push(`${f.id}: name`);
        if (!f.summary?.trim()) problems.push(`${f.id}: summary`);
        if (!f.description?.trim()) problems.push(`${f.id}: description`);
        if (f.levelRequired !== undefined) {
          if (!Number.isInteger(f.levelRequired) || f.levelRequired < 1 || f.levelRequired > 20) {
            problems.push(`${f.id}: levelRequired ${f.levelRequired}`);
          }
        }
      }
    }
    expect(problems).toEqual([]);
  });
});

describe('Spec 004 — GET /api/rules/classes: feature choice groups (FR-006)', () => {
  const app = createApp();
  let classes: ClassDto[] = [];
  let feats: FeatDto[] = [];
  let weapons: ItemDto[] = [];

  const byId = (id: string): ClassDto => {
    const cls = classes.find((c) => c.id === id);
    expect(cls, `class ${id}`).toBeDefined();
    return cls!;
  };
  const subclassOf = (classId: string, subclassId: string): SubclassDto => {
    const sc = byId(classId).subclasses.find((s) => s.id === subclassId);
    expect(sc, `subclass ${subclassId}`).toBeDefined();
    return sc!;
  };
  const groupOf = (classId: string, groupId: string): RulesChoiceGroupDto => {
    const g = byId(classId).choices.find((x) => x.id === groupId);
    expect(g, `${classId} group ${groupId}`).toBeDefined();
    return g!;
  };
  const subGroupOf = (classId: string, subclassId: string, groupId: string) => {
    const sc = subclassOf(classId, subclassId);
    const g = (sc.choices ?? []).find((x) => x.id === groupId);
    expect(g, `${subclassId} group ${groupId}`).toBeDefined();
    return { g: g!, sc };
  };
  const masteryWeaponIds = (): string[] =>
    weapons.filter((w) => Boolean(w.mastery ?? w.properties?.mastery)).map((w) => w.id);

  beforeAll(async () => {
    const [classRes, featRes, itemRes] = await Promise.all([
      request(app).get('/api/rules/classes'),
      request(app).get('/api/rules/feats'),
      request(app).get('/api/rules/items?category=weapon'),
    ]);
    expect(classRes.status).toBe(200);
    expect(featRes.status).toBe(200);
    expect(itemRes.status).toBe(200);
    classes = classRes.body as ClassDto[];
    feats = featRes.body as FeatDto[];
    weapons = (itemRes.body as ItemDto[]).filter((i) => i.category === 'weapon');
  });

  // ---------------------------------------------------------------- general rules
  describe('general rules', () => {
    it('every group (class and subclass) has count 1, a non-empty label and options', () => {
      const problems: string[] = [];
      for (const c of classes) {
        for (const g of allGroupsOf(c)) {
          if (g.count !== 1) problems.push(`${g.id}: count ${g.count}`);
          if (!g.label?.trim()) problems.push(`${g.id}: label`);
          if (!Array.isArray(g.options) || g.options.length === 0) {
            problems.push(`${g.id}: options`);
          }
        }
      }
      expect(problems).toEqual([]);
    });

    it('group ids are unique within a class + its subclasses and at most 64 characters', () => {
      for (const c of classes) {
        const groupIds = allGroupsOf(c).map((g) => g.id);
        const duplicates = groupIds.filter((id, i) => groupIds.indexOf(id) !== i);
        expect(duplicates, `${c.id} duplicate group ids`).toEqual([]);
        expect(
          groupIds.filter((id) => id.length > 64 || id.trim().length === 0),
          `${c.id} group id length`,
        ).toEqual([]);
      }
    });

    it('option ids are unique within each group and every option has label and tooltip', () => {
      const problems: string[] = [];
      for (const c of classes) {
        for (const g of allGroupsOf(c)) {
          const ids = optionIds(g);
          const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
          if (dupes.length > 0) problems.push(`${g.id}: duplicate options ${dupes.join(',')}`);
          for (const o of g.options) {
            if (!o.id?.trim()) problems.push(`${g.id}: empty option id`);
            if (!o.label?.trim()) problems.push(`${g.id}/${o.id}: label`);
            if (!o.tooltip?.trim()) problems.push(`${g.id}/${o.id}: tooltip`);
          }
        }
      }
      expect(problems).toEqual([]);
    });

    it('every levelRequired on groups and options is an integer from 1 to 20', () => {
      const bad: string[] = [];
      const check = (where: string, lv: number | undefined) => {
        if (lv === undefined) return;
        if (!Number.isInteger(lv) || lv < 1 || lv > 20) bad.push(`${where}: ${lv}`);
      };
      for (const c of classes) {
        for (const g of allGroupsOf(c)) {
          check(g.id, g.levelRequired);
          for (const o of g.options) check(`${g.id}/${o.id}`, o.levelRequired);
        }
      }
      expect(bad).toEqual([]);
    });

    it('poolId and sourceFeature are non-empty strings when present', () => {
      const bad: string[] = [];
      for (const c of classes) {
        for (const g of allGroupsOf(c)) {
          if (g.poolId !== undefined && (typeof g.poolId !== 'string' || !g.poolId.trim())) {
            bad.push(`${g.id}: poolId`);
          }
          if (
            g.sourceFeature !== undefined &&
            (typeof g.sourceFeature !== 'string' || !g.sourceFeature.trim())
          ) {
            bad.push(`${g.id}: sourceFeature`);
          }
        }
      }
      expect(bad).toEqual([]);
    });

    it('groups with "expertise" in their id only offer SRD skill ids (hyphenated)', () => {
      const bad: string[] = [];
      for (const c of classes) {
        for (const g of allGroupsOf(c).filter((x) => x.id.includes('expertise'))) {
          for (const id of optionIds(g)) {
            if (!ALL_SKILLS.includes(id)) bad.push(`${g.id}/${id}`);
          }
        }
      }
      expect(bad).toEqual([]);
    });

    it('keeps the pre-existing group ids', () => {
      for (const [classId, groupId] of EXISTING_GROUP_IDS) {
        expect(
          byId(classId).choices.map((g) => g.id),
          `${classId} keeps ${groupId}`,
        ).toContain(groupId);
      }
    });
  });

  // ---------------------------------------------------------------- skills
  describe('skill proficiencies', () => {
    it.each(Object.keys(SKILL_GROUPS))(
      '%s has the right number of Level 1 skill groups in one pool with the SRD skill list',
      (classId) => {
        const spec = SKILL_GROUPS[classId]!;
        const groups = numberedGroups(byId(classId).choices, `${classId}-skill`);
        expect(groups.map((x) => x.g.id)).toEqual(
          Array.from({ length: spec.picks }, (_, i) =>
            i === 0 ? `${classId}-skill` : `${classId}-skill-${i + 1}`,
          ),
        );
        for (const { g } of groups) {
          expect(classGroupLevel(g), g.id).toBe(1);
          expect(g.poolId, g.id).toBe(`${classId}-skill`);
          expect(g.sourceFeature, g.id).toBe('Skill Proficiencies');
          expect(sorted(optionIds(g)), g.id).toEqual(sorted(spec.options));
        }
      },
    );
  });

  // ---------------------------------------------------------------- weapon mastery
  describe('weapon mastery', () => {
    it('the SRD weapon table used by this test covers every mastery weapon in the catalog', () => {
      const known = new Set([
        ...SIMPLE_MELEE,
        ...SIMPLE_RANGED,
        ...MARTIAL_MELEE,
        ...MARTIAL_RANGED,
      ]);
      expect(masteryWeaponIds().filter((id) => !known.has(id))).toEqual([]);
    });

    it.each(Object.keys(WEAPON_MASTERY))(
      '%s weapon mastery groups unlock at the right levels and offer the right weapons',
      (classId) => {
        const spec = WEAPON_MASTERY[classId]!;
        const groups = numberedGroups(byId(classId).choices, `${classId}-weapon-mastery`);
        expect(groups.map((x) => x.g.id)).toEqual(
          spec.levels.map((_, i) =>
            i === 0 ? `${classId}-weapon-mastery` : `${classId}-weapon-mastery-${i + 1}`,
          ),
        );
        expect(groups.map((x) => classGroupLevel(x.g))).toEqual(spec.levels);

        const catalog = new Set(masteryWeaponIds());
        const allowed =
          spec.scope === 'all'
            ? [...catalog]
            : spec.scope === 'simple+martial-melee'
              ? [...SIMPLE_MELEE, ...SIMPLE_RANGED, ...MARTIAL_MELEE].filter((id) =>
                  catalog.has(id),
                )
              : [...SIMPLE_MELEE, ...SIMPLE_RANGED, ...MARTIAL_FINESSE_OR_LIGHT].filter((id) =>
                  catalog.has(id),
                );

        for (const { g } of groups) {
          expect(g.poolId, g.id).toBe(`${classId}-weapon-mastery`);
          expect(g.sourceFeature, g.id).toBe('Weapon Mastery');
          const ids = optionIds(g);
          expect(
            ids.filter((id) => !catalog.has(id)),
            `${g.id} options must be mastery weapons from items.json`,
          ).toEqual([]);
          expect(sorted(ids), g.id).toEqual(sorted(allowed));
        }
      },
    );

    it('Barbarian is not offered martial ranged weapons', () => {
      const ids = optionIds(groupOf('barbarian', 'barbarian-weapon-mastery'));
      expect(ids).toEqual(expect.arrayContaining(['greataxe', 'handaxe', 'shortbow']));
      for (const ranged of ['longbow', 'heavy-crossbow', 'hand-crossbow', 'musket', 'pistol']) {
        expect(ids).not.toContain(ranged);
      }
    });

    it('Rogue is offered simple weapons and finesse/light martial weapons only', () => {
      const ids = optionIds(groupOf('rogue', 'rogue-weapon-mastery'));
      expect(ids).toEqual(
        expect.arrayContaining(['rapier', 'shortsword', 'scimitar', 'dagger', 'shortbow']),
      );
      for (const heavy of ['greatsword', 'longbow', 'longsword', 'greataxe', 'heavy-crossbow']) {
        expect(ids).not.toContain(heavy);
      }
    });

    it('classes without the Weapon Mastery feature have no weapon mastery groups', () => {
      for (const c of classes.filter((x) => !(x.id in WEAPON_MASTERY))) {
        expect(
          c.choices.filter((g) => g.id.includes('weapon-mastery')).map((g) => g.id),
          c.id,
        ).toEqual([]);
      }
    });
  });

  // ---------------------------------------------------------------- feats
  describe('feats (Ability Score Improvement + Epic Boon)', () => {
    const asiLevelsOf = (classId: string): number[] =>
      Object.entries(CLASS_FEATURES[classId]!)
        .filter(([, names]) => names.includes(ASI))
        .map(([lv]) => Number(lv));

    it.each(Object.keys(CLASS_FEATURES))(
      '%s has one feat group per ASI level in the <class>-feat pool',
      (classId) => {
        const cls = byId(classId);
        const featGroups = cls.choices.filter((g) =>
          new RegExp(`^${classId}-feat-\\d+$`).test(g.id),
        );
        const levels = asiLevelsOf(classId);
        expect(sorted(featGroups.map((g) => g.id))).toEqual(
          sorted(levels.map((lv) => `${classId}-feat-${lv}`)),
        );
        for (const lv of levels) {
          const g = groupOf(classId, `${classId}-feat-${lv}`);
          expect(g.levelRequired, g.id).toBe(lv);
          expect(g.poolId, g.id).toBe(`${classId}-feat`);
          expect(g.sourceFeature, g.id).toBe(ASI);
          const ids = optionIds(g);
          expect(ids, g.id).toEqual(
            expect.arrayContaining(['ability-score-improvement', 'grappler', ...ORIGIN_FEATS]),
          );
          if (MARTIAL_FEAT_CLASSES.has(classId)) {
            expect(ids, g.id).toEqual(expect.arrayContaining(FIGHTING_STYLE_FEATS));
          } else {
            expect(
              ids.filter((id) => FIGHTING_STYLE_FEATS.includes(id)),
              `${g.id} must not offer fighting-style feats`,
            ).toEqual([]);
          }
        }
      },
    );

    it.each(Object.keys(CLASS_FEATURES))(
      '%s has a Level 19 epic boon group offering all five Epic Boons',
      (classId) => {
        const g = groupOf(classId, `${classId}-epic-boon`);
        expect(g.levelRequired).toBe(19);
        expect(g.sourceFeature).toBe('Epic Boon');
        expect(g.poolId).toBe(`${classId}-feat`);
        expect(optionIds(g)).toEqual(expect.arrayContaining(EPIC_BOONS));
      },
    );

    it('repeatable flags match the feat catalog (ASI, Magic Initiate and Skilled are repeatable)', () => {
      const featById = new Map(feats.map((f) => [f.id, f]));
      const problems: string[] = [];
      for (const c of classes) {
        const featGroups = c.choices.filter(
          (g) => g.poolId === `${c.id}-feat` || /-feat-\d+$|-epic-boon$/.test(g.id),
        );
        expect(featGroups.length, `${c.id} feat groups`).toBeGreaterThan(0);
        for (const g of featGroups) {
          for (const o of g.options) {
            const feat = featById.get(o.id);
            if (!feat) continue;
            if (Boolean(o.repeatable) !== feat.repeatable) {
              problems.push(`${g.id}/${o.id}: repeatable ${String(o.repeatable)}`);
            }
          }
          for (const repeatableId of [
            'ability-score-improvement',
            'magic-initiate-cleric',
            'magic-initiate-druid',
            'magic-initiate-wizard',
            'skilled',
          ]) {
            const o = g.options.find((x) => x.id === repeatableId);
            if (o && o.repeatable !== true) problems.push(`${g.id}/${repeatableId} not repeatable`);
          }
        }
      }
      expect(problems).toEqual([]);
      for (const c of classes) {
        const asi = groupOf(c.id, `${c.id}-feat-4`).options.find(
          (o) => o.id === 'ability-score-improvement',
        );
        expect(asi?.repeatable, `${c.id}-feat-4 ability-score-improvement`).toBe(true);
      }
    });

    it('every feat option id (except blessed-warrior / druidic-warrior) exists in the feat catalog', () => {
      const catalog = new Set(feats.map((f) => f.id));
      expect(catalog.size).toBeGreaterThan(0);
      const missing: string[] = [];
      for (const c of classes) {
        const groups = allGroupsOf(c).filter(
          (g) =>
            g.poolId === `${c.id}-feat` ||
            g.poolId === 'fighter-feat' ||
            /-feat-\d+$|-epic-boon$|fighting-style$/.test(g.id),
        );
        for (const g of groups) {
          for (const id of optionIds(g)) {
            if (!NON_CATALOG_FEAT_OPTIONS.has(id) && !catalog.has(id))
              missing.push(`${g.id}/${id}`);
          }
        }
      }
      expect(missing).toEqual([]);
    });
  });

  // ---------------------------------------------------------------- fighting style
  describe('fighting style', () => {
    it.each([
      ['fighter', 1, null],
      ['paladin', 2, 'blessed-warrior'],
      ['ranger', 2, 'druidic-warrior'],
    ] as const)('%s-fighting-style unlocks at level %i', (classId, level, extra) => {
      const g = groupOf(classId, `${classId}-fighting-style`);
      expect(classGroupLevel(g)).toBe(level);
      expect(g.poolId).toBe(`${classId}-feat`);
      expect(g.sourceFeature).toBe('Fighting Style');
      expect(optionIds(g)).toEqual(expect.arrayContaining(FIGHTING_STYLE_FEATS));
      if (extra) expect(optionIds(g)).toContain(extra);
    });

    it('Champion gets an Additional Fighting Style choice at level 7 in the fighter-feat pool', () => {
      const { g, sc } = subGroupOf('fighter', 'champion', 'champion-fighting-style');
      expect(subclassGroupLevel(g, sc)).toBe(7);
      expect(g.poolId).toBe('fighter-feat');
      expect(optionIds(g)).toEqual(expect.arrayContaining(FIGHTING_STYLE_FEATS));
    });
  });

  // ---------------------------------------------------------------- expertise
  describe('expertise', () => {
    it.each(Object.keys(EXPERTISE_GROUPS))(
      '%s has exactly the expertise groups from the spec at the right levels',
      (classId) => {
        const cls = byId(classId);
        const expected = EXPERTISE_GROUPS[classId]!;
        const actual = cls.choices.filter((g) => g.id.includes('expertise'));
        expect(sorted(actual.map((g) => g.id))).toEqual(sorted(expected.map(([id]) => id)));
        for (const [groupId, level] of expected) {
          const g = groupOf(classId, groupId);
          expect(classGroupLevel(g), groupId).toBe(level);
          expect(g.poolId, groupId).toBe(`${classId}-expertise`);
          expect(g.options.length, groupId).toBeGreaterThan(0);
          for (const id of optionIds(g)) expect(ALL_SKILLS, `${groupId}/${id}`).toContain(id);
        }
      },
    );

    it('wizard-scholar-expertise offers exactly the Scholar skills', () => {
      expect(sorted(optionIds(groupOf('wizard', 'wizard-scholar-expertise')))).toEqual(
        sorted(['arcana', 'history', 'investigation', 'medicine', 'nature', 'religion']),
      );
    });

    it('classes without an expertise feature have no expertise groups', () => {
      for (const c of classes.filter((x) => !(x.id in EXPERTISE_GROUPS))) {
        expect(
          allGroupsOf(c)
            .filter((g) => g.id.includes('expertise'))
            .map((g) => g.id),
          c.id,
        ).toEqual([]);
      }
    });
  });

  // ---------------------------------------------------------------- languages
  describe('languages', () => {
    it('Rogue gets a Level 1 Thieves’ Cant language choice', () => {
      const g = groupOf('rogue', 'rogue-thieves-cant-language');
      expect(classGroupLevel(g)).toBe(1);
      expect(g.options.length).toBeGreaterThan(0);
    });

    it('Ranger gets two Level 2 language choices in the ranger-language pool', () => {
      for (const id of ['ranger-language', 'ranger-language-2']) {
        const g = groupOf('ranger', id);
        expect(classGroupLevel(g), id).toBe(2);
        expect(g.poolId, id).toBe('ranger-language');
        expect(g.options.length, id).toBeGreaterThan(1);
      }
      expect(sorted(optionIds(groupOf('ranger', 'ranger-language')))).toEqual(
        sorted(optionIds(groupOf('ranger', 'ranger-language-2'))),
      );
    });
  });

  // ---------------------------------------------------------------- other class choices
  describe('other class choices', () => {
    it.each([
      ['cleric', 'cleric-order', 1, ['protector', 'thaumaturge']],
      ['cleric', 'cleric-blessed-strikes', 7, ['divine-strike', 'potent-spellcasting']],
      ['druid', 'druid-primal-order', 1, ['magician', 'warden']],
      ['druid', 'druid-elemental-fury', 7, ['potent-spellcasting', 'primal-strike']],
    ] as const)('%s %s unlocks at level %i with the SRD options', (classId, groupId, lv, opts) => {
      const g = groupOf(classId, groupId);
      expect(classGroupLevel(g)).toBe(lv);
      expect(sorted(optionIds(g))).toEqual(sorted(opts));
    });

    it('barbarian-primal-knowledge is a Level 3 skill pick in the barbarian-skill pool', () => {
      const g = groupOf('barbarian', 'barbarian-primal-knowledge');
      expect(classGroupLevel(g)).toBe(3);
      expect(g.poolId).toBe('barbarian-skill');
      expect(sorted(optionIds(g))).toEqual(sorted(SKILL_GROUPS.barbarian!.options));
    });

    it('Sorcerer has six Metamagic groups at levels 2, 2, 10, 10, 17, 17 with 10 options', () => {
      const groups = numberedGroups(byId('sorcerer').choices, 'sorcerer-metamagic');
      expect(groups.map((x) => x.g.id)).toEqual([
        'sorcerer-metamagic',
        'sorcerer-metamagic-2',
        'sorcerer-metamagic-3',
        'sorcerer-metamagic-4',
        'sorcerer-metamagic-5',
        'sorcerer-metamagic-6',
      ]);
      expect(groups.map((x) => classGroupLevel(x.g))).toEqual([2, 2, 10, 10, 17, 17]);
      const firstIds = sorted(optionIds(groups[0]!.g));
      for (const { g } of groups) {
        expect(g.poolId, g.id).toBe('sorcerer-metamagic');
        expect(g.options, g.id).toHaveLength(10);
        expect(sorted(optionIds(g)), g.id).toEqual(firstIds);
      }
      const labels = groups[0]!.g.options.map((o) => o.label.toLowerCase());
      for (const name of METAMAGIC_NAMES) {
        expect(
          labels.some((l) => l.includes(name.toLowerCase())),
          `metamagic option ${name}`,
        ).toBe(true);
      }
    });

    it('Warlock has ten invocation groups at levels 1, 2, 2, 5, 5, 7, 9, 12, 15, 18', () => {
      const groups = numberedGroups(byId('warlock').choices, 'warlock-invocation');
      expect(groups.map((x) => x.g.id)).toEqual(
        INVOCATION_LEVELS.map((_, i) =>
          i === 0 ? 'warlock-invocation' : `warlock-invocation-${i + 1}`,
        ),
      );
      expect(groups.map((x) => classGroupLevel(x.g))).toEqual(INVOCATION_LEVELS);
      for (const { g } of groups) expect(g.poolId, g.id).toBe('warlock-invocation');
    });

    it('invocation options carry their SRD level prerequisite as levelRequired', () => {
      const groups = numberedGroups(byId('warlock').choices, 'warlock-invocation');
      expect(groups.length).toBeGreaterThan(0);
      const problems: string[] = [];
      for (const { g } of groups) {
        for (const [id, level] of Object.entries(REQUIRED_INVOCATION_PREREQS)) {
          const o = g.options.find((x) => x.id === id);
          if (!o) problems.push(`${g.id}: missing ${id}`);
          else if ((o.levelRequired ?? 1) !== level) {
            problems.push(`${g.id}/${id}: levelRequired ${o.levelRequired} != ${level}`);
          }
        }
        for (const [id, level] of Object.entries(OPTIONAL_INVOCATION_PREREQS)) {
          const o = g.options.find((x) => x.id === id);
          if (o && (o.levelRequired ?? 1) !== level) {
            problems.push(`${g.id}/${id}: levelRequired ${o.levelRequired} != ${level}`);
          }
        }
      }
      expect(problems).toEqual([]);
      const first = groups[0]!.g;
      expect(
        first.options.find((o) => o.id === 'pact-of-the-blade')?.levelRequired,
      ).toBeUndefined();
    });
  });

  // ---------------------------------------------------------------- subclass choices
  describe('subclass choices', () => {
    it('Hunter offers Hunter’s Prey at level 3 and Defensive Tactics at level 7', () => {
      const prey = subGroupOf('ranger', 'hunter', 'hunter-prey-choice');
      expect(subclassGroupLevel(prey.g, prey.sc)).toBe(3);
      expect(sorted(optionIds(prey.g))).toEqual(['colossus-slayer', 'horde-breaker']);

      const tactics = subGroupOf('ranger', 'hunter', 'hunter-defensive-tactics');
      expect(subclassGroupLevel(tactics.g, tactics.sc)).toBe(7);
      expect(sorted(optionIds(tactics.g))).toEqual(['escape-the-horde', 'multiattack-defense']);
    });

    it('College of Lore offers three Level 3 bonus proficiencies in the bard-skill pool', () => {
      for (const id of [
        'lore-bonus-proficiency',
        'lore-bonus-proficiency-2',
        'lore-bonus-proficiency-3',
      ]) {
        const { g, sc } = subGroupOf('bard', 'college-of-lore', id);
        expect(subclassGroupLevel(g, sc), id).toBe(3);
        expect(g.poolId, id).toBe('bard-skill');
        expect(sorted(optionIds(g)), id).toEqual(sorted(ALL_SKILLS));
      }
    });

    it('Draconic Sorcery offers an Elemental Affinity damage type at level 6', () => {
      const { g, sc } = subGroupOf('sorcerer', 'draconic-sorcery', 'draconic-elemental-affinity');
      expect(subclassGroupLevel(g, sc)).toBe(6);
      expect(sorted(optionIds(g))).toEqual(['acid', 'cold', 'fire', 'lightning', 'poison']);
    });

    it('Circle of the Land offers a land type at level 3', () => {
      const { g, sc } = subGroupOf('druid', 'circle-of-the-land', 'land-circle-type');
      expect(subclassGroupLevel(g, sc)).toBe(3);
      expect(sorted(optionIds(g))).toEqual(['arid', 'polar', 'temperate', 'tropical']);
    });
  });
});
