import type {
  AttendanceSessionDto,
  CampaignDetailDto,
  CampaignInvitePreviewDto,
  CampaignNoteDto,
  CampaignSummaryDto,
  CreateAttendanceSessionRequest,
  CreateCampaignNoteRequest,
  CreateCampaignRequest,
  UpdateCampaignNoteRequest,
  UpdateCampaignRequest,
} from '@magpies-hoard/domain';
import { ApiClient, type IApiClient } from './apiClient.js';

export interface ICampaignModel {
  list(): Promise<CampaignSummaryDto[]>;
  getById(id: string): Promise<CampaignDetailDto>;
  create(input: CreateCampaignRequest): Promise<CampaignDetailDto>;
  update(id: string, input: UpdateCampaignRequest): Promise<CampaignDetailDto>;
  delete(id: string): Promise<void>;
  leave(id: string): Promise<void>;
  regenerateInvite(id: string): Promise<{ inviteCode: string }>;
  previewInvite(code: string): Promise<CampaignInvitePreviewDto>;
  joinByInvite(code: string): Promise<CampaignDetailDto>;
  assignCharacter(campaignId: string, characterId: string): Promise<CampaignDetailDto>;
  removeCharacter(campaignId: string, characterId: string): Promise<CampaignDetailDto>;
  createNote(campaignId: string, input: CreateCampaignNoteRequest): Promise<CampaignNoteDto>;
  updateNote(
    campaignId: string,
    noteId: string,
    input: UpdateCampaignNoteRequest,
  ): Promise<CampaignNoteDto>;
  deleteNote(campaignId: string, noteId: string): Promise<void>;
  listAttendance(campaignId: string): Promise<AttendanceSessionDto[]>;
  createAttendance(
    campaignId: string,
    input: CreateAttendanceSessionRequest,
  ): Promise<AttendanceSessionDto>;
}

export class CampaignModel implements ICampaignModel {
  private readonly apiClient: IApiClient;

  public constructor(apiClient: IApiClient = new ApiClient()) {
    this.apiClient = apiClient;
  }

  public async list(): Promise<CampaignSummaryDto[]> {
    return this.apiClient.get<CampaignSummaryDto[]>('/api/campaigns');
  }

  public async getById(id: string): Promise<CampaignDetailDto> {
    return this.apiClient.get<CampaignDetailDto>(`/api/campaigns/${encodeURIComponent(id)}`);
  }

  public async create(input: CreateCampaignRequest): Promise<CampaignDetailDto> {
    return this.apiClient.post<CampaignDetailDto>('/api/campaigns', input);
  }

  public async update(id: string, input: UpdateCampaignRequest): Promise<CampaignDetailDto> {
    return this.apiClient.put<CampaignDetailDto>(`/api/campaigns/${encodeURIComponent(id)}`, input);
  }

  public async delete(id: string): Promise<void> {
    await this.apiClient.delete(`/api/campaigns/${encodeURIComponent(id)}`);
  }

  public async leave(id: string): Promise<void> {
    await this.apiClient.post<void>(`/api/campaigns/${encodeURIComponent(id)}/leave`, {});
  }

  public async regenerateInvite(id: string): Promise<{ inviteCode: string }> {
    return this.apiClient.post<{ inviteCode: string }>(
      `/api/campaigns/${encodeURIComponent(id)}/regenerate-invite`,
      {},
    );
  }

  public async previewInvite(code: string): Promise<CampaignInvitePreviewDto> {
    return this.apiClient.get<CampaignInvitePreviewDto>(
      `/api/campaigns/invite/${encodeURIComponent(code)}`,
    );
  }

  public async joinByInvite(code: string): Promise<CampaignDetailDto> {
    return this.apiClient.post<CampaignDetailDto>(
      `/api/campaigns/invite/${encodeURIComponent(code)}/join`,
      {},
    );
  }

  public async assignCharacter(
    campaignId: string,
    characterId: string,
  ): Promise<CampaignDetailDto> {
    return this.apiClient.post<CampaignDetailDto>(
      `/api/campaigns/${encodeURIComponent(campaignId)}/characters`,
      { characterId },
    );
  }

  public async removeCharacter(
    campaignId: string,
    characterId: string,
  ): Promise<CampaignDetailDto> {
    await this.apiClient.delete(
      `/api/campaigns/${encodeURIComponent(campaignId)}/characters/${encodeURIComponent(characterId)}`,
    );
    return this.getById(campaignId);
  }

  public async createNote(
    campaignId: string,
    input: CreateCampaignNoteRequest,
  ): Promise<CampaignNoteDto> {
    return this.apiClient.post<CampaignNoteDto>(
      `/api/campaigns/${encodeURIComponent(campaignId)}/notes`,
      input,
    );
  }

  public async updateNote(
    campaignId: string,
    noteId: string,
    input: UpdateCampaignNoteRequest,
  ): Promise<CampaignNoteDto> {
    return this.apiClient.put<CampaignNoteDto>(
      `/api/campaigns/${encodeURIComponent(campaignId)}/notes/${encodeURIComponent(noteId)}`,
      input,
    );
  }

  public async deleteNote(campaignId: string, noteId: string): Promise<void> {
    await this.apiClient.delete(
      `/api/campaigns/${encodeURIComponent(campaignId)}/notes/${encodeURIComponent(noteId)}`,
    );
  }

  public async listAttendance(campaignId: string): Promise<AttendanceSessionDto[]> {
    return this.apiClient.get<AttendanceSessionDto[]>(
      `/api/campaigns/${encodeURIComponent(campaignId)}/attendance`,
    );
  }

  public async createAttendance(
    campaignId: string,
    input: CreateAttendanceSessionRequest,
  ): Promise<AttendanceSessionDto> {
    return this.apiClient.post<AttendanceSessionDto>(
      `/api/campaigns/${encodeURIComponent(campaignId)}/attendance`,
      input,
    );
  }
}
