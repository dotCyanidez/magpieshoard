import type { CharacterDto, CreateCharacterDto } from '@magpies-hoard/domain';
import { ApiClient, type IApiClient } from './apiClient.js';

export type { CharacterDto };
export type CreateCharacterPayload = CreateCharacterDto;

export interface ICharacterModel {
  create(payload: CreateCharacterPayload): Promise<CharacterDto>;
}

export class CharacterModel implements ICharacterModel {
  private readonly apiClient: IApiClient;

  public constructor(apiClient: IApiClient = new ApiClient()) {
    this.apiClient = apiClient;
  }

  public async create(payload: CreateCharacterPayload): Promise<CharacterDto> {
    return this.apiClient.post<CharacterDto>('/api/characters', payload);
  }
}
