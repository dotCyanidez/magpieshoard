import type { CreateHomebrewRequest, HomebrewEntryDto } from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { ApiClient } from '../models/apiClient.js';
import {
  clearHomebrewDraft,
  loadHomebrewDraft,
  saveHomebrewDraft,
} from '../models/homebrewDraftStorage.js';
import { HomebrewModel, type IWriteHomebrewModel } from '../models/homebrewModel.js';
import { sharedCookieConsentViewModel } from './cookieConsentViewModel.js';
import type {
  CreatureConfigDraft,
  ModifierConfigDraft,
  OptionActionDraft,
  SpellConfigDraft,
  TraitAttachment,
  TraitAttachmentCategory,
  TraitAttachmentsMap,
} from './speciesCreatorViewModel.js';

export interface ClassScalingRow {
  level: number;
  value: string;
}

export interface ClassLevelScalingDraft {
  columnName: string;
  scalingType?: string;
  snippetPlaceholder?: string;
  rows: ClassScalingRow[];
}

export interface ClassFeatureDraft {
  id: string;
  name: string;
  level: number;
  description: string;
  isPreset?: boolean;
  attachments: TraitAttachmentsMap;
}

export interface ClassCreatorDraft {
  name: string;
  hitDie: string;
  subclassLevel: number | null;
  spellcasting: string;
  keyStats: string;
  savingThrows: string;
  proficiencies: string;
  armour: string[];
  weapons: string[];
  startingEquipment: string;
  lore: string;
  usePresetTemplate: boolean;
  presetTemplateName: string;
  features: ClassFeatureDraft[];
  levelScaling: ClassLevelScalingDraft;
}

export const SRD_CLASS_PRESET_NAMES = [
  'Barbarian',
  'Bard',
  'Cleric',
  'Druid',
  'Fighter',
  'Monk',
  'Paladin',
  'Ranger',
  'Rogue',
  'Sorcerer',
  'Warlock',
  'Wizard',
] as const;

interface PresetClassTemplate {
  hitDie: string;
  subclassLevel: number;
  spellcasting: string;
  features: ReadonlyArray<{ level: number; name: string; description: string }>;
}

const SRD_CLASS_PRESET_TEMPLATES: Record<string, PresetClassTemplate> = {
  Barbarian: {
    hitDie: 'd12',
    subclassLevel: 3,
    spellcasting: 'None',
    features: [
      {
        level: 1,
        name: 'Rage',
        description: 'Enter a primal battle fury for bonus melee damage and resistances.',
      },
      {
        level: 1,
        name: 'Unarmored Defense',
        description: 'AC equals 10 + DEX modifier + CON modifier while unarmored.',
      },
      {
        level: 2,
        name: 'Danger Sense & Reckless Attack',
        description: 'Advantage on DEX saves and reckless melee strikes.',
      },
      {
        level: 5,
        name: 'Extra Attack & Fast Movement',
        description: 'Attack twice per Attack action and gain +10 ft speed.',
      },
      { level: 7, name: 'Feral Instinct', description: 'Advantage on Initiative rolls.' },
      {
        level: 9,
        name: 'Brutal Strike',
        description: 'Forgo Advantage on a Reckless Attack to deal bonus damage and effects.',
      },
      {
        level: 11,
        name: 'Relentless Rage',
        description: 'Resist dropping to 0 HP with a Constitution saving throw.',
      },
      {
        level: 15,
        name: 'Persistent Rage',
        description: 'Regain Rage uses on Initiative and maintain Rage effortlessly.',
      },
      { level: 20, name: 'Primal Champion', description: 'STR and CON increase by +4 (max 25).' },
    ],
  },
  Bard: {
    hitDie: 'd8',
    subclassLevel: 3,
    spellcasting: 'Full Caster',
    features: [
      {
        level: 1,
        name: 'Bardic Inspiration & Spellcasting',
        description: 'Inspire allies with a scaling die and cast Bard spells.',
      },
      {
        level: 2,
        name: 'Expertise & Jack of All Trades',
        description: 'Double proficiency in two skills and add half PB to non-proficient checks.',
      },
      {
        level: 5,
        name: 'Font of Inspiration',
        description: 'Regain Bardic Inspiration on a Short or Long Rest.',
      },
      {
        level: 7,
        name: 'Countercharm',
        description: 'Use a Reaction to help allies reroll saves against Charmed or Frightened.',
      },
      {
        level: 10,
        name: 'Magical Secrets',
        description: 'Prepare spells from the Cleric, Druid, and Wizard lists.',
      },
      {
        level: 18,
        name: 'Superior Inspiration',
        description: 'Regain Bardic Inspiration when rolling Initiative with fewer than two uses.',
      },
      {
        level: 20,
        name: 'Words of Creation',
        description: 'Always have Power Word Heal and Power Word Kill prepared.',
      },
    ],
  },
  Cleric: {
    hitDie: 'd8',
    subclassLevel: 3,
    spellcasting: 'Full Caster',
    features: [
      {
        level: 1,
        name: 'Spellcasting & Divine Order',
        description: 'Prepare Cleric spells and choose Protector or Thaumaturge.',
      },
      {
        level: 2,
        name: 'Channel Divinity',
        description: 'Channel divine energy for Divine Spark and Turn Undead.',
      },
      {
        level: 5,
        name: 'Sear Undead',
        description: 'Deal radiant damage to undead turned by Turn Undead.',
      },
      {
        level: 7,
        name: 'Blessed Strikes',
        description: 'Choose Divine Strike or Potent Spellcasting.',
      },
      {
        level: 10,
        name: 'Divine Intervention',
        description: 'Cast any Cleric spell of level 5 or lower as an Action without a slot.',
      },
      {
        level: 20,
        name: 'Greater Divine Intervention',
        description: 'Call upon Wish through Divine Intervention.',
      },
    ],
  },
  Druid: {
    hitDie: 'd8',
    subclassLevel: 3,
    spellcasting: 'Full Caster',
    features: [
      {
        level: 1,
        name: 'Druidic, Primal Order & Spellcasting',
        description: 'Prepare Druid spells and choose Magician or Warden.',
      },
      {
        level: 2,
        name: 'Wild Shape & Wild Companion',
        description: 'Transform into beasts or summon a fey familiar.',
      },
      {
        level: 5,
        name: 'Wild Resurgence',
        description: 'Convert spell slots and Wild Shape uses.',
      },
      {
        level: 7,
        name: 'Elemental Fury',
        description: 'Choose Potent Spellcasting or Primal Strike.',
      },
      { level: 18, name: 'Beast Spells', description: 'Cast spells while in Wild Shape.' },
      { level: 20, name: 'Archdruid', description: 'Evergreen Wild Shape and Nature Magician.' },
    ],
  },
  Fighter: {
    hitDie: 'd10',
    subclassLevel: 3,
    spellcasting: 'None',
    features: [
      {
        level: 1,
        name: 'Fighting Style, Second Wind & Weapon Mastery',
        description: 'Recover HP as a Bonus Action and master weapon properties.',
      },
      {
        level: 2,
        name: 'Action Surge & Tactical Mind',
        description: 'Take an extra Action once per rest and bolster failed ability checks.',
      },
      {
        level: 5,
        name: 'Extra Attack & Tactical Shift',
        description: 'Attack twice per Attack action and reposition with Second Wind.',
      },
      {
        level: 9,
        name: 'Indomitable & Tactical Master',
        description: 'Reroll failed saving throws with a bonus equal to Fighter level.',
      },
      {
        level: 11,
        name: 'Two Extra Attacks',
        description: 'Attack three times whenever you take the Attack action.',
      },
      {
        level: 13,
        name: 'Studied Attacks',
        description: 'Gain Advantage on your next attack after missing a target.',
      },
      {
        level: 20,
        name: 'Three Extra Attacks',
        description: 'Attack four times whenever you take the Attack action.',
      },
    ],
  },
  Monk: {
    hitDie: 'd8',
    subclassLevel: 3,
    spellcasting: 'None',
    features: [
      {
        level: 1,
        name: 'Martial Arts & Unarmored Defense',
        description: 'Use Dexterity and scaling Martial Arts dice for unarmed strikes.',
      },
      {
        level: 2,
        name: "Monk's Focus & Unarmored Movement",
        description:
          'Spend Focus Points on Flurry of Blows, Patient Defense, and Step of the Wind.',
      },
      {
        level: 3,
        name: 'Deflect Attacks',
        description: 'Use a Reaction to reduce and redirect incoming weapon damage.',
      },
      { level: 4, name: 'Slow Fall', description: 'Reduce falling damage by 5 × Monk level.' },
      {
        level: 5,
        name: 'Extra Attack & Stunning Strike',
        description: 'Attack twice and spend Focus to stun foes.',
      },
      {
        level: 7,
        name: 'Evasion',
        description: 'Take no damage on successful DEX saves and half on failures.',
      },
      {
        level: 14,
        name: 'Disciplined Survivor',
        description: 'Gain proficiency in all saving throws.',
      },
      { level: 20, name: 'Body and Mind', description: 'DEX and WIS increase by +4 (max 25).' },
    ],
  },
  Paladin: {
    hitDie: 'd10',
    subclassLevel: 3,
    spellcasting: 'Half Caster',
    features: [
      {
        level: 1,
        name: 'Lay on Hands, Spellcasting & Weapon Mastery',
        description: 'Heal with a restorative pool and prepare Paladin spells.',
      },
      {
        level: 2,
        name: "Fighting Style & Paladin's Smite",
        description: 'Always have Divine Smite prepared with one free casting per Long Rest.',
      },
      {
        level: 3,
        name: 'Channel Divinity',
        description: 'Harness divine power for Divine Sense and subclass options.',
      },
      {
        level: 5,
        name: 'Extra Attack & Faithful Steed',
        description: 'Attack twice and always have Find Steed prepared.',
      },
      {
        level: 6,
        name: 'Aura of Protection',
        description: 'Add CHA modifier to saving throws for you and nearby allies.',
      },
      {
        level: 10,
        name: 'Aura of Courage',
        description: 'You and nearby allies cannot be Frightened.',
      },
      {
        level: 11,
        name: 'Radiant Strikes',
        description: 'Melee weapon strikes deal an extra 1d8 Radiant damage.',
      },
      { level: 18, name: 'Aura Expansion', description: 'Aura of Protection expands to 30 feet.' },
    ],
  },
  Ranger: {
    hitDie: 'd10',
    subclassLevel: 3,
    spellcasting: 'Half Caster',
    features: [
      {
        level: 1,
        name: 'Spellcasting, Favored Enemy & Weapon Mastery',
        description: "Always have Hunter's Mark prepared with free castings.",
      },
      {
        level: 2,
        name: 'Deft Explorer & Fighting Style',
        description: 'Gain Expertise in one skill and two bonus languages.',
      },
      {
        level: 5,
        name: 'Extra Attack',
        description: 'Attack twice whenever you take the Attack action.',
      },
      {
        level: 6,
        name: 'Roving',
        description: 'Gain +10 ft speed along with Climb and Swim speeds.',
      },
      {
        level: 10,
        name: 'Tireless',
        description: 'Gain Temporary HP and reduce Exhaustion on a Short Rest.',
      },
      { level: 14, name: "Nature's Veil", description: 'Become Invisible as a Bonus Action.' },
      { level: 20, name: 'Foe Slayer', description: "Hunter's Mark damage die increases to 1d10." },
    ],
  },
  Rogue: {
    hitDie: 'd8',
    subclassLevel: 3,
    spellcasting: 'None',
    features: [
      {
        level: 1,
        name: 'Expertise, Sneak Attack & Weapon Mastery',
        description: 'Deal scaling precision damage and double proficiency in two skills.',
      },
      {
        level: 2,
        name: 'Cunning Action',
        description: 'Dash, Disengage, or Hide as a Bonus Action.',
      },
      {
        level: 5,
        name: 'Cunning Strike & Uncanny Dodge',
        description: 'Trade Sneak Attack dice for tactical effects and halve attack damage.',
      },
      {
        level: 7,
        name: 'Evasion & Reliable Talent',
        description: 'Treat rolls of 9 or lower on proficient checks as 10.',
      },
      {
        level: 11,
        name: 'Improved Cunning Strike',
        description: 'Apply up to two Cunning Strike effects per hit.',
      },
      {
        level: 14,
        name: 'Devious Strikes',
        description: 'Unlock Daze, Knock Out, and Obscure Cunning Strike options.',
      },
      {
        level: 20,
        name: 'Stroke of Luck',
        description: 'Turn a failed d20 Test into a natural 20 once per rest.',
      },
    ],
  },
  Sorcerer: {
    hitDie: 'd6',
    subclassLevel: 3,
    spellcasting: 'Full Caster',
    features: [
      {
        level: 1,
        name: 'Spellcasting & Innate Sorcery',
        description: 'Unleash innate magic for +1 spell DC and Advantage on spell attacks.',
      },
      {
        level: 2,
        name: 'Font of Magic & Metamagic',
        description: 'Spend Sorcery Points to reshape spells and create spell slots.',
      },
      {
        level: 5,
        name: 'Sorcerous Restoration',
        description: 'Regain spent Sorcery Points on a Short Rest.',
      },
      {
        level: 7,
        name: 'Sorcery Incarnate',
        description: 'Use two Metamagic options per spell while Innate Sorcery is active.',
      },
      {
        level: 20,
        name: 'Arcane Apotheosis',
        description: 'Use one Metamagic option per turn for free during Innate Sorcery.',
      },
    ],
  },
  Warlock: {
    hitDie: 'd8',
    subclassLevel: 3,
    spellcasting: 'Pact Magic',
    features: [
      {
        level: 1,
        name: 'Eldritch Invocations & Pact Magic',
        description: 'Cast spells at maximum slot level, recharging on a Short Rest.',
      },
      {
        level: 2,
        name: 'Magical Cunning',
        description: 'Perform a 1-minute rite to regain half your Pact Magic slots.',
      },
      {
        level: 9,
        name: 'Contact Patron',
        description: 'Always have Contact Other Plane prepared to commune with your patron.',
      },
      {
        level: 11,
        name: 'Mystic Arcanum (Level 6)',
        description: 'Cast a chosen 6th-level Warlock spell once per Long Rest.',
      },
      {
        level: 13,
        name: 'Mystic Arcanum (Level 7)',
        description: 'Cast a chosen 7th-level Warlock spell once per Long Rest.',
      },
      {
        level: 15,
        name: 'Mystic Arcanum (Level 8)',
        description: 'Cast a chosen 8th-level Warlock spell once per Long Rest.',
      },
      {
        level: 17,
        name: 'Mystic Arcanum (Level 9)',
        description: 'Cast a chosen 9th-level Warlock spell once per Long Rest.',
      },
      {
        level: 20,
        name: 'Eldritch Master',
        description: 'Regain all Pact Magic slots with Magical Cunning.',
      },
    ],
  },
  Wizard: {
    hitDie: 'd6',
    subclassLevel: 3,
    spellcasting: 'Full Caster',
    features: [
      {
        level: 1,
        name: 'Spellcasting, Ritual Adept & Arcane Recovery',
        description: 'Prepare spells from your spellbook and recover slots on a Short Rest.',
      },
      { level: 2, name: 'Scholar', description: 'Gain Expertise in one academic skill.' },
      {
        level: 5,
        name: 'Memorize Spell',
        description: 'Swap one prepared spell from your spellbook on a Short Rest.',
      },
      {
        level: 18,
        name: 'Spell Mastery',
        description: 'Cast a chosen 1st-level and 2nd-level spell at will.',
      },
      {
        level: 20,
        name: 'Signature Spells',
        description: 'Always have two 3rd-level spells prepared with free castings.',
      },
    ],
  },
};

export type ClassIdentityUpdate = Partial<Omit<ClassCreatorDraft, 'features' | 'levelScaling'>>;

export interface ClassProgressionRow {
  level: number;
  proficiencyBonus: string;
  features: string[];
  spellSlots: string;
  scalingValue: string;
}

export interface ClassCreatorSnapshot {
  draft: ClassCreatorDraft;
  featureDraft: ClassFeatureDraft | null;
  activeAttachmentModal: TraitAttachmentCategory | null;
  editingAttachment: TraitAttachment | null;
  isLevelScalingModalOpen: boolean;
  isSaving: boolean;
  error: string | null;
  savedEntry: HomebrewEntryDto | null;
  canContinueToOverview: boolean;
}

type Listener = () => void;

let classIdCounter = 1;
function generateClassLocalId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : String(classIdCounter++);
  return `${prefix}-${randomPart}`;
}

function createEmptyAttachments(): TraitAttachmentsMap {
  return {
    prerequisites: [],
    options: [],
    modifiers: [],
    spells: [],
    actions: [],
    creatures: [],
  };
}

function cloneOptionAction(action: OptionActionDraft): OptionActionDraft {
  return {
    ...action,
    ...(action.levelOverride ? { levelOverride: { ...action.levelOverride } } : {}),
  };
}

function cloneAttachment(item: TraitAttachment): TraitAttachment {
  return {
    ...item,
    ...(item.actions ? { actions: item.actions.map(cloneOptionAction) } : {}),
    ...(item.modifierConfig ? { modifierConfig: { ...item.modifierConfig } } : {}),
    ...(item.spellConfig
      ? { spellConfig: { ...item.spellConfig, spells: [...item.spellConfig.spells] } }
      : {}),
    ...(item.creatureConfig ? { creatureConfig: { ...item.creatureConfig } } : {}),
  };
}

function cloneAttachments(source: TraitAttachmentsMap): TraitAttachmentsMap {
  return {
    prerequisites: source.prerequisites.map(cloneAttachment),
    options: source.options.map(cloneAttachment),
    modifiers: source.modifiers.map(cloneAttachment),
    spells: source.spells.map(cloneAttachment),
    actions: source.actions.map(cloneAttachment),
    creatures: source.creatures.map(cloneAttachment),
  };
}

function createDefaultLevelScaling(): ClassLevelScalingDraft {
  return {
    columnName: 'Scaling Die',
    scalingType: '',
    snippetPlaceholder: '{{scalevalue}}',
    rows: [],
  };
}

function createDefaultClassDraft(): ClassCreatorDraft {
  return {
    name: '',
    hitDie: '',
    subclassLevel: null,
    spellcasting: '',
    keyStats: '',
    savingThrows: '',
    proficiencies: '',
    armour: [],
    weapons: [],
    startingEquipment: '',
    lore: '',
    usePresetTemplate: false,
    presetTemplateName: '',
    features: [],
    levelScaling: createDefaultLevelScaling(),
  };
}

const FULL_CASTER_SLOTS_L1_TO_L5: readonly string[] = [
  '2 / — / — / — / —',
  '3 / — / — / — / —',
  '4 / 2 / — / — / —',
  '4 / 3 / — / — / —',
  '4 / 3 / 2 / — / —',
  '4 / 3 / 3 / — / —',
  '4 / 3 / 3 / 1 / —',
  '4 / 3 / 3 / 2 / —',
  '4 / 3 / 3 / 3 / 1',
  '4 / 3 / 3 / 3 / 2',
  '4 / 3 / 3 / 3 / 2',
  '4 / 3 / 3 / 3 / 2',
  '4 / 3 / 3 / 3 / 2',
  '4 / 3 / 3 / 3 / 2',
  '4 / 3 / 3 / 3 / 2',
  '4 / 3 / 3 / 3 / 2',
  '4 / 3 / 3 / 3 / 2',
  '4 / 3 / 3 / 3 / 2',
  '4 / 3 / 3 / 3 / 3',
  '4 / 3 / 3 / 3 / 3',
];

const HALF_CASTER_SLOTS_L1_TO_L5: readonly string[] = [
  '2 / — / — / — / —',
  '2 / — / — / — / —',
  '3 / — / — / — / —',
  '3 / — / — / — / —',
  '4 / 2 / — / — / —',
  '4 / 2 / — / — / —',
  '4 / 3 / — / — / —',
  '4 / 3 / — / — / —',
  '4 / 3 / 2 / — / —',
  '4 / 3 / 2 / — / —',
  '4 / 3 / 3 / — / —',
  '4 / 3 / 3 / — / —',
  '4 / 3 / 3 / 1 / —',
  '4 / 3 / 3 / 1 / —',
  '4 / 3 / 3 / 2 / —',
  '4 / 3 / 3 / 2 / —',
  '4 / 3 / 3 / 3 / 1',
  '4 / 3 / 3 / 3 / 1',
  '4 / 3 / 3 / 3 / 2',
  '4 / 3 / 3 / 3 / 2',
];

const THIRD_CASTER_SLOTS_L1_TO_L5: readonly string[] = [
  '—',
  '—',
  '2 / — / — / — / —',
  '3 / — / — / — / —',
  '3 / — / — / — / —',
  '3 / — / — / — / —',
  '4 / 2 / — / — / —',
  '4 / 2 / — / — / —',
  '4 / 2 / — / — / —',
  '4 / 3 / — / — / —',
  '4 / 3 / — / — / —',
  '4 / 3 / — / — / —',
  '4 / 3 / 2 / — / —',
  '4 / 3 / 2 / — / —',
  '4 / 3 / 2 / — / —',
  '4 / 3 / 3 / — / —',
  '4 / 3 / 3 / — / —',
  '4 / 3 / 3 / — / —',
  '4 / 3 / 3 / 1 / —',
  '4 / 3 / 3 / 1 / —',
];

const PACT_MAGIC_SLOTS: readonly string[] = [
  '1 (Lv 1)',
  '2 (Lv 1)',
  '2 (Lv 2)',
  '2 (Lv 2)',
  '2 (Lv 3)',
  '2 (Lv 3)',
  '2 (Lv 4)',
  '2 (Lv 4)',
  '2 (Lv 5)',
  '2 (Lv 5)',
  '3 (Lv 5)',
  '3 (Lv 5)',
  '3 (Lv 5)',
  '3 (Lv 5)',
  '3 (Lv 5)',
  '3 (Lv 5)',
  '4 (Lv 5)',
  '4 (Lv 5)',
  '4 (Lv 5)',
  '4 (Lv 5)',
];

function getProficiencyBonus(level: number): string {
  if (level <= 4) return '+2';
  if (level <= 8) return '+3';
  if (level <= 12) return '+4';
  if (level <= 16) return '+5';
  return '+6';
}

function getSpellSlotsForLevel(spellcasting: string, level: number): string {
  const index = Math.max(0, Math.min(19, level - 1));
  switch (spellcasting) {
    case 'Full Caster':
      return FULL_CASTER_SLOTS_L1_TO_L5[index] ?? '—';
    case 'Half Caster':
      return HALF_CASTER_SLOTS_L1_TO_L5[index] ?? '—';
    case 'Third Caster':
      return THIRD_CASTER_SLOTS_L1_TO_L5[index] ?? '—';
    case 'Pact Magic':
      return PACT_MAGIC_SLOTS[index] ?? '—';
    default:
      return '—';
  }
}

export class ClassCreatorViewModel {
  private readonly writeModel: IWriteHomebrewModel;
  private readonly storageKey?: string;
  private readonly listeners = new Set<Listener>();

  public draft: ClassCreatorDraft = createDefaultClassDraft();
  public featureDraft: ClassFeatureDraft | null = null;
  public activeAttachmentModal: TraitAttachmentCategory | null = null;
  public editingAttachment: TraitAttachment | null = null;
  public editingId: string | null = null;
  public isLevelScalingModalOpen = false;
  public isSaving = false;
  public error: string | null = null;
  public savedEntry: HomebrewEntryDto | null = null;

  public constructor(writeModel: IWriteHomebrewModel, storageKey?: string) {
    this.writeModel = writeModel;
    this.storageKey = storageKey;
    const saved = loadHomebrewDraft<ClassCreatorDraft>(storageKey);
    if (saved) {
      this.draft = {
        ...createDefaultClassDraft(),
        ...saved,
        armour: Array.isArray(saved.armour) ? [...saved.armour] : [],
        weapons: Array.isArray(saved.weapons) ? [...saved.weapons] : [],
        features: Array.isArray(saved.features)
          ? saved.features.map((f) => ({ ...f, attachments: cloneAttachments(f.attachments) }))
          : [],
        levelScaling: saved.levelScaling
          ? {
              ...createDefaultLevelScaling(),
              ...saved.levelScaling,
              rows: Array.isArray(saved.levelScaling.rows)
                ? saved.levelScaling.rows.map((r) => ({ ...r }))
                : [],
            }
          : createDefaultLevelScaling(),
      };
    }
  }

  public loadForEdit(entry: HomebrewEntryDto): void {
    const payload = (entry.payload ?? {}) as Record<string, unknown>;
    const rawFeatures = Array.isArray(payload.features)
      ? (payload.features as ClassFeatureDraft[])
      : [];
    const rawScaling =
      payload.levelScaling && typeof payload.levelScaling === 'object'
        ? (payload.levelScaling as Partial<ClassLevelScalingDraft>)
        : null;
    this.editingId = entry.id;
    this.draft = {
      name: entry.name ?? '',
      hitDie: typeof payload.hitDie === 'string' ? payload.hitDie : '',
      subclassLevel: typeof payload.subclassLevel === 'number' ? payload.subclassLevel : 3,
      spellcasting: typeof payload.spellcasting === 'string' ? payload.spellcasting : '',
      keyStats: typeof payload.keyStats === 'string' ? payload.keyStats : '',
      savingThrows: typeof payload.savingThrows === 'string' ? payload.savingThrows : '',
      proficiencies: typeof payload.proficiencies === 'string' ? payload.proficiencies : '',
      armour: Array.isArray(payload.armour)
        ? payload.armour.filter((v): v is string => typeof v === 'string')
        : [],
      weapons: Array.isArray(payload.weapons)
        ? payload.weapons.filter((v): v is string => typeof v === 'string')
        : [],
      startingEquipment:
        typeof payload.startingEquipment === 'string' ? payload.startingEquipment : '',
      lore: entry.description ?? '',
      usePresetTemplate: false,
      presetTemplateName: '',
      features: rawFeatures.map((f) => ({
        ...f,
        attachments: cloneAttachments(f.attachments),
      })),
      levelScaling: rawScaling
        ? {
            ...createDefaultLevelScaling(),
            ...rawScaling,
            rows: Array.isArray(rawScaling.rows) ? rawScaling.rows.map((r) => ({ ...r })) : [],
          }
        : createDefaultLevelScaling(),
    };
    this.featureDraft = null;
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.isLevelScalingModalOpen = false;
    this.error = null;
    this.savedEntry = null;
    this.notify();
  }

  public clearEditing(): void {
    if (!this.editingId) {
      return;
    }
    this.editingId = null;
    const saved = loadHomebrewDraft<ClassCreatorDraft>(this.storageKey);
    this.draft = saved
      ? {
          ...createDefaultClassDraft(),
          ...saved,
          armour: Array.isArray(saved.armour) ? [...saved.armour] : [],
          weapons: Array.isArray(saved.weapons) ? [...saved.weapons] : [],
          features: Array.isArray(saved.features)
            ? saved.features.map((f) => ({ ...f, attachments: cloneAttachments(f.attachments) }))
            : [],
          levelScaling: saved.levelScaling
            ? {
                ...createDefaultLevelScaling(),
                ...saved.levelScaling,
                rows: Array.isArray(saved.levelScaling.rows)
                  ? saved.levelScaling.rows.map((r) => ({ ...r }))
                  : [],
              }
            : createDefaultLevelScaling(),
        }
      : createDefaultClassDraft();
    this.featureDraft = null;
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.isLevelScalingModalOpen = false;
    this.error = null;
    this.notify();
  }

  public get canContinueToOverview(): boolean {
    return (
      this.draft.name.trim().length > 0 &&
      this.draft.lore.trim().length > 0 &&
      this.draft.armour.length > 0 &&
      this.draft.weapons.length > 0
    );
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): ClassCreatorSnapshot {
    return {
      draft: {
        ...this.draft,
        armour: [...this.draft.armour],
        weapons: [...this.draft.weapons],
        features: this.draft.features.map((feature) => ({
          ...feature,
          attachments: cloneAttachments(feature.attachments),
        })),
        levelScaling: {
          ...this.draft.levelScaling,
          rows: this.draft.levelScaling.rows.map((row) => ({ ...row })),
        },
      },
      featureDraft: this.featureDraft
        ? {
            ...this.featureDraft,
            attachments: cloneAttachments(this.featureDraft.attachments),
          }
        : null,
      activeAttachmentModal: this.activeAttachmentModal,
      editingAttachment: this.editingAttachment ? cloneAttachment(this.editingAttachment) : null,
      isLevelScalingModalOpen: this.isLevelScalingModalOpen,
      isSaving: this.isSaving,
      error: this.error,
      savedEntry: this.savedEntry,
      canContinueToOverview: this.canContinueToOverview,
    };
  }

  public updateIdentity(partial: ClassIdentityUpdate): void {
    this.draft = {
      ...this.draft,
      ...partial,
    };
    this.error = null;
    this.notify();
  }

  public setUsePresetTemplate(usePreset: boolean): void {
    if (!usePreset) {
      this.draft = {
        ...this.draft,
        usePresetTemplate: false,
        presetTemplateName: '',
        features: this.draft.features.filter((feature) => !feature.isPreset),
      };
    } else {
      this.draft = {
        ...this.draft,
        usePresetTemplate: true,
      };
    }
    this.notify();
  }

  public applyPresetTemplate(templateName: string): void {
    const template = SRD_CLASS_PRESET_TEMPLATES[templateName];
    const customFeatures = this.draft.features.filter((feature) => !feature.isPreset);

    if (!template) {
      this.draft = {
        ...this.draft,
        presetTemplateName: '',
        features: customFeatures,
      };
      this.notify();
      return;
    }

    const presetFeatures: ClassFeatureDraft[] = template.features.map((item, index) => ({
      id: `preset-${templateName.toLowerCase()}-${item.level}-${index}`,
      name: item.name,
      level: item.level,
      description: item.description,
      isPreset: true,
      attachments: createEmptyAttachments(),
    }));

    const merged = [...customFeatures, ...presetFeatures].sort((a, b) => a.level - b.level);

    this.draft = {
      ...this.draft,
      usePresetTemplate: true,
      presetTemplateName: templateName,
      hitDie: this.draft.hitDie || template.hitDie,
      subclassLevel: this.draft.subclassLevel ?? template.subclassLevel,
      spellcasting: this.draft.spellcasting || template.spellcasting,
      features: merged,
    };
    this.notify();
  }

  public startNewFeature(defaultLevel = 1): void {
    this.featureDraft = {
      id: generateClassLocalId('feature'),
      name: '',
      level: defaultLevel,
      description: '',
      attachments: createEmptyAttachments(),
    };
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.notify();
  }

  public startEditFeature(featureId: string): void {
    const existing = this.draft.features.find((feature) => feature.id === featureId);
    if (!existing) {
      this.startNewFeature();
      return;
    }

    this.featureDraft = {
      ...existing,
      attachments: cloneAttachments(existing.attachments),
    };
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.notify();
  }

  public updateFeatureDraft(
    partial: Partial<Pick<ClassFeatureDraft, 'name' | 'level' | 'description'>>,
  ): void {
    if (!this.featureDraft) {
      this.startNewFeature();
    }
    this.featureDraft = {
      ...this.featureDraft!,
      ...partial,
    };
    this.notify();
  }

  public openAttachmentModal(category: TraitAttachmentCategory): void {
    this.activeAttachmentModal = category;
    this.editingAttachment = null;
    this.notify();
  }

  public openEditAttachmentModal(category: TraitAttachmentCategory, attachmentId: string): void {
    if (!this.featureDraft) {
      return;
    }
    const existing = this.featureDraft.attachments[category].find(
      (item) => item.id === attachmentId,
    );
    if (!existing) {
      return;
    }
    this.activeAttachmentModal = category;
    this.editingAttachment = cloneAttachment(existing);
    this.notify();
  }

  public closeAttachmentModal(): void {
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.notify();
  }

  public addAttachmentToDraft(
    category: TraitAttachmentCategory,
    label: string,
    detail: string,
    levelRequired?: number,
    actions?: OptionActionDraft[],
    modifierConfig?: ModifierConfigDraft,
    spellConfig?: SpellConfigDraft,
    creatureConfig?: CreatureConfigDraft,
  ): void {
    if (!this.featureDraft) {
      this.startNewFeature();
    }

    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      return;
    }

    const attachment: TraitAttachment = {
      id: generateClassLocalId(category),
      category,
      label: trimmedLabel,
      detail: detail.trim(),
      ...(typeof levelRequired === 'number' && !Number.isNaN(levelRequired)
        ? { levelRequired }
        : {}),
      ...(actions && actions.length > 0 ? { actions: actions.map(cloneOptionAction) } : {}),
      ...(modifierConfig ? { modifierConfig: { ...modifierConfig } } : {}),
      ...(spellConfig ? { spellConfig: { ...spellConfig, spells: [...spellConfig.spells] } } : {}),
      ...(creatureConfig ? { creatureConfig: { ...creatureConfig } } : {}),
    };

    const current = this.featureDraft!;
    this.featureDraft = {
      ...current,
      attachments: {
        ...current.attachments,
        [category]: [...current.attachments[category], attachment],
      },
    };
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.notify();
  }

  public updateAttachmentInDraft(
    category: TraitAttachmentCategory,
    attachmentId: string,
    label: string,
    detail: string,
    levelRequired?: number,
    actions?: OptionActionDraft[],
    modifierConfig?: ModifierConfigDraft,
    spellConfig?: SpellConfigDraft,
    creatureConfig?: CreatureConfigDraft,
  ): void {
    if (!this.featureDraft) {
      return;
    }

    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      return;
    }

    const updated: TraitAttachment = {
      id: attachmentId,
      category,
      label: trimmedLabel,
      detail: detail.trim(),
      ...(typeof levelRequired === 'number' && !Number.isNaN(levelRequired)
        ? { levelRequired }
        : {}),
      ...(actions && actions.length > 0 ? { actions: actions.map(cloneOptionAction) } : {}),
      ...(modifierConfig ? { modifierConfig: { ...modifierConfig } } : {}),
      ...(spellConfig ? { spellConfig: { ...spellConfig, spells: [...spellConfig.spells] } } : {}),
      ...(creatureConfig ? { creatureConfig: { ...creatureConfig } } : {}),
    };

    const current = this.featureDraft;
    this.featureDraft = {
      ...current,
      attachments: {
        ...current.attachments,
        [category]: current.attachments[category].map((item) =>
          item.id === attachmentId ? updated : item,
        ),
      },
    };
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.notify();
  }

  public removeAttachmentFromDraft(category: TraitAttachmentCategory, attachmentId: string): void {
    if (!this.featureDraft) {
      return;
    }

    this.featureDraft = {
      ...this.featureDraft,
      attachments: {
        ...this.featureDraft.attachments,
        [category]: this.featureDraft.attachments[category].filter(
          (item) => item.id !== attachmentId,
        ),
      },
    };
    this.notify();
  }

  public saveFeatureDraft(): boolean {
    if (!this.featureDraft) {
      return false;
    }

    const trimmedName = this.featureDraft.name.trim();
    if (!trimmedName) {
      return false;
    }

    const normalizedLevel = Math.max(1, Math.min(20, Math.floor(this.featureDraft.level || 1)));
    const committed: ClassFeatureDraft = {
      ...this.featureDraft,
      name: trimmedName,
      level: normalizedLevel,
      description: this.featureDraft.description.trim(),
      attachments: cloneAttachments(this.featureDraft.attachments),
    };

    const existingIndex = this.draft.features.findIndex((item) => item.id === committed.id);
    const nextFeatures =
      existingIndex >= 0
        ? this.draft.features.map((item, idx) => (idx === existingIndex ? committed : item))
        : [...this.draft.features, committed];

    nextFeatures.sort((a, b) => a.level - b.level);

    this.draft = {
      ...this.draft,
      features: nextFeatures,
    };
    this.featureDraft = null;
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.notify();
    return true;
  }

  public removeFeature(featureId: string): void {
    this.draft = {
      ...this.draft,
      features: this.draft.features.filter((feature) => feature.id !== featureId),
    };
    this.notify();
  }

  public openLevelScalingModal(): void {
    this.isLevelScalingModalOpen = true;
    this.notify();
  }

  public closeLevelScalingModal(): void {
    this.isLevelScalingModalOpen = false;
    this.notify();
  }

  public saveLevelScaling(scaling: ClassLevelScalingDraft): void {
    const sortedRows = [...scaling.rows]
      .filter((row) => row.value.trim().length > 0)
      .map((row) => ({
        level: Math.max(1, Math.min(20, Math.floor(row.level))),
        value: row.value.trim(),
      }))
      .sort((a, b) => a.level - b.level);

    this.draft = {
      ...this.draft,
      levelScaling: {
        columnName: scaling.columnName.trim() || 'Scaling Die',
        ...(scaling.scalingType !== undefined ? { scalingType: scaling.scalingType } : {}),
        ...(scaling.snippetPlaceholder !== undefined
          ? { snippetPlaceholder: scaling.snippetPlaceholder }
          : {}),
        rows: sortedRows,
      },
    };
    this.isLevelScalingModalOpen = false;
    this.notify();
  }

  public getProgressionTable(): ClassProgressionRow[] {
    const subclassUnlockLevel = this.draft.subclassLevel ?? 3;
    const asiLevels = new Set([4, 8, 12, 16]);
    const sortedScaling = [...this.draft.levelScaling.rows].sort((a, b) => a.level - b.level);
    const rows: ClassProgressionRow[] = [];

    for (let level = 1; level <= 20; level += 1) {
      const featuresAtLevel = this.draft.features
        .filter((feature) => feature.level === level)
        .map((feature) => feature.name);

      if (level === subclassUnlockLevel) {
        const classNamePrefix = this.draft.name.trim() ? `${this.draft.name.trim()} ` : '';
        featuresAtLevel.push(`${classNamePrefix}Subclass Feature`);
      }

      if (asiLevels.has(level)) {
        featuresAtLevel.push('Ability Score Improvement (ASI / Feat)');
      }

      if (level === 19) {
        featuresAtLevel.push('Epic Boon');
      }

      let scalingValue = '—';
      for (const scaleRow of sortedScaling) {
        if (scaleRow.level <= level) {
          scalingValue = scaleRow.value;
        }
      }

      rows.push({
        level,
        proficiencyBonus: getProficiencyBonus(level),
        features: featuresAtLevel,
        spellSlots: getSpellSlotsForLevel(this.draft.spellcasting, level),
        scalingValue,
      });
    }

    return rows;
  }

  public buildCreateRequest(): CreateHomebrewRequest {
    const trimmedName = this.draft.name.trim();
    const trimmedLore = this.draft.lore.trim();
    const shortDescription =
      trimmedLore.length > 160 ? `${trimmedLore.slice(0, 157)}...` : trimmedLore;

    return {
      type: 'class',
      name: trimmedName,
      shortDescription,
      description: trimmedLore || trimmedName,
      payload: {
        hitDie: this.draft.hitDie || 'd8',
        subclassLevel: this.draft.subclassLevel ?? 3,
        spellcasting: this.draft.spellcasting || 'None',
        keyStats: this.draft.keyStats,
        savingThrows: this.draft.savingThrows,
        proficiencies: this.draft.proficiencies,
        armour: [...this.draft.armour],
        weapons: [...this.draft.weapons],
        startingEquipment: this.draft.startingEquipment,
        features: this.draft.features.map((feature) => ({
          ...feature,
          attachments: cloneAttachments(feature.attachments),
        })),
        levelScaling: {
          ...this.draft.levelScaling,
          rows: this.draft.levelScaling.rows.map((row) => ({ ...row })),
        },
      },
    };
  }

  public async saveClass(): Promise<HomebrewEntryDto | null> {
    this.isSaving = true;
    this.error = null;
    this.notify();

    try {
      const request = this.buildCreateRequest();
      const saved =
        this.editingId && this.writeModel.update
          ? await this.writeModel.update(this.editingId, request)
          : await this.writeModel.create(request);
      this.savedEntry = saved;
      this.error = null;
      if (!this.editingId) {
        clearHomebrewDraft(this.storageKey);
      }
      this.editingId = null;
      return saved;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to save homebrew class';
      this.savedEntry = null;
      return null;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public reset(): void {
    this.draft = createDefaultClassDraft();
    this.featureDraft = null;
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.editingId = null;
    this.isLevelScalingModalOpen = false;
    this.isSaving = false;
    this.error = null;
    this.savedEntry = null;
    clearHomebrewDraft(this.storageKey);
    this.notify();
  }

  private notify(): void {
    if (this.storageKey && !this.editingId) {
      saveHomebrewDraft(this.storageKey, this.draft);
    }
    for (const listener of this.listeners) {
      listener();
    }
  }
}

const sharedClassCreatorViewModel = new ClassCreatorViewModel(
  new HomebrewModel(new ApiClient(undefined, sharedCookieConsentViewModel)),
  'mh_hb_draft_class',
);

export function useClassCreatorViewModel(): {
  vm: ClassCreatorViewModel;
  state: ClassCreatorSnapshot;
} {
  const [state, setState] = useState<ClassCreatorSnapshot>(() =>
    sharedClassCreatorViewModel.getSnapshot(),
  );

  useEffect(() => {
    const unsubscribe = sharedClassCreatorViewModel.subscribe(() => {
      setState(sharedClassCreatorViewModel.getSnapshot());
    });
    return unsubscribe;
  }, []);

  return { vm: sharedClassCreatorViewModel, state };
}
