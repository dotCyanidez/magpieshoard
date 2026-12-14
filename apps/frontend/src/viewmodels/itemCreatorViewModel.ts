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

export type ItemAttachmentCategory = 'modifiers' | 'spells' | 'actions';

export type ItemAttachmentsMap = Record<ItemAttachmentCategory, TraitAttachment[]>;

export type DamageDiceSource = 'base' | 'custom' | 'override';

export interface ItemCreatorDraft {
  name: string;
  itemCategory: string;
  baseItem: string;
  damageDiceSource: DamageDiceSource;
  damageDiceOverride: string;
  rarity: string;
  costGp: string;
  weightLb: string;
  requiresAttunement: boolean;
  isCursed: boolean;
  attunementPrerequisite: string;
  description: string;
  maxCharges: string;
  resetType: string;
  recoveryFormula: string;
  attachments: ItemAttachmentsMap;
}

export type ItemIdentityUpdate = Partial<Omit<ItemCreatorDraft, 'attachments'>>;

export interface ItemCreatorSnapshot {
  draft: ItemCreatorDraft;
  activeAttachmentModal: ItemAttachmentCategory | null;
  editingAttachment: TraitAttachment | null;
  isSaving: boolean;
  error: string | null;
  savedEntry: HomebrewEntryDto | null;
  canContinueToOverview: boolean;
}

export const ITEM_CATEGORY_OPTIONS = [
  'Weapon',
  'Armor',
  'Wondrous Item',
  'Potion',
  'Ring',
  'Rod',
  'Scroll',
  'Staff',
  'Wand',
] as const;

export const BASE_ITEM_BY_CATEGORY: Record<string, readonly string[]> = {
  Weapon: [
    'Longsword (1d8 · Sap)',
    'Greatsword (2d6 · Graze)',
    'Shortsword (1d6 · Vex)',
    'Rapier (1d8 · Vex)',
    'Dagger (1d4 · Nick)',
    'Battleaxe (1d8 · Topple)',
    'Warhammer (1d8 · Push)',
    'Quarterstaff (1d6 · Topple)',
    'Longbow (1d8 · Slow)',
    'Shortbow (1d6 · Vex)',
  ],
  Armor: [
    'Leather Armor (AC 11 + DEX)',
    'Studded Leather (AC 12 + DEX)',
    'Chain Shirt (AC 13 + DEX max 2)',
    'Half Plate (AC 15 + DEX max 2)',
    'Plate Armor (AC 18)',
    'Shield (+2 AC)',
  ],
  'Wondrous Item': ['Amulet', 'Boots', 'Cloak', 'Gloves', 'Helm', 'Lantern', 'Custom Relic'],
  Potion: ['Potion Vial', 'Elixir Flask'],
  Ring: ['Gold Band', 'Signet Ring'],
  Rod: ['Arcane Rod', 'Iron Rod'],
  Scroll: ['Spell Scroll'],
  Staff: ['Quarterstaff Focus', 'Arcane Staff'],
  Wand: ['Arcane Wand'],
};

export const DAMAGE_DICE_OPTIONS = [
  '1d4 · Piercing',
  '1d6 · Piercing',
  '1d6 · Slashing',
  '1d8 · Bludgeoning',
  '1d8 · Slashing',
  '1d8 · Radiant',
  '1d10 · Force',
  '1d12 · Necrotic',
  '2d6 · Fire',
  '2d6 · Slashing',
] as const;

export const ITEM_RARITY_OPTIONS = [
  'Common',
  'Uncommon',
  'Rare',
  'Very Rare',
  'Legendary',
  'Artifact',
] as const;

export const CHARGE_RESET_OPTIONS = ['Dawn', 'Dusk', 'Short Rest', 'Long Rest', 'Never'] as const;

type Listener = () => void;

let itemIdCounter = 1;
function generateItemLocalId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : String(itemIdCounter++);
  return `${prefix}-${randomPart}`;
}

function createEmptyItemAttachments(): ItemAttachmentsMap {
  return {
    modifiers: [],
    spells: [],
    actions: [],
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

function cloneItemAttachments(source: ItemAttachmentsMap): ItemAttachmentsMap {
  return {
    modifiers: source.modifiers.map(cloneAttachment),
    spells: source.spells.map(cloneAttachment),
    actions: source.actions.map(cloneAttachment),
  };
}

function createDefaultItemDraft(): ItemCreatorDraft {
  return {
    name: '',
    itemCategory: '',
    baseItem: '',
    damageDiceSource: 'base',
    damageDiceOverride: '',
    rarity: '',
    costGp: '',
    weightLb: '',
    requiresAttunement: false,
    isCursed: false,
    attunementPrerequisite: '',
    description: '',
    maxCharges: '',
    resetType: '',
    recoveryFormula: '',
    attachments: createEmptyItemAttachments(),
  };
}

export class ItemCreatorViewModel {
  private readonly writeModel: IWriteHomebrewModel;
  private readonly storageKey?: string;
  private readonly listeners = new Set<Listener>();

  public draft: ItemCreatorDraft = createDefaultItemDraft();
  public activeAttachmentModal: ItemAttachmentCategory | null = null;
  public editingAttachment: TraitAttachment | null = null;
  public editingId: string | null = null;
  public isSaving = false;
  public error: string | null = null;
  public savedEntry: HomebrewEntryDto | null = null;

  public constructor(writeModel: IWriteHomebrewModel, storageKey?: string) {
    this.writeModel = writeModel;
    this.storageKey = storageKey;
    const saved = loadHomebrewDraft<ItemCreatorDraft>(storageKey);
    if (saved) {
      this.draft = {
        ...createDefaultItemDraft(),
        ...saved,
        attachments: {
          ...createEmptyItemAttachments(),
          ...(saved.attachments ?? {}),
        },
      };
    }
  }

  public loadForEdit(entry: HomebrewEntryDto): void {
    const payload = (entry.payload ?? {}) as Record<string, unknown>;
    const asAttachments = (val: unknown): TraitAttachment[] =>
      Array.isArray(val) ? (val as TraitAttachment[]).map(cloneAttachment) : [];
    this.editingId = entry.id;
    this.draft = {
      name: entry.name ?? '',
      itemCategory: typeof payload.itemType === 'string' ? payload.itemType : '',
      baseItem: typeof payload.baseItem === 'string' ? payload.baseItem : '',
      damageDiceSource: payload.damageDiceSource === 'override' ? 'override' : 'base',
      damageDiceOverride:
        typeof payload.damageDiceOverride === 'string' ? payload.damageDiceOverride : '',
      rarity: typeof payload.rarity === 'string' ? payload.rarity : '',
      costGp: typeof payload.costGp === 'string' ? payload.costGp : '',
      weightLb: typeof payload.weightLb === 'string' ? payload.weightLb : '',
      requiresAttunement: Boolean(payload.requiresAttunement),
      isCursed: Boolean(payload.isCursed),
      attunementPrerequisite:
        typeof payload.attunementPrerequisite === 'string' ? payload.attunementPrerequisite : '',
      description: entry.description ?? '',
      maxCharges:
        typeof payload.charges === 'number' && !Number.isNaN(payload.charges)
          ? String(payload.charges)
          : '',
      resetType: typeof payload.resetType === 'string' ? payload.resetType : '',
      recoveryFormula: typeof payload.recoveryFormula === 'string' ? payload.recoveryFormula : '',
      attachments: {
        modifiers: asAttachments(payload.modifiers),
        spells: asAttachments(payload.spells),
        actions: asAttachments(payload.actions),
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
    const saved = loadHomebrewDraft<ItemCreatorDraft>(this.storageKey);
    this.draft = saved
      ? {
          ...createDefaultItemDraft(),
          ...saved,
          attachments: {
            ...createEmptyItemAttachments(),
            ...(saved.attachments ?? {}),
          },
        }
      : createDefaultItemDraft();
    this.activeAttachmentModal = null;
    this.editingAttachment = null;
    this.error = null;
    this.notify();
  }

  public get canContinueToOverview(): boolean {
    return (
      this.draft.name.trim().length > 0 &&
      this.draft.itemCategory.trim().length > 0 &&
      this.draft.rarity.trim().length > 0 &&
      this.draft.description.trim().length > 0
    );
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): ItemCreatorSnapshot {
    return {
      draft: {
        ...this.draft,
        attachments: cloneItemAttachments(this.draft.attachments),
      },
      activeAttachmentModal: this.activeAttachmentModal,
      editingAttachment: this.editingAttachment ? cloneAttachment(this.editingAttachment) : null,
      isSaving: this.isSaving,
      error: this.error,
      savedEntry: this.savedEntry,
      canContinueToOverview: this.canContinueToOverview,
    };
  }

  public updateIdentity(partial: ItemIdentityUpdate): void {
    const categoryChanged =
      partial.itemCategory !== undefined && partial.itemCategory !== this.draft.itemCategory;

    this.draft = {
      ...this.draft,
      ...partial,
      ...(categoryChanged && partial.baseItem === undefined ? { baseItem: '' } : {}),
    };
    this.error = null;
    this.notify();
  }

  public openAttachmentModal(category: ItemAttachmentCategory): void {
    this.activeAttachmentModal = category;
    this.editingAttachment = null;
    this.notify();
  }

  public openEditAttachmentModal(category: ItemAttachmentCategory, attachmentId: string): void {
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
    category: ItemAttachmentCategory,
    label: string,
    detail: string,
    levelRequired?: number,
    actions?: OptionActionDraft[],
    modifierConfig?: ModifierConfigDraft,
    spellConfig?: SpellConfigDraft,
  ): void {
    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      return;
    }

    const attachment: TraitAttachment = {
      id: generateItemLocalId(category),
      category,
      label: trimmedLabel,
      detail: detail.trim(),
      ...(typeof levelRequired === 'number' && !Number.isNaN(levelRequired)
        ? { levelRequired }
        : {}),
      ...(actions && actions.length > 0 ? { actions: actions.map(cloneOptionAction) } : {}),
      ...(modifierConfig ? { modifierConfig: { ...modifierConfig } } : {}),
      ...(spellConfig ? { spellConfig: { ...spellConfig, spells: [...spellConfig.spells] } } : {}),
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
    category: ItemAttachmentCategory,
    attachmentId: string,
    label: string,
    detail: string,
    levelRequired?: number,
    actions?: OptionActionDraft[],
    modifierConfig?: ModifierConfigDraft,
    spellConfig?: SpellConfigDraft,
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

  public removeAttachment(category: ItemAttachmentCategory, attachmentId: string): void {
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
    const parsedCharges =
      this.draft.maxCharges.trim() !== '' && !Number.isNaN(Number(this.draft.maxCharges))
        ? Number(this.draft.maxCharges)
        : null;

    return {
      type: 'item',
      name: trimmedName,
      shortDescription,
      description: trimmedDesc || trimmedName,
      payload: {
        itemType: this.draft.itemCategory.trim(),
        baseItem: this.draft.baseItem.trim() || null,
        damageDiceSource: this.draft.damageDiceSource,
        damageDiceOverride: this.draft.damageDiceOverride.trim() || null,
        rarity: this.draft.rarity.trim(),
        costGp: this.draft.costGp.trim() || null,
        weightLb: this.draft.weightLb.trim() || null,
        requiresAttunement: this.draft.requiresAttunement,
        isCursed: this.draft.isCursed,
        attunementPrerequisite: this.draft.attunementPrerequisite.trim() || null,
        charges: parsedCharges,
        resetType: this.draft.resetType.trim() || null,
        recoveryFormula: this.draft.recoveryFormula.trim() || null,
        modifiers: this.draft.attachments.modifiers.map(cloneAttachment),
        spells: this.draft.attachments.spells.map(cloneAttachment),
        actions: this.draft.attachments.actions.map(cloneAttachment),
      },
    };
  }

  public async saveItem(): Promise<HomebrewEntryDto | null> {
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
      this.error = err instanceof Error ? err.message : 'Failed to save homebrew item';
      this.savedEntry = null;
      return null;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public reset(): void {
    this.draft = createDefaultItemDraft();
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

const sharedItemCreatorViewModel = new ItemCreatorViewModel(
  new HomebrewModel(new ApiClient(undefined, sharedCookieConsentViewModel)),
  'mh_hb_draft_item',
);

export function useItemCreatorViewModel(): {
  vm: ItemCreatorViewModel;
  state: ItemCreatorSnapshot;
} {
  const [state, setState] = useState<ItemCreatorSnapshot>(() =>
    sharedItemCreatorViewModel.getSnapshot(),
  );

  useEffect(() => {
    const unsubscribe = sharedItemCreatorViewModel.subscribe(() => {
      setState(sharedItemCreatorViewModel.getSnapshot());
    });
    return unsubscribe;
  }, []);

  return { vm: sharedItemCreatorViewModel, state };
}
