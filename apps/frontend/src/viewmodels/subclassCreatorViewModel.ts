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
import type { ClassFeatureDraft } from './classCreatorViewModel.js';
import type {
  CreatureConfigDraft,
  ModifierConfigDraft,
  OptionActionDraft,
  SpellConfigDraft,
  TraitAttachment,
  TraitAttachmentCategory,
  TraitAttachmentsMap,
} from './speciesCreatorViewModel.js';

export const SRD_BASE_CLASS_NAMES = [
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

export const SRD_SUBCLASS_LEVEL_GAPS: Record<string, readonly number[]> = {
  Barbarian: [3, 6, 10, 14],
  Bard: [3, 6, 14],
  Cleric: [3, 6, 17],
  Druid: [3, 6, 10, 14],
  Fighter: [3, 7, 10, 15, 18],
  Monk: [3, 6, 11, 17],
  Paladin: [3, 7, 15, 20],
  Ranger: [3, 7, 11, 15],
  Rogue: [3, 9, 13, 17],
  Sorcerer: [3, 6, 14, 18],
  Warlock: [3, 6, 10, 14],
  Wizard: [3, 6, 10, 14],
};

export interface SubclassTemplateOption {
  name: string;
  baseClass: string;
  features: ReadonlyArray<{ level: number; name: string; description: string }>;
}

export const SRD_SUBCLASS_TEMPLATES: readonly SubclassTemplateOption[] = [
  {
    name: 'Path of the Berserker',
    baseClass: 'Barbarian',
    features: [
      {
        level: 3,
        name: 'Frenzy',
        description: 'Deal extra Rage damage on your first Reckless Attack hit each turn.',
      },
      {
        level: 6,
        name: 'Mindless Rage',
        description: 'Immunity to Charmed and Frightened while raging.',
      },
      {
        level: 10,
        name: 'Retaliation',
        description: 'Use a Reaction to make a melee strike against an adjacent attacker.',
      },
      {
        level: 14,
        name: 'Intimidating Presence',
        description: 'Frighten nearby enemies as a Bonus Action.',
      },
    ],
  },
  {
    name: 'College of Lore',
    baseClass: 'Bard',
    features: [
      {
        level: 3,
        name: 'Bonus Proficiencies & Cutting Words',
        description: 'Gain three skills and subtract Bardic Inspiration from enemy rolls.',
      },
      {
        level: 6,
        name: 'Magical Discoveries',
        description: 'Learn two spells from the Cleric, Druid, or Wizard spell lists.',
      },
      {
        level: 14,
        name: 'Peerless Skill',
        description: 'Add Bardic Inspiration to your own failed ability checks or attacks.',
      },
    ],
  },
  {
    name: 'Life Domain',
    baseClass: 'Cleric',
    features: [
      {
        level: 3,
        name: 'Disciple of Life & Preserve Life',
        description: 'Boost healing spells and restore ally HP with Channel Divinity.',
      },
      {
        level: 6,
        name: 'Blessed Healer',
        description: 'Regain HP whenever you cast a healing spell on another creature.',
      },
      {
        level: 17,
        name: 'Supreme Healing',
        description: 'Use the maximum possible value for healing spell dice.',
      },
    ],
  },
  {
    name: 'Circle of the Land',
    baseClass: 'Druid',
    features: [
      {
        level: 3,
        name: 'Circle Spells & Land’s Aid',
        description: 'Prepare terrain spells and channel Wild Shape into a healing burst.',
      },
      {
        level: 6,
        name: 'Natural Recovery',
        description: 'Cast one Circle spell free and recover expended spell slots on a Short Rest.',
      },
      {
        level: 10,
        name: 'Nature’s Ward',
        description: 'Immunity to Poisoned and resistance tied to your chosen terrain.',
      },
      {
        level: 14,
        name: 'Nature’s Sanctuary',
        description: 'Summon protective spectral vines and trees granting cover and resistance.',
      },
    ],
  },
  {
    name: 'Champion',
    baseClass: 'Fighter',
    features: [
      {
        level: 3,
        name: 'Improved Critical & Remarkable Athlete',
        description: 'Score critical hits on 19–20 and gain Advantage on Initiative and Athletics.',
      },
      {
        level: 7,
        name: 'Additional Fighting Style',
        description: 'Gain a second Fighting Style feat.',
      },
      {
        level: 10,
        name: 'Heroic Warrior',
        description: 'Gain Heroic Inspiration at the start of combat turns.',
      },
      { level: 15, name: 'Superior Critical', description: 'Score critical hits on 18–20.' },
      {
        level: 18,
        name: 'Survivor',
        description:
          'Advantage on Death Saves and regain HP at the start of your turn when Bloodied.',
      },
    ],
  },
  {
    name: 'Warrior of the Open Hand',
    baseClass: 'Monk',
    features: [
      {
        level: 3,
        name: 'Open Hand Technique',
        description: 'Addle, Push, or Topple foes hit by Flurry of Blows.',
      },
      {
        level: 6,
        name: 'Wholeness of Body',
        description: 'Heal yourself as a Bonus Action using your Martial Arts die.',
      },
      {
        level: 11,
        name: 'Fleet Step',
        description: 'Use Step of the Wind whenever you take another Bonus Action.',
      },
      {
        level: 17,
        name: 'Quivering Palm',
        description: 'Infuse lethal vibrations into an unarmed strike.',
      },
    ],
  },
  {
    name: 'Oath of Devotion',
    baseClass: 'Paladin',
    features: [
      {
        level: 3,
        name: 'Oath Spells & Sacred Weapon',
        description: 'Always-prepared Oath spells and imbue your weapon with radiant light.',
      },
      {
        level: 7,
        name: 'Aura of Devotion',
        description: 'You and nearby allies cannot be Charmed.',
      },
      {
        level: 15,
        name: 'Smite of Protection',
        description: 'Divine Smite wraps nearby allies in half cover.',
      },
      {
        level: 20,
        name: 'Holy Nimbus',
        description: 'Emit bright sunlight that damages enemies and grants Advantage on saves.',
      },
    ],
  },
  {
    name: 'Hunter',
    baseClass: 'Ranger',
    features: [
      {
        level: 3,
        name: "Hunter's Lore & Hunter's Prey",
        description: 'Learn target immunities and choose Colossus Slayer or Horde Breaker.',
      },
      {
        level: 7,
        name: 'Defensive Tactics',
        description: 'Choose Escape the Horde or Multiattack Defense.',
      },
      {
        level: 11,
        name: "Superior Hunter's Prey",
        description: "Deal extra Hunter's Mark damage to a second creature nearby.",
      },
      {
        level: 15,
        name: "Superior Hunter's Defense",
        description: 'Use a Reaction to gain resistance to a triggering damage type.',
      },
    ],
  },
  {
    name: 'Thief',
    baseClass: 'Rogue',
    features: [
      {
        level: 3,
        name: 'Fast Hands & Second-Story Work',
        description: 'Use Sleight of Hand or Magic items as a Bonus Action and gain a Climb Speed.',
      },
      {
        level: 9,
        name: 'Supreme Sneak',
        description: 'Cunning Strike option to remain Hidden after attacking.',
      },
      {
        level: 13,
        name: 'Use Magic Device',
        description: 'Attune to up to four magic items and use scrolls reliably.',
      },
      {
        level: 17,
        name: "Thief's Reflexes",
        description: 'Take two turns during the first round of combat.',
      },
    ],
  },
  {
    name: 'Draconic Sorcery',
    baseClass: 'Sorcerer',
    features: [
      {
        level: 3,
        name: 'Draconic Resilience & Draconic Spells',
        description: 'Bonus HP, unarmored AC 10 + DEX + CHA, and always-prepared spells.',
      },
      {
        level: 6,
        name: 'Elemental Affinity',
        description: 'Gain elemental resistance and add CHA modifier to matching spell damage.',
      },
      {
        level: 14,
        name: 'Dragon Wings',
        description: 'Manifest draconic wings for a 60 ft Fly Speed.',
      },
      {
        level: 18,
        name: 'Dragon Companion',
        description: 'Cast Summon Dragon without material components or concentration.',
      },
    ],
  },
  {
    name: 'Fiend Patron',
    baseClass: 'Warlock',
    features: [
      {
        level: 3,
        name: "Dark One's Blessing & Fiend Spells",
        description: 'Gain Temporary HP when foes fall nearby plus always-prepared Fiend spells.',
      },
      {
        level: 6,
        name: "Dark One's Own Luck",
        description: 'Add 1d10 to an ability check or saving throw.',
      },
      {
        level: 10,
        name: 'Fiendish Resilience',
        description: 'Choose a damage type to resist after each rest.',
      },
      {
        level: 14,
        name: 'Hurl Through Hell',
        description: 'Banish a struck foe through the Lower Planes for heavy psychic damage.',
      },
    ],
  },
  {
    name: 'Evoker',
    baseClass: 'Wizard',
    features: [
      {
        level: 3,
        name: 'Evocation Savant & Potent Cantrip',
        description: 'Copy Evocation spells faster and deal half damage on saved cantrips.',
      },
      {
        level: 6,
        name: 'Sculpt Spells',
        description: 'Protect chosen allies from your area-of-effect Evocation spells.',
      },
      {
        level: 10,
        name: 'Empowered Evocation',
        description: 'Add your Intelligence modifier to one damage roll of Evocation spells.',
      },
      {
        level: 14,
        name: 'Overchannel',
        description: 'Deal maximum damage with a 1st–5th level Wizard spell.',
      },
    ],
  },
];

export interface SubclassCreatorDraft {
  baseClass: string;
  copyFromSubclass: string;
  name: string;
  grantsAdditionalSpellcasting: boolean;
  spellcastingAbility: string;
  shortDescription: string;
  lore: string;
  features: ClassFeatureDraft[];
}

export type SubclassIdentityUpdate = Partial<Omit<SubclassCreatorDraft, 'features'>>;

export interface SubclassCreatorSnapshot {
  draft: SubclassCreatorDraft;
  levelGaps: readonly number[];
  featureDraft: ClassFeatureDraft | null;
  activeAttachmentModal: TraitAttachmentCategory | null;
  editingAttachment: TraitAttachment | null;
  isSaving: boolean;
  error: string | null;
  savedEntry: HomebrewEntryDto | null;
  canContinueToOverview: boolean;
}

type Listener = () => void;

let subclassIdCounter = 1;
function generateSubclassLocalId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : String(subclassIdCounter++);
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

function createDefaultSubclassDraft(): SubclassCreatorDraft {
  return {
    baseClass: '',
    copyFromSubclass: '',
    name: '',
    grantsAdditionalSpellcasting: false,
    spellcastingAbility: '',
    shortDescription: '',
    lore: '',
    features: [],
  };
}

export class SubclassCreatorViewModel {
  private readonly writeModel: IWriteHomebrewModel;
  private readonly storageKey?: string;
  private readonly listeners = new Set<Listener>();

  public draft: SubclassCreatorDraft = createDefaultSubclassDraft();
  public featureDraft: ClassFeatureDraft | null = null;
  public activeAttachmentModal: TraitAttachmentCategory | null = null;
  public editingAttachment: TraitAttachment | null = null;
  public editingId: string | null = null;
  public isSaving = false;
  public error: string | null = null;
  public savedEntry: HomebrewEntryDto | null = null;

  public constructor(writeModel: IWriteHomebrewModel, storageKey?: string) {
    this.writeModel = writeModel;
    this.storageKey = storageKey;
    const saved = loadHomebrewDraft<SubclassCreatorDraft>(storageKey);
    if (saved) {
      this.draft = {
        ...createDefaultSubclassDraft(),
        ...saved,
        features: Array.isArray(saved.features)
          ? saved.features.map((f) => ({ ...f, attachments: cloneAttachments(f.attachments) }))
          : [],
      };
    }
  }

  public loadForEdit(entry: HomebrewEntryDto): void {
    const payload = (entry.payload ?? {}) as Record<string, unknown>;
    const rawFeatures = Array.isArray(payload.features)
      ? (payload.features as ClassFeatureDraft[])
      : [];
    this.editingId = entry.id;
    this.draft = {
      baseClass: typeof payload.parentClass === 'string' ? payload.parentClass : '',
      copyFromSubclass:
        typeof payload.copyFromSubclass === 'string' ? payload.copyFromSubclass : '',
      name: entry.name ?? '',
      grantsAdditionalSpellcasting: Boolean(payload.grantsAdditionalSpellcasting),
      spellcastingAbility:
        typeof payload.spellcastingAbility === 'string' ? payload.spellcastingAbility : '',
      shortDescription: entry.shortDescription ?? '',
      lore: entry.description ?? '',
      features: rawFeatures.map((f) => ({
        ...f,
        attachments: cloneAttachments(f.attachments),
      })),
    };
    this.featureDraft = null;
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.error = null;
    this.savedEntry = null;
    this.notify();
  }

  public clearEditing(): void {
    if (!this.editingId) {
      return;
    }
    this.editingId = null;
    const saved = loadHomebrewDraft<SubclassCreatorDraft>(this.storageKey);
    this.draft = saved
      ? {
          ...createDefaultSubclassDraft(),
          ...saved,
          features: Array.isArray(saved.features)
            ? saved.features.map((f) => ({ ...f, attachments: cloneAttachments(f.attachments) }))
            : [],
        }
      : createDefaultSubclassDraft();
    this.featureDraft = null;
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.error = null;
    this.notify();
  }

  public get levelGaps(): readonly number[] {
    const trimmedClass = this.draft.baseClass.trim();
    if (!trimmedClass) {
      return [];
    }
    return SRD_SUBCLASS_LEVEL_GAPS[trimmedClass] ?? [3, 6, 10, 14];
  }

  public get canContinueToOverview(): boolean {
    return (
      this.draft.baseClass.trim().length > 0 &&
      this.draft.name.trim().length > 0 &&
      this.draft.lore.trim().length > 0
    );
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): SubclassCreatorSnapshot {
    return {
      draft: {
        ...this.draft,
        features: this.draft.features.map((feature) => ({
          ...feature,
          attachments: cloneAttachments(feature.attachments),
        })),
      },
      levelGaps: [...this.levelGaps],
      featureDraft: this.featureDraft
        ? {
            ...this.featureDraft,
            attachments: cloneAttachments(this.featureDraft.attachments),
          }
        : null,
      activeAttachmentModal: this.activeAttachmentModal,
      editingAttachment: this.editingAttachment ? cloneAttachment(this.editingAttachment) : null,
      isSaving: this.isSaving,
      error: this.error,
      savedEntry: this.savedEntry,
      canContinueToOverview: this.canContinueToOverview,
    };
  }

  public updateIdentity(partial: SubclassIdentityUpdate): void {
    const baseClassChanged =
      partial.baseClass !== undefined && partial.baseClass !== this.draft.baseClass;

    this.draft = {
      ...this.draft,
      ...partial,
      ...(baseClassChanged
        ? {
            copyFromSubclass: '',
            features: this.draft.features.filter((feature) => !feature.isPreset),
          }
        : {}),
    };
    this.error = null;
    this.notify();
  }

  public copyFromSubclassTemplate(templateName: string): void {
    const cleaned = templateName.replace(/\s*\(SRD 5\.2\)\s*$/i, '').trim();
    const customFeatures = this.draft.features.filter((feature) => !feature.isPreset);

    if (!cleaned) {
      this.draft = {
        ...this.draft,
        copyFromSubclass: '',
        features: customFeatures,
      };
      this.notify();
      return;
    }

    const template = SRD_SUBCLASS_TEMPLATES.find(
      (item) => item.name.toLowerCase() === cleaned.toLowerCase(),
    );

    if (!template) {
      this.draft = {
        ...this.draft,
        copyFromSubclass: templateName.trim(),
        features: customFeatures,
      };
      this.notify();
      return;
    }

    const presetFeatures: ClassFeatureDraft[] = template.features.map((item, index) => ({
      id: `preset-sub-${template.baseClass.toLowerCase()}-${item.level}-${index}`,
      name: item.name,
      level: item.level,
      description: item.description,
      isPreset: true,
      attachments: createEmptyAttachments(),
    }));

    const merged = [...customFeatures, ...presetFeatures].sort((a, b) => a.level - b.level);

    this.draft = {
      ...this.draft,
      baseClass: this.draft.baseClass || template.baseClass,
      copyFromSubclass: templateName.trim(),
      features: merged,
    };
    this.notify();
  }

  public startNewFeature(defaultLevel?: number): void {
    const fallbackLevel = defaultLevel ?? this.levelGaps[0] ?? 3;
    this.featureDraft = {
      id: generateSubclassLocalId('sub-feature'),
      name: '',
      level: fallbackLevel,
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
      id: generateSubclassLocalId(category),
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

    const normalizedLevel = Math.max(1, Math.min(20, Math.floor(this.featureDraft.level || 3)));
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

  public buildCreateRequest(): CreateHomebrewRequest {
    const trimmedName = this.draft.name.trim();
    const trimmedShort = this.draft.shortDescription.trim();
    const trimmedLore = this.draft.lore.trim();
    const fallbackShort =
      trimmedLore.length > 160 ? `${trimmedLore.slice(0, 157)}...` : trimmedLore;

    return {
      type: 'subclass',
      name: trimmedName,
      shortDescription: trimmedShort || fallbackShort,
      description: trimmedLore || trimmedShort || trimmedName,
      payload: {
        parentClass: this.draft.baseClass.trim(),
        featureLevels: [...this.levelGaps],
        copyFromSubclass: this.draft.copyFromSubclass.trim() || null,
        grantsAdditionalSpellcasting: this.draft.grantsAdditionalSpellcasting,
        spellcastingAbility: this.draft.spellcastingAbility.trim() || null,
        features: this.draft.features.map((feature) => ({
          ...feature,
          attachments: cloneAttachments(feature.attachments),
        })),
      },
    };
  }

  public async saveSubclass(): Promise<HomebrewEntryDto | null> {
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
      this.error = err instanceof Error ? err.message : 'Failed to save homebrew subclass';
      this.savedEntry = null;
      return null;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public reset(): void {
    this.draft = createDefaultSubclassDraft();
    this.featureDraft = null;
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.editingId = null;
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

const sharedSubclassCreatorViewModel = new SubclassCreatorViewModel(
  new HomebrewModel(new ApiClient(undefined, sharedCookieConsentViewModel)),
  'mh_hb_draft_subclass',
);

export function useSubclassCreatorViewModel(): {
  vm: SubclassCreatorViewModel;
  state: SubclassCreatorSnapshot;
} {
  const [state, setState] = useState<SubclassCreatorSnapshot>(() =>
    sharedSubclassCreatorViewModel.getSnapshot(),
  );

  useEffect(() => {
    const unsubscribe = sharedSubclassCreatorViewModel.subscribe(() => {
      setState(sharedSubclassCreatorViewModel.getSnapshot());
    });
    return unsubscribe;
  }, []);

  return { vm: sharedSubclassCreatorViewModel, state };
}
