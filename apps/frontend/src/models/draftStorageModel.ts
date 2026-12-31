import type {
  AbilityGenerationMode,
  AbilityKey,
  AbilityScoreInput,
  CreateCharacterDto,
  HpCalculationMode,
  HpRollsMap,
  StoryDto,
} from '@magpies-hoard/domain';

export const BUILDER_DRAFT_STORAGE_KEY = 'magpies_hoard_builder_draft_v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface BuilderPartialState {
  selectedSpeciesId: string | null;
  speciesChoices: Record<string, string>;
  selectedClassId: string | null;
  previewLevel: number;
  hpMode?: HpCalculationMode;
  hpRolls?: HpRollsMap;
  classChoices: Record<string, string>;
  selectedSubclassId?: string | null;
  selectedSpellIds: string[];
  selectedBackgroundId: string | null;
  backgroundChoices: Record<string, string>;
  characterName: string;
  story: StoryDto;
  abilityMode: AbilityGenerationMode;
  abilityScores: Record<AbilityKey, AbilityScoreInput>;
  classEquipmentOption: 'A' | 'B';
  backgroundEquipmentOption: 'A' | 'B';
  customInventoryItemIds: string[];
}

export interface BuilderDraftRecord {
  payload: CreateCharacterDto;
  pendingAutoSave: boolean;
  savedAt: string;
  builderState?: BuilderPartialState;
}

export interface IDraftStorageModel {
  save(record: BuilderDraftRecord): void;
  load(): BuilderDraftRecord | null;
  clear(): void;
}

function getDefaultStorage(): StorageLike | null {
  try {
    return typeof globalThis !== 'undefined' && 'localStorage' in globalThis
      ? globalThis.localStorage
      : null;
  } catch {
    return null;
  }
}

export class DraftStorageModel implements IDraftStorageModel {
  private readonly storage: StorageLike | null;

  public constructor(storage: StorageLike | null = getDefaultStorage()) {
    this.storage = storage;
  }

  public save(record: BuilderDraftRecord): void {
    if (!this.storage) return;
    this.storage.setItem(BUILDER_DRAFT_STORAGE_KEY, JSON.stringify(record));
  }

  public load(): BuilderDraftRecord | null {
    if (!this.storage) return null;
    const raw = this.storage.getItem(BUILDER_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<BuilderDraftRecord>;
      if (!parsed || typeof parsed !== 'object' || !parsed.payload) {
        return null;
      }
      const rawCurrency = parsed.payload.currency as
        Partial<Record<'pp' | 'gp' | 'sp' | 'cp', unknown>> | undefined;
      const normalizedPayload: CreateCharacterDto =
        rawCurrency && typeof rawCurrency === 'object'
          ? {
              ...parsed.payload,
              currency: {
                pp:
                  typeof rawCurrency.pp === 'number' && Number.isFinite(rawCurrency.pp)
                    ? rawCurrency.pp
                    : 0,
                gp:
                  typeof rawCurrency.gp === 'number' && Number.isFinite(rawCurrency.gp)
                    ? rawCurrency.gp
                    : 0,
                sp:
                  typeof rawCurrency.sp === 'number' && Number.isFinite(rawCurrency.sp)
                    ? rawCurrency.sp
                    : 0,
                cp:
                  typeof rawCurrency.cp === 'number' && Number.isFinite(rawCurrency.cp)
                    ? rawCurrency.cp
                    : 0,
              },
            }
          : parsed.payload;
      return {
        payload: normalizedPayload,
        pendingAutoSave: Boolean(parsed.pendingAutoSave),
        savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
        ...(parsed.builderState ? { builderState: parsed.builderState } : {}),
      };
    } catch {
      return null;
    }
  }

  public clear(): void {
    this.storage?.removeItem(BUILDER_DRAFT_STORAGE_KEY);
  }
}
