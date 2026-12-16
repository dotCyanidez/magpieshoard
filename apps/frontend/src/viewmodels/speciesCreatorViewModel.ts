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

export type TraitAttachmentCategory =
  'prerequisites' | 'options' | 'modifiers' | 'spells' | 'actions' | 'creatures';

export interface ActionLevelOverrideDraft {
  level: number | null;
  diceType: string;
  diceCount: string;
  fixedValue: string;
  range: string;
  rangeType: string;
  activationType: string;
  activationTime: string;
}

export interface OptionActionDraft {
  id: string;
  name: string;
  description: string;
  actionType: string;
  abilityScore: string;
  levelRequired: number | null;
  isProficient: boolean;
  rangeType: string;
  saveType: string;
  fixedDc: string;
  activationType: string;
  damageDie: string;
  diceAmount: string;
  fixedValue: string;
  activationTime: string;
  damageType: string;
  displayAsAttack: boolean;
  martialArts: boolean;
  resetType: string;
  attackRange: string;
  areaOfEffectType: string;
  weaponSubtype: string;
  levelOverride?: ActionLevelOverrideDraft;
}

export interface ModifierConfigDraft {
  modifierType: string;
  modifierSubtype: string;
  abilityScore: string;
  diceType: string;
  diceCount: string;
  fixedValue: string;
  additionalBonus: string;
  importantDetails: string;
  durationInterval: string;
}

export interface SpellConfigDraft {
  spells: string[];
  spellLevelRestriction: string;
  castOnlyAsRitual: string;
  useProficiencyBonus: boolean;
  activationType: string;
  numberOfUses: string;
  resetType: string;
  countsTowardsSpellsKnown: boolean;
  additionalInfo: string;
  isInfinite: boolean;
}

export interface CreatureConfigDraft {
  creatureRules: string;
  creatureType: string;
  creatureName: string;
}

export interface TraitAttachment {
  id: string;
  category: TraitAttachmentCategory;
  label: string;
  detail: string;
  levelRequired?: number;
  actions?: OptionActionDraft[];
  modifierConfig?: ModifierConfigDraft;
  spellConfig?: SpellConfigDraft;
  creatureConfig?: CreatureConfigDraft;
}

export type TraitAttachmentsMap = Record<TraitAttachmentCategory, TraitAttachment[]>;

export interface SpeciesTraitDraft {
  id: string;
  name: string;
  description: string;
  attachments: TraitAttachmentsMap;
}

export interface SpeciesCreatorDraft {
  name: string;
  shortDescription: string;
  size: string;
  speedFt: number;
  climbingSpeedFt?: number | null;
  swimmingSpeedFt?: number | null;
  creatureType: string;
  hasSubspecies: boolean;
  lore: string;
  traits: SpeciesTraitDraft[];
}

export type SpeciesIdentityUpdate = Partial<Omit<SpeciesCreatorDraft, 'traits'>>;

export interface SpeciesCreatorSnapshot {
  draft: SpeciesCreatorDraft;
  traitDraft: SpeciesTraitDraft | null;
  activeAttachmentModal: TraitAttachmentCategory | null;
  editingAttachment: TraitAttachment | null;
  isSaving: boolean;
  error: string | null;
  savedEntry: HomebrewEntryDto | null;
  canContinueToOverview: boolean;
}

type Listener = () => void;

let idCounter = 1;
function generateLocalId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : String(idCounter++);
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

function cloneAttachments(attachments: TraitAttachmentsMap): TraitAttachmentsMap {
  return {
    prerequisites: attachments.prerequisites.map(cloneAttachment),
    options: attachments.options.map(cloneAttachment),
    modifiers: attachments.modifiers.map(cloneAttachment),
    spells: attachments.spells.map(cloneAttachment),
    actions: attachments.actions.map(cloneAttachment),
    creatures: attachments.creatures.map(cloneAttachment),
  };
}

function cloneTrait(trait: SpeciesTraitDraft): SpeciesTraitDraft {
  return {
    id: trait.id,
    name: trait.name,
    description: trait.description,
    attachments: cloneAttachments(trait.attachments),
  };
}

function createDefaultDraft(): SpeciesCreatorDraft {
  return {
    name: '',
    shortDescription: '',
    size: 'Medium or Small',
    speedFt: 30,
    creatureType: 'Humanoid',
    hasSubspecies: false,
    lore: '',
    traits: [],
  };
}

export class SpeciesCreatorViewModel {
  private readonly writeModel: IWriteHomebrewModel;
  private readonly storageKey?: string;
  private readonly listeners = new Set<Listener>();

  public draft: SpeciesCreatorDraft = createDefaultDraft();
  public traitDraft: SpeciesTraitDraft | null = null;
  public activeAttachmentModal: TraitAttachmentCategory | null = null;
  public editingAttachment: TraitAttachment | null = null;
  public editingId: string | null = null;
  public isSaving = false;
  public error: string | null = null;
  public savedEntry: HomebrewEntryDto | null = null;

  public constructor(writeModel: IWriteHomebrewModel, storageKey?: string) {
    this.writeModel = writeModel;
    this.storageKey = storageKey;
    const saved = loadHomebrewDraft<SpeciesCreatorDraft>(storageKey);
    if (saved) {
      this.draft = {
        ...createDefaultDraft(),
        ...saved,
        traits: Array.isArray(saved.traits) ? saved.traits.map(cloneTrait) : [],
      };
    }
  }

  public loadForEdit(entry: HomebrewEntryDto): void {
    const payload = (entry.payload ?? {}) as Record<string, unknown>;
    const rawTraits = Array.isArray(payload.traits) ? (payload.traits as SpeciesTraitDraft[]) : [];
    this.editingId = entry.id;
    this.draft = {
      name: entry.name ?? '',
      shortDescription: entry.shortDescription ?? '',
      size: typeof payload.size === 'string' ? payload.size : 'Medium or Small',
      speedFt: typeof payload.speedFt === 'number' ? payload.speedFt : 30,
      ...(typeof payload.climbingSpeedFt === 'number'
        ? { climbingSpeedFt: payload.climbingSpeedFt }
        : {}),
      ...(typeof payload.swimmingSpeedFt === 'number'
        ? { swimmingSpeedFt: payload.swimmingSpeedFt }
        : {}),
      creatureType: typeof payload.creatureType === 'string' ? payload.creatureType : 'Humanoid',
      hasSubspecies: Boolean(payload.hasSubspecies),
      lore: entry.description ?? '',
      traits: rawTraits.map(cloneTrait),
    };
    this.traitDraft = null;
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
    const saved = loadHomebrewDraft<SpeciesCreatorDraft>(this.storageKey);
    this.draft = saved
      ? {
          ...createDefaultDraft(),
          ...saved,
          traits: Array.isArray(saved.traits) ? saved.traits.map(cloneTrait) : [],
        }
      : createDefaultDraft();
    this.traitDraft = null;
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.error = null;
    this.notify();
  }

  public get canContinueToOverview(): boolean {
    return this.draft.name.trim().length > 0;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): SpeciesCreatorSnapshot {
    return {
      draft: {
        ...this.draft,
        traits: this.draft.traits.map(cloneTrait),
      },
      traitDraft: this.traitDraft ? cloneTrait(this.traitDraft) : null,
      activeAttachmentModal: this.activeAttachmentModal,
      editingAttachment: this.editingAttachment ? cloneAttachment(this.editingAttachment) : null,
      isSaving: this.isSaving,
      error: this.error,
      savedEntry: this.savedEntry,
      canContinueToOverview: this.canContinueToOverview,
    };
  }

  public updateIdentity(partial: SpeciesIdentityUpdate): void {
    this.draft = {
      ...this.draft,
      ...partial,
    };
    this.notify();
  }

  public startNewTrait(): void {
    this.traitDraft = {
      id: generateLocalId('trait'),
      name: '',
      description: '',
      attachments: createEmptyAttachments(),
    };
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.notify();
  }

  public startEditTrait(traitId: string): void {
    const existing = this.draft.traits.find((trait) => trait.id === traitId);
    if (!existing) {
      return;
    }
    this.traitDraft = cloneTrait(existing);
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.notify();
  }

  public updateTraitDraft(partial: Partial<Pick<SpeciesTraitDraft, 'name' | 'description'>>): void {
    if (!this.traitDraft) {
      this.startNewTrait();
    }
    if (!this.traitDraft) {
      return;
    }
    this.traitDraft = {
      ...this.traitDraft,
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
    if (!this.traitDraft) {
      return;
    }
    const existing = this.traitDraft.attachments[category].find((item) => item.id === attachmentId);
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
    if (!this.traitDraft) {
      return;
    }
    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      return;
    }

    const attachment: TraitAttachment = {
      id: generateLocalId(category),
      category,
      label: trimmedLabel,
      detail: detail.trim(),
      ...(levelRequired !== undefined ? { levelRequired } : {}),
      ...(actions && actions.length > 0 ? { actions: actions.map(cloneOptionAction) } : {}),
      ...(modifierConfig ? { modifierConfig: { ...modifierConfig } } : {}),
      ...(spellConfig ? { spellConfig: { ...spellConfig, spells: [...spellConfig.spells] } } : {}),
      ...(creatureConfig ? { creatureConfig: { ...creatureConfig } } : {}),
    };

    this.traitDraft = {
      ...this.traitDraft,
      attachments: {
        ...this.traitDraft.attachments,
        [category]: [...this.traitDraft.attachments[category], attachment],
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
    if (!this.traitDraft) {
      return;
    }
    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      return;
    }

    this.traitDraft = {
      ...this.traitDraft,
      attachments: {
        ...this.traitDraft.attachments,
        [category]: this.traitDraft.attachments[category].map((item) =>
          item.id === attachmentId
            ? {
                id: item.id,
                category,
                label: trimmedLabel,
                detail: detail.trim(),
                ...(levelRequired !== undefined ? { levelRequired } : {}),
                ...(actions && actions.length > 0
                  ? { actions: actions.map(cloneOptionAction) }
                  : {}),
                ...(modifierConfig ? { modifierConfig: { ...modifierConfig } } : {}),
                ...(spellConfig
                  ? { spellConfig: { ...spellConfig, spells: [...spellConfig.spells] } }
                  : {}),
                ...(creatureConfig ? { creatureConfig: { ...creatureConfig } } : {}),
              }
            : item,
        ),
      },
    };
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.notify();
  }

  public removeAttachmentFromDraft(category: TraitAttachmentCategory, attachmentId: string): void {
    if (!this.traitDraft) {
      return;
    }
    this.traitDraft = {
      ...this.traitDraft,
      attachments: {
        ...this.traitDraft.attachments,
        [category]: this.traitDraft.attachments[category].filter(
          (item) => item.id !== attachmentId,
        ),
      },
    };
    this.notify();
  }

  public saveTraitDraft(): boolean {
    if (!this.traitDraft || this.traitDraft.name.trim().length === 0) {
      return false;
    }

    const normalized: SpeciesTraitDraft = {
      ...cloneTrait(this.traitDraft),
      name: this.traitDraft.name.trim(),
      description: this.traitDraft.description.trim(),
    };

    const existingIndex = this.draft.traits.findIndex((trait) => trait.id === normalized.id);
    if (existingIndex >= 0) {
      const updatedTraits = [...this.draft.traits];
      updatedTraits[existingIndex] = normalized;
      this.draft = { ...this.draft, traits: updatedTraits };
    } else {
      this.draft = { ...this.draft, traits: [...this.draft.traits, normalized] };
    }

    this.traitDraft = null;
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.notify();
    return true;
  }

  public removeTrait(traitId: string): void {
    this.draft = {
      ...this.draft,
      traits: this.draft.traits.filter((trait) => trait.id !== traitId),
    };
    this.notify();
  }

  public buildCreateRequest(): CreateHomebrewRequest {
    const trimmedName = this.draft.name.trim();
    const trimmedShort = this.draft.shortDescription.trim();
    const trimmedLore = this.draft.lore.trim();
    const description = trimmedLore || trimmedShort || trimmedName;

    return {
      type: 'species',
      name: trimmedName,
      shortDescription: trimmedShort,
      description,
      payload: {
        size: this.draft.size,
        speedFt: this.draft.speedFt,
        ...(this.draft.climbingSpeedFt != null
          ? { climbingSpeedFt: this.draft.climbingSpeedFt }
          : {}),
        ...(this.draft.swimmingSpeedFt != null
          ? { swimmingSpeedFt: this.draft.swimmingSpeedFt }
          : {}),
        creatureType: this.draft.creatureType,
        hasSubspecies: this.draft.hasSubspecies,
        traits: this.draft.traits.map(cloneTrait),
      },
    };
  }

  public async saveSpecies(): Promise<HomebrewEntryDto | null> {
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
      this.error = err instanceof Error ? err.message : 'Failed to save homebrew species';
      return null;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public reset(): void {
    this.draft = createDefaultDraft();
    this.traitDraft = null;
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

const sharedSpeciesCreatorViewModel = new SpeciesCreatorViewModel(
  new HomebrewModel(new ApiClient(undefined, sharedCookieConsentViewModel)),
  'mh_hb_draft_species',
);

export function useSpeciesCreatorViewModel(): {
  vm: SpeciesCreatorViewModel;
  state: SpeciesCreatorSnapshot;
} {
  const [state, setState] = useState<SpeciesCreatorSnapshot>(() =>
    sharedSpeciesCreatorViewModel.getSnapshot(),
  );

  useEffect(() => {
    const unsubscribe = sharedSpeciesCreatorViewModel.subscribe(() => {
      setState(sharedSpeciesCreatorViewModel.getSnapshot());
    });
    return unsubscribe;
  }, []);

  return { vm: sharedSpeciesCreatorViewModel, state };
}
