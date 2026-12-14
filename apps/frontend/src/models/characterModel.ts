import type {
  CharacterDetailDto,
  CharacterDto,
  CharacterSummaryDto,
  CreateCharacterDto,
  CreateCharacterRequest,
  PatchLiveStateRequest,
  RestRequest,
} from '@magpies-hoard/domain';
import { ApiClient, type IApiClient } from './apiClient.js';

export type { CharacterDto };
export type CreateCharacterPayload = CreateCharacterDto;

export interface ICharacterModel {
  list(): Promise<CharacterSummaryDto[]>;
  getById(id: string): Promise<CharacterDetailDto>;
  create(input: CreateCharacterRequest): Promise<CharacterDetailDto>;
  create(payload: CreateCharacterPayload): Promise<CharacterDto>;
  create(
    input: CreateCharacterRequest | CreateCharacterPayload,
  ): Promise<CharacterDetailDto | CharacterDto>;
  update(id: string, input: CreateCharacterRequest): Promise<CharacterDetailDto>;
  delete(id: string): Promise<void>;
  patchLiveState(id: string, patch: PatchLiveStateRequest): Promise<CharacterDetailDto>;
  applyRest(id: string, request: RestRequest): Promise<CharacterDetailDto>;
}

export interface IBuilderCharacterModel {
  create(payload: CreateCharacterPayload): Promise<CharacterDto>;
  update?(id: string, input: CreateCharacterRequest): Promise<CharacterDetailDto>;
  getById?(id: string): Promise<CharacterDetailDto>;
}

export class CharacterModel implements ICharacterModel {
  private readonly apiClient: IApiClient;

  public constructor(apiClient: IApiClient = new ApiClient()) {
    this.apiClient = apiClient;
  }

  public async list(): Promise<CharacterSummaryDto[]> {
    return this.apiClient.get<CharacterSummaryDto[]>('/api/characters');
  }

  public async getById(id: string): Promise<CharacterDetailDto> {
    return this.apiClient.get<CharacterDetailDto>(`/api/characters/${encodeURIComponent(id)}`);
  }

  public create(input: CreateCharacterRequest): Promise<CharacterDetailDto>;
  public create(payload: CreateCharacterPayload): Promise<CharacterDto>;
  public async create(
    input: CreateCharacterRequest | CreateCharacterPayload,
  ): Promise<CharacterDetailDto | CharacterDto> {
    return this.apiClient.post<CharacterDetailDto | CharacterDto>('/api/characters', input);
  }

  public async update(id: string, input: CreateCharacterRequest): Promise<CharacterDetailDto> {
    return this.apiClient.put<CharacterDetailDto>(
      `/api/characters/${encodeURIComponent(id)}`,
      input,
    );
  }

  public async delete(id: string): Promise<void> {
    await this.apiClient.delete(`/api/characters/${encodeURIComponent(id)}`);
  }

  public async patchLiveState(
    id: string,
    patch: PatchLiveStateRequest,
  ): Promise<CharacterDetailDto> {
    return this.apiClient.patch<CharacterDetailDto>(
      `/api/characters/${encodeURIComponent(id)}/live-state`,
      patch,
    );
  }

  public async applyRest(id: string, request: RestRequest): Promise<CharacterDetailDto> {
    return this.apiClient.post<CharacterDetailDto>(
      `/api/characters/${encodeURIComponent(id)}/rest`,
      request,
    );
  }
}
