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
  ModifierConfigDraft,
  OptionActionDraft,
  SpellConfigDraft,
  TraitAttachment,
} from './speciesCreatorViewModel.js';

export type BackgroundAttachmentCategory = 'modifiers' | 'options' | 'spells';

export type BackgroundAttachmentsMap = Record<BackgroundAttachmentCategory, TraitAttachment[]>;

export interface BackgroundFeatureDraft {
  id: string;
  name: string;
  description: string;
  attachments: BackgroundAttachmentsMap;
}

export interface BackgroundCreatorDraft {
  name: string;
  originFeat: string;
  abilityBonuses: string[];
  skills: string[];
  toolProficiency: string;
  lore: string;
  equipmentPackageA: string;
  equipmentPackageB: string;
  features: BackgroundFeatureDraft[];
}

export type BackgroundIdentityUpdate = Partial<Omit<BackgroundCreatorDraft, 'features'>>;

export interface BackgroundCreatorSnapshot {
  draft: BackgroundCreatorDraft;
  featureDraft: BackgroundFeatureDraft | null;
  activeAttachmentModal: BackgroundAttachmentCategory | null;
  editingAttachment: TraitAttachment | null;
  isSaving: boolean;
  error: string | null;
  savedEntry: HomebrewEntryDto | null;
  canContinueToOverview: boolean;
}

export const SRD_ORIGIN_FEATS: ReadonlyArray<{ name: string; summary: string }> = [
  {
    name: 'Alert',
    summary: 'Add Proficiency Bonus to Initiative and swap Initiative with an ally',
  },
  { name: 'Crafter', summary: 'Gain 3 Artisan’s Tools, 20% discount, and fast crafting' },
  { name: 'Healer', summary: 'Use a Healer’s Kit to restore Hit Points and reroll 1s on healing' },
  {
    name: 'Lucky',
    summary: 'Gain Luck Points equal to Proficiency Bonus for Advantage or Disadvantage',
  },
  {
    name: 'Magic Initiate (Cleric)',
    summary: 'Learn 2 Cleric cantrips and one 1st-level Cleric spell',
  },
  {
    name: 'Magic Initiate (Druid)',
    summary: 'Learn 2 Druid cantrips and one 1st-level Druid spell',
  },
  {
    name: 'Magic Initiate (Wizard)',
    summary: 'Learn 2 Wizard cantrips and one 1st-level Wizard spell',
  },
  { name: 'Musician', summary: 'Gain 3 Musical Instruments and grant Heroic Inspiration on rests' },
  {
    name: 'Savage Attacker',
    summary: 'Roll weapon damage twice once per turn and use either total',
  },
  { name: 'Skilled', summary: 'Grants proficiency in any 3 Skills or Tools of your choice' },
  {
    name: 'Tavern Brawler',
    summary: 'Enhanced unarmed strikes, improvised weapons, and push on hit',
  },
  { name: 'Tough', summary: 'Maximum Hit Points increase by 2 × character level' },
];

export const ABILITY_SCORE_OPTIONS = [
  'Strength',
  'Dexterity',
  'Constitution',
  'Intelligence',
  'Wisdom',
  'Charisma',
] as const;

export const SKILL_PROFICIENCY_OPTIONS = [
  'Acrobatics',
  'Animal Handling',
  'Arcana',
  'Athletics',
  'Deception',
  'History',
  'Insight',
  'Intimidation',
  'Investigation',
  'Medicine',
  'Nature',
  'Perception',
  'Performance',
  'Persuasion',
  'Religion',
  'Sleight of Hand',
  'Stealth',
  'Survival',
] as const;

export const TOOL_PROFICIENCY_OPTIONS = [
  "Alchemist's Supplies",
  "Brewer's Supplies",
  "Calligrapher's Supplies",
  "Carpenter's Tools",
  "Cartographer's Tools",
  "Cobbler's Tools",
  "Cook's Utensils",
  'Dice Set',
  'Disguise Kit',
  'Dragonchess Set',
  'Forgery Kit',
  'Herbalism Kit',
  "Jeweler's Tools",
  "Leatherworker's Tools",
  "Mason's Tools",
  'Musical Instrument',
  "Navigator's Tools",
  "Painter's Supplies",
  'Playing Card Set',
  "Poisoner's Kit",
  "Potter's Tools",
  "Smith's Tools",
  "Thieves' Tools",
  "Tinker's Tools",
  "Weaver's Tools",
  "Woodcarver's Tools",
] as const;

type Listener = () => void;

let bgIdCounter = 1;
function generateBgLocalId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : String(bgIdCounter++);
  return `${prefix}-${randomPart}`;
}

function createEmptyBackgroundAttachments(): BackgroundAttachmentsMap {
  return {
    modifiers: [],
    options: [],
    spells: [],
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
  };
}

function cloneBackgroundAttachments(source: BackgroundAttachmentsMap): BackgroundAttachmentsMap {
  return {
    modifiers: source.modifiers.map(cloneAttachment),
    options: source.options.map(cloneAttachment),
    spells: source.spells.map(cloneAttachment),
  };
}

function createDefaultBackgroundDraft(): BackgroundCreatorDraft {
  return {
    name: '',
    originFeat: '',
    abilityBonuses: [],
    skills: [],
    toolProficiency: '',
    lore: '',
    equipmentPackageA: '',
    equipmentPackageB: '50 GP',
    features: [],
  };
}

export class BackgroundCreatorViewModel {
  private readonly writeModel: IWriteHomebrewModel;
  private readonly storageKey?: string;
  private readonly listeners = new Set<Listener>();

  public draft: BackgroundCreatorDraft = createDefaultBackgroundDraft();
  public featureDraft: BackgroundFeatureDraft | null = null;
  public activeAttachmentModal: BackgroundAttachmentCategory | null = null;
  public editingAttachment: TraitAttachment | null = null;
  public editingId: string | null = null;
  public isSaving = false;
  public error: string | null = null;
  public savedEntry: HomebrewEntryDto | null = null;

  public constructor(writeModel: IWriteHomebrewModel, storageKey?: string) {
    this.writeModel = writeModel;
    this.storageKey = storageKey;
    const saved = loadHomebrewDraft<BackgroundCreatorDraft>(storageKey);
    if (saved) {
      this.draft = {
        ...createDefaultBackgroundDraft(),
        ...saved,
        abilityBonuses: Array.isArray(saved.abilityBonuses) ? [...saved.abilityBonuses] : [],
        skills: Array.isArray(saved.skills) ? [...saved.skills] : [],
        features: Array.isArray(saved.features)
          ? saved.features.map((f) => ({
              ...f,
              attachments: cloneBackgroundAttachments(f.attachments),
            }))
          : [],
      };
    }
  }

  public loadForEdit(entry: HomebrewEntryDto): void {
    const payload = (entry.payload ?? {}) as Record<string, unknown>;
    const rawFeatures = Array.isArray(payload.features)
      ? (payload.features as BackgroundFeatureDraft[])
      : [];
    this.editingId = entry.id;
    this.draft = {
      name: entry.name ?? '',
      originFeat: typeof payload.originFeat === 'string' ? payload.originFeat : '',
      abilityBonuses: Array.isArray(payload.abilityBonuses)
        ? payload.abilityBonuses.filter((v): v is string => typeof v === 'string')
        : [],
      skills: Array.isArray(payload.skills)
        ? payload.skills.filter((v): v is string => typeof v === 'string')
        : [],
      toolProficiency: typeof payload.toolProficiency === 'string' ? payload.toolProficiency : '',
      lore: entry.description ?? '',
      equipmentPackageA:
        typeof payload.equipmentPackageA === 'string' ? payload.equipmentPackageA : '',
      equipmentPackageB:
        typeof payload.equipmentPackageB === 'string' ? payload.equipmentPackageB : '50 GP',
      features: rawFeatures.map((f) => ({
        ...f,
        attachments: cloneBackgroundAttachments(f.attachments),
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
    const saved = loadHomebrewDraft<BackgroundCreatorDraft>(this.storageKey);
    this.draft = saved
      ? {
          ...createDefaultBackgroundDraft(),
          ...saved,
          abilityBonuses: Array.isArray(saved.abilityBonuses) ? [...saved.abilityBonuses] : [],
          skills: Array.isArray(saved.skills) ? [...saved.skills] : [],
          features: Array.isArray(saved.features)
            ? saved.features.map((f) => ({
                ...f,
                attachments: cloneBackgroundAttachments(f.attachments),
              }))
            : [],
        }
      : createDefaultBackgroundDraft();
    this.featureDraft = null;
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.error = null;
    this.notify();
  }

  public get canContinueToOverview(): boolean {
    return (
      this.draft.name.trim().length > 0 &&
      this.draft.originFeat.trim().length > 0 &&
      this.draft.abilityBonuses.length > 0 &&
      this.draft.skills.length > 0 &&
      this.draft.lore.trim().length > 0
    );
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): BackgroundCreatorSnapshot {
    return {
      draft: {
        ...this.draft,
        abilityBonuses: [...this.draft.abilityBonuses],
        skills: [...this.draft.skills],
        features: this.draft.features.map((feature) => ({
          ...feature,
          attachments: cloneBackgroundAttachments(feature.attachments),
        })),
      },
      featureDraft: this.featureDraft
        ? {
            ...this.featureDraft,
            attachments: cloneBackgroundAttachments(this.featureDraft.attachments),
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

  public updateIdentity(partial: BackgroundIdentityUpdate): void {
    this.draft = {
      ...this.draft,
      ...partial,
      ...(partial.abilityBonuses ? { abilityBonuses: [...partial.abilityBonuses] } : {}),
      ...(partial.skills ? { skills: [...partial.skills] } : {}),
    };
    this.error = null;
    this.notify();
  }

  public addAbilityBonus(ability: string): boolean {
    const trimmed = ability.trim();
    if (!trimmed) {
      return false;
    }
    if (this.draft.abilityBonuses.includes(trimmed) || this.draft.abilityBonuses.length >= 3) {
      return false;
    }
    this.draft = {
      ...this.draft,
      abilityBonuses: [...this.draft.abilityBonuses, trimmed],
    };
    this.notify();
    return true;
  }

  public removeAbilityBonus(ability: string): void {
    this.draft = {
      ...this.draft,
      abilityBonuses: this.draft.abilityBonuses.filter((item) => item !== ability),
    };
    this.notify();
  }

  public addSkill(skill: string): boolean {
    const trimmed = skill.trim();
    if (!trimmed) {
      return false;
    }
    if (this.draft.skills.includes(trimmed) || this.draft.skills.length >= 2) {
      return false;
    }
    this.draft = {
      ...this.draft,
      skills: [...this.draft.skills, trimmed],
    };
    this.notify();
    return true;
  }

  public removeSkill(skill: string): void {
    this.draft = {
      ...this.draft,
      skills: this.draft.skills.filter((item) => item !== skill),
    };
    this.notify();
  }

  public startNewFeature(): void {
    this.featureDraft = {
      id: generateBgLocalId('bg-feature'),
      name: '',
      description: '',
      attachments: createEmptyBackgroundAttachments(),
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
      attachments: cloneBackgroundAttachments(existing.attachments),
    };
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.notify();
  }

  public updateFeatureDraft(
    partial: Partial<Pick<BackgroundFeatureDraft, 'name' | 'description'>>,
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

  public openAttachmentModal(category: BackgroundAttachmentCategory): void {
    this.activeAttachmentModal = category;
    this.editingAttachment = null;
    this.notify();
  }

  public openEditAttachmentModal(
    category: BackgroundAttachmentCategory,
    attachmentId: string,
  ): void {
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
    category: BackgroundAttachmentCategory,
    label: string,
    detail: string,
    actions?: OptionActionDraft[],
    modifierConfig?: ModifierConfigDraft,
    spellConfig?: SpellConfigDraft,
  ): void {
    if (!this.featureDraft) {
      this.startNewFeature();
    }

    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      return;
    }

    const attachment: TraitAttachment = {
      id: generateBgLocalId(category),
      category,
      label: trimmedLabel,
      detail: detail.trim(),
      ...(actions && actions.length > 0 ? { actions: actions.map(cloneOptionAction) } : {}),
      ...(modifierConfig ? { modifierConfig: { ...modifierConfig } } : {}),
      ...(spellConfig ? { spellConfig: { ...spellConfig, spells: [...spellConfig.spells] } } : {}),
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
    category: BackgroundAttachmentCategory,
    attachmentId: string,
    label: string,
    detail: string,
    actions?: OptionActionDraft[],
    modifierConfig?: ModifierConfigDraft,
    spellConfig?: SpellConfigDraft,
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
      ...(actions && actions.length > 0 ? { actions: actions.map(cloneOptionAction) } : {}),
      ...(modifierConfig ? { modifierConfig: { ...modifierConfig } } : {}),
      ...(spellConfig ? { spellConfig: { ...spellConfig, spells: [...spellConfig.spells] } } : {}),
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

  public removeAttachmentFromDraft(
    category: BackgroundAttachmentCategory,
    attachmentId: string,
  ): void {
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

    const committed: BackgroundFeatureDraft = {
      ...this.featureDraft,
      name: trimmedName,
      description: this.featureDraft.description.trim(),
      attachments: cloneBackgroundAttachments(this.featureDraft.attachments),
    };

    const existingIndex = this.draft.features.findIndex((item) => item.id === committed.id);
    const nextFeatures =
      existingIndex >= 0
        ? this.draft.features.map((item, idx) => (idx === existingIndex ? committed : item))
        : [...this.draft.features, committed];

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
    const trimmedLore = this.draft.lore.trim();
    const shortDescription =
      trimmedLore.length > 160 ? `${trimmedLore.slice(0, 157)}...` : trimmedLore;

    return {
      type: 'background',
      name: trimmedName,
      shortDescription,
      description: trimmedLore || trimmedName,
      payload: {
        originFeat: this.draft.originFeat.trim(),
        abilityBonuses: [...this.draft.abilityBonuses],
        skills: [...this.draft.skills],
        toolProficiency: this.draft.toolProficiency.trim() || null,
        equipmentPackageA: this.draft.equipmentPackageA.trim(),
        equipmentPackageB: this.draft.equipmentPackageB.trim() || '50 GP',
        features: this.draft.features.map((feature) => ({
          ...feature,
          attachments: cloneBackgroundAttachments(feature.attachments),
        })),
      },
    };
  }

  public async saveBackground(): Promise<HomebrewEntryDto | null> {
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
      this.error = err instanceof Error ? err.message : 'Failed to save homebrew background';
      this.savedEntry = null;
      return null;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public reset(): void {
    this.draft = createDefaultBackgroundDraft();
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

const sharedBackgroundCreatorViewModel = new BackgroundCreatorViewModel(
  new HomebrewModel(new ApiClient(undefined, sharedCookieConsentViewModel)),
  'mh_hb_draft_background',
);

export function useBackgroundCreatorViewModel(): {
  vm: BackgroundCreatorViewModel;
  state: BackgroundCreatorSnapshot;
} {
  const [state, setState] = useState<BackgroundCreatorSnapshot>(() =>
    sharedBackgroundCreatorViewModel.getSnapshot(),
  );

  useEffect(() => {
    const unsubscribe = sharedBackgroundCreatorViewModel.subscribe(() => {
      setState(sharedBackgroundCreatorViewModel.getSnapshot());
    });
    return unsubscribe;
  }, []);

  return { vm: sharedBackgroundCreatorViewModel, state };
}
