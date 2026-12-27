import type {
  AttendanceSessionDto,
  CampaignDetailDto,
  CampaignInvitePreviewDto,
  CampaignSummaryDto,
  CharacterSummaryDto,
  CreateAttendanceSessionRequest,
  CreateCampaignNoteRequest,
  CreateCampaignRequest,
  UpdateCampaignNoteRequest,
  UpdateCampaignRequest,
} from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { ApiClient } from '../models/apiClient.js';
import { CampaignModel, type ICampaignModel } from '../models/campaignModel.js';
import { CharacterModel, type ICharacterModel } from '../models/characterModel.js';
import { sharedCookieConsentViewModel } from './cookieConsentViewModel.js';

type Listener = () => void;

export interface CampaignSnapshot {
  campaigns: CampaignSummaryDto[];
  activeCampaign: CampaignDetailDto | null;
  invitePreview: CampaignInvitePreviewDto | null;
  attendanceSessions: AttendanceSessionDto[];
  unassignedCharacters: CharacterSummaryDto[];
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
}

export class CampaignViewModel {
  private readonly campaignModel: ICampaignModel;
  private readonly characterModel: ICharacterModel;
  private readonly listeners = new Set<Listener>();

  public campaigns: CampaignSummaryDto[] = [];
  public activeCampaign: CampaignDetailDto | null = null;
  public invitePreview: CampaignInvitePreviewDto | null = null;
  public attendanceSessions: AttendanceSessionDto[] = [];
  public unassignedCharacters: CharacterSummaryDto[] = [];
  public isLoading = false;
  public isSaving = false;
  public error: string | null = null;

  public constructor(campaignModel: ICampaignModel, characterModel: ICharacterModel) {
    this.campaignModel = campaignModel;
    this.characterModel = characterModel;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): CampaignSnapshot {
    return {
      campaigns: [...this.campaigns],
      activeCampaign: this.activeCampaign,
      invitePreview: this.invitePreview,
      attendanceSessions: [...this.attendanceSessions],
      unassignedCharacters: [...this.unassignedCharacters],
      isLoading: this.isLoading,
      isSaving: this.isSaving,
      error: this.error,
    };
  }

  public clearError(): void {
    this.error = null;
    this.notify();
  }

  public async loadCampaigns(): Promise<void> {
    this.isLoading = true;
    this.error = null;
    this.notify();
    try {
      this.campaigns = await this.campaignModel.list();
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to load campaigns';
    } finally {
      this.isLoading = false;
      this.notify();
    }
  }

  public async loadCampaignDetail(id: string): Promise<CampaignDetailDto | null> {
    this.isLoading = true;
    this.error = null;
    this.notify();
    try {
      const detail = await this.campaignModel.getById(id);
      this.activeCampaign = detail;
      return detail;
    } catch (err) {
      this.activeCampaign = null;
      this.error = err instanceof Error ? err.message : 'Failed to load campaign';
      return null;
    } finally {
      this.isLoading = false;
      this.notify();
    }
  }

  public async createCampaign(input: CreateCampaignRequest): Promise<CampaignDetailDto | null> {
    this.isSaving = true;
    this.error = null;
    this.notify();
    try {
      const created = await this.campaignModel.create(input);
      this.activeCampaign = created;
      await this.loadCampaignsSilently();
      return created;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to create campaign';
      return null;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public async updateCampaign(
    id: string,
    input: UpdateCampaignRequest,
  ): Promise<CampaignDetailDto | null> {
    this.isSaving = true;
    this.error = null;
    this.notify();
    try {
      const updated = await this.campaignModel.update(id, input);
      this.activeCampaign = updated;
      await this.loadCampaignsSilently();
      return updated;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to update campaign';
      return null;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public async deleteCampaign(id: string): Promise<boolean> {
    this.isSaving = true;
    this.error = null;
    this.notify();
    try {
      await this.campaignModel.delete(id);
      this.campaigns = this.campaigns.filter((c) => c.id !== id);
      if (this.activeCampaign?.id === id) {
        this.activeCampaign = null;
      }
      return true;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to delete campaign';
      return false;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public async leaveCampaign(id: string): Promise<boolean> {
    this.isSaving = true;
    this.error = null;
    this.notify();
    try {
      await this.campaignModel.leave(id);
      this.campaigns = this.campaigns.filter((c) => c.id !== id);
      if (this.activeCampaign?.id === id) {
        this.activeCampaign = null;
      }
      return true;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to leave campaign';
      return false;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public async regenerateInvite(id: string): Promise<string | null> {
    this.isSaving = true;
    this.error = null;
    this.notify();
    try {
      const { inviteCode } = await this.campaignModel.regenerateInvite(id);
      if (this.activeCampaign?.id === id) {
        this.activeCampaign = { ...this.activeCampaign, inviteCode };
      }
      return inviteCode;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to regenerate invite link';
      return null;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public async loadInvitePreview(code: string): Promise<CampaignInvitePreviewDto | null> {
    this.isLoading = true;
    this.error = null;
    this.invitePreview = null;
    this.notify();
    try {
      const preview = await this.campaignModel.previewInvite(code);
      this.invitePreview = preview;
      return preview;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Invite link not found or expired';
      return null;
    } finally {
      this.isLoading = false;
      this.notify();
    }
  }

  public async joinByInvite(code: string): Promise<CampaignDetailDto | null> {
    this.isSaving = true;
    this.error = null;
    this.notify();
    try {
      const detail = await this.campaignModel.joinByInvite(code);
      this.activeCampaign = detail;
      await this.loadCampaignsSilently();
      return detail;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to join campaign';
      return null;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public async loadUnassignedCharacters(): Promise<void> {
    try {
      const all = await this.characterModel.list();
      this.unassignedCharacters = all.filter((c) => !c.campaignId);
      this.notify();
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to load your characters';
      this.notify();
    }
  }

  public async assignCharacter(campaignId: string, characterId: string): Promise<boolean> {
    this.isSaving = true;
    this.error = null;
    this.notify();
    try {
      this.activeCampaign = await this.campaignModel.assignCharacter(campaignId, characterId);
      this.unassignedCharacters = this.unassignedCharacters.filter((c) => c.id !== characterId);
      return true;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to add character to campaign';
      return false;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public async removeCharacter(campaignId: string, characterId: string): Promise<boolean> {
    this.isSaving = true;
    this.error = null;
    this.notify();
    try {
      this.activeCampaign = await this.campaignModel.removeCharacter(campaignId, characterId);
      return true;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to remove character';
      return false;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public async createNote(campaignId: string, input: CreateCampaignNoteRequest): Promise<boolean> {
    this.isSaving = true;
    this.error = null;
    this.notify();
    try {
      const created = await this.campaignModel.createNote(campaignId, input);
      if (this.activeCampaign?.id === campaignId) {
        this.activeCampaign = {
          ...this.activeCampaign,
          notes: [created, ...this.activeCampaign.notes],
        };
      }
      return true;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to create note';
      return false;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public async updateNote(
    campaignId: string,
    noteId: string,
    input: UpdateCampaignNoteRequest,
  ): Promise<boolean> {
    this.isSaving = true;
    this.error = null;
    this.notify();
    try {
      const updated = await this.campaignModel.updateNote(campaignId, noteId, input);
      if (this.activeCampaign?.id === campaignId) {
        this.activeCampaign = {
          ...this.activeCampaign,
          notes: this.activeCampaign.notes.map((n) => (n.id === noteId ? updated : n)),
        };
      }
      return true;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to update note';
      return false;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public async deleteNote(campaignId: string, noteId: string): Promise<boolean> {
    this.isSaving = true;
    this.error = null;
    this.notify();
    try {
      await this.campaignModel.deleteNote(campaignId, noteId);
      if (this.activeCampaign?.id === campaignId) {
        this.activeCampaign = {
          ...this.activeCampaign,
          notes: this.activeCampaign.notes.filter((n) => n.id !== noteId),
        };
      }
      return true;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to delete note';
      return false;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  public async loadAttendance(campaignId: string): Promise<void> {
    this.isLoading = true;
    this.error = null;
    this.notify();
    try {
      const [detail, sessions] = await Promise.all([
        this.campaignModel.getById(campaignId),
        this.campaignModel.listAttendance(campaignId),
      ]);
      this.activeCampaign = detail;
      this.attendanceSessions = sessions;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to load attendance';
    } finally {
      this.isLoading = false;
      this.notify();
    }
  }

  public async createAttendance(
    campaignId: string,
    input: CreateAttendanceSessionRequest,
  ): Promise<boolean> {
    this.isSaving = true;
    this.error = null;
    this.notify();
    try {
      const created = await this.campaignModel.createAttendance(campaignId, input);
      this.attendanceSessions = [created, ...this.attendanceSessions];
      return true;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to save attendance';
      return false;
    } finally {
      this.isSaving = false;
      this.notify();
    }
  }

  private async loadCampaignsSilently(): Promise<void> {
    try {
      this.campaigns = await this.campaignModel.list();
    } catch {
      // Ignore silent refresh error
    }
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

const apiClient = new ApiClient(undefined, sharedCookieConsentViewModel);
export const sharedCampaignViewModel = new CampaignViewModel(
  new CampaignModel(apiClient),
  new CharacterModel(apiClient),
);

export function useCampaignViewModel(vm: CampaignViewModel = sharedCampaignViewModel): {
  vm: CampaignViewModel;
  state: CampaignSnapshot;
} {
  const [state, setState] = useState<CampaignSnapshot>(() => vm.getSnapshot());
  useEffect(() => vm.subscribe(() => setState(vm.getSnapshot())), [vm]);
  return { vm, state };
}
