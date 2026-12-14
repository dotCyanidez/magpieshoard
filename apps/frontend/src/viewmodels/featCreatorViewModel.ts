import { useSyncExternalStore } from 'react';
import type { CreateHomebrewRequest, HomebrewEntryDto } from '@magpies-hoard/domain';
import { ApiClient } from '../models/apiClient';
import {
  clearHomebrewDraft,
  loadHomebrewDraft,
  saveHomebrewDraft,
} from '../models/homebrewDraftStorage';
import { HomebrewModel, type IWriteHomebrewModel } from '../models/homebrewModel';
import { sharedCookieConsentViewModel } from './cookieConsentViewModel';
import type {
  CreatureConfigDraft,
  ModifierConfigDraft,
  OptionActionDraft,
  SpellConfigDraft,
  TraitAttachment,
  TraitAttachmentCategory,
} from './speciesCreatorViewModel';

export type FeatAttachmentCategory = TraitAttachmentCategory;

export interface FeatDraft {
  name: string;
  description: string;
  attachments: Record<TraitAttachmentCategory, TraitAttachment[]>;
}

export interface FeatCreatorSnapshot {
  draft: FeatDraft;
  activeAttachmentModal: TraitAttachmentCategory | null;
  editingAttachment: TraitAttachment | null;
  isSaving: boolean;
  error: string | null;
  savedEntry: HomebrewEntryDto | null;
  canContinueToOverview: boolean;
}

function createEmptyAttachments(): Record<TraitAttachmentCategory, TraitAttachment[]> {
  return {
    prerequisites: [],
    options: [],
    modifiers: [],
    spells: [],
    actions: [],
    creatures: [],
  };
}

function createEmptyFeatDraft(): FeatDraft {
  return {
    name: '',
    description: '',
    attachments: createEmptyAttachments(),
  };
}

function cloneOptionAction(action: OptionActionDraft): OptionActionDraft {
  return {
    ...action,
    ...(action.levelOverride ? { levelOverride: { ...action.levelOverride } } : {}),
  };
}

function cloneAttachment(attachment: TraitAttachment): TraitAttachment {
  return {
    ...attachment,
    ...(attachment.actions ? { actions: attachment.actions.map(cloneOptionAction) } : {}),
    ...(attachment.modifierConfig ? { modifierConfig: { ...attachment.modifierConfig } } : {}),
    ...(attachment.spellConfig
      ? {
          spellConfig: {
            ...attachment.spellConfig,
            spells: [...attachment.spellConfig.spells],
          },
        }
      : {}),
    ...(attachment.creatureConfig ? { creatureConfig: { ...attachment.creatureConfig } } : {}),
  };
}

function cloneDraft(draft: FeatDraft): FeatDraft {
  return {
    name: draft.name,
    description: draft.description,
    attachments: {
      prerequisites: draft.attachments.prerequisites.map(cloneAttachment),
      options: draft.attachments.options.map(cloneAttachment),
      modifiers: draft.attachments.modifiers.map(cloneAttachment),
      spells: draft.attachments.spells.map(cloneAttachment),
      actions: draft.attachments.actions.map(cloneAttachment),
      creatures: draft.attachments.creatures.map(cloneAttachment),
    },
  };
}

let featLocalIdCounter = 0;

function generateFeatLocalId(prefix: string): string {
  featLocalIdCounter += 1;
  return `${prefix}-${Date.now()}-${featLocalIdCounter}`;
}

export class FeatCreatorViewModel {
  private draft: FeatDraft = createEmptyFeatDraft();
  private activeAttachmentModal: TraitAttachmentCategory | null = null;
  private editingAttachment: TraitAttachment | null = null;
  public editingId: string | null = null;
  private isSaving = false;
  private error: string | null = null;
  private savedEntry: HomebrewEntryDto | null = null;
  private readonly listeners = new Set<() => void>();
  private snapshot: FeatCreatorSnapshot;

  public constructor(
    private readonly writeModel: IWriteHomebrewModel,
    private readonly storageKey?: string,
  ) {
    const saved = loadHomebrewDraft<FeatDraft>(storageKey);
    if (saved) {
      this.draft = {
        ...createEmptyFeatDraft(),
        ...saved,
        attachments: {
          ...createEmptyAttachments(),
          ...(saved.attachments ?? {}),
        },
      };
    }
    this.snapshot = this.buildSnapshot();
  }

  public loadForEdit(entry: HomebrewEntryDto): void {
    const payload = (entry.payload ?? {}) as Record<string, unknown>;
    const asAttachments = (val: unknown): TraitAttachment[] =>
      Array.isArray(val) ? (val as TraitAttachment[]).map(cloneAttachment) : [];
    this.editingId = entry.id;
    this.draft = {
      name: entry.name ?? '',
      description: entry.description ?? '',
      attachments: {
        prerequisites: asAttachments(payload.prerequisites),
        options: asAttachments(payload.options),
        modifiers: asAttachments(payload.modifiers),
        spells: asAttachments(payload.spells),
        actions: asAttachments(payload.actions),
        creatures: asAttachments(payload.creatures),
      },
    };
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
    const saved = loadHomebrewDraft<FeatDraft>(this.storageKey);
    this.draft = saved
      ? {
          ...createEmptyFeatDraft(),
          ...saved,
          attachments: {
            ...createEmptyAttachments(),
            ...(saved.attachments ?? {}),
          },
        }
      : createEmptyFeatDraft();
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.error = null;
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): FeatCreatorSnapshot {
    return this.snapshot;
  }

  private buildSnapshot(): FeatCreatorSnapshot {
    const canContinueToOverview =
      this.draft.name.trim().length > 0 && this.draft.description.trim().length > 0;

    return {
      draft: cloneDraft(this.draft),
      activeAttachmentModal: this.activeAttachmentModal,
      editingAttachment: this.editingAttachment ? cloneAttachment(this.editingAttachment) : null,
      isSaving: this.isSaving,
      error: this.error,
      savedEntry: this.savedEntry,
      canContinueToOverview,
    };
  }

  private notify(): void {
    if (this.storageKey && !this.editingId) {
      saveHomebrewDraft(this.storageKey, this.draft);
    }
    this.snapshot = this.buildSnapshot();
    for (const listener of this.listeners) {
      listener();
    }
  }

  public updateIdentity(patch: Partial<Pick<FeatDraft, 'name' | 'description'>>): void {
    this.draft = {
      ...this.draft,
      ...patch,
    };
    this.notify();
  }

  public openAttachmentModal(category: TraitAttachmentCategory): void {
    this.activeAttachmentModal = category;
    this.editingAttachment = null;
    this.notify();
  }

  public openEditAttachmentModal(category: TraitAttachmentCategory, attachmentId: string): void {
    const existing = this.draft.attachments[category].find((item) => item.id === attachmentId);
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

  public addAttachment(
    category: TraitAttachmentCategory,
    label: string,
    detail: string,
    levelRequired?: number,
    actions?: OptionActionDraft[],
    modifierConfig?: ModifierConfigDraft,
    spellConfig?: SpellConfigDraft,
    creatureConfig?: CreatureConfigDraft,
  ): void {
    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      return;
    }

    const attachment: TraitAttachment = {
      id: generateFeatLocalId(category),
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

    this.draft = {
      ...this.draft,
      attachments: {
        ...this.draft.attachments,
        [category]: [...this.draft.attachments[category], attachment],
      },
    };
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.notify();
  }

  public updateAttachment(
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

    this.draft = {
      ...this.draft,
      attachments: {
        ...this.draft.attachments,
        [category]: this.draft.attachments[category].map((item) =>
          item.id === attachmentId ? updated : item,
        ),
      },
    };
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.notify();
  }

  public removeAttachment(category: TraitAttachmentCategory, attachmentId: string): void {
    this.draft = {
      ...this.draft,
      attachments: {
        ...this.draft.attachments,
        [category]: this.draft.attachments[category].filter((item) => item.id !== attachmentId),
      },
    };
    this.notify();
  }

  public buildCreateRequest(): CreateHomebrewRequest {
    const trimmedName = this.draft.name.trim();
    const trimmedDesc = this.draft.description.trim();
    const shortDescription =
      trimmedDesc.length > 160 ? `${trimmedDesc.slice(0, 157)}...` : trimmedDesc;

    return {
      type: 'feat',
      name: trimmedName,
      shortDescription,
      description: trimmedDesc || trimmedName,
      payload: {
        prerequisites: this.draft.attachments.prerequisites.map(cloneAttachment),
        options: this.draft.attachments.options.map(cloneAttachment),
        modifiers: this.draft.attachments.modifiers.map(cloneAttachment),
        spells: this.draft.attachments.spells.map(cloneAttachment),
        actions: this.draft.attachments.actions.map(cloneAttachment),
        creatures: this.draft.attachments.creatures.map(cloneAttachment),
      },
    };
  }

  public async saveFeat(): Promise<HomebrewEntryDto | null> {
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
      this.error = err instanceof Error ? err.message : 'Failed to save homebrew feat';
      this.savedEntry = null;
      return null;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public reset(): void {
    this.draft = createEmptyFeatDraft();
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.editingId = null;
    this.isSaving = false;
    this.error = null;
    this.savedEntry = null;
    clearHomebrewDraft(this.storageKey);
    this.notify();
  }
}

const featCreatorViewModel = new FeatCreatorViewModel(
  new HomebrewModel(new ApiClient(undefined, sharedCookieConsentViewModel)),
  'mh_hb_draft_feat',
);

export function useFeatCreatorViewModel(): {
  vm: FeatCreatorViewModel;
  state: FeatCreatorSnapshot;
} {
  const state = useSyncExternalStore(
    (listener) => featCreatorViewModel.subscribe(listener),
    () => featCreatorViewModel.getSnapshot(),
    () => featCreatorViewModel.getSnapshot(),
  );

  return { vm: featCreatorViewModel, state };
}
