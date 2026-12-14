import type { CreateHomebrewRequest, HomebrewEntryDto, HomebrewType } from '@magpies-hoard/domain';
import { ApiClient, type IApiClient } from './apiClient.js';

export interface IHomebrewModel {
  list(type?: HomebrewType): Promise<HomebrewEntryDto[]>;
  getById?(id: string): Promise<HomebrewEntryDto>;
}

export interface IWriteHomebrewModel {
  create(input: CreateHomebrewRequest): Promise<HomebrewEntryDto>;
  update?(id: string, input: CreateHomebrewRequest): Promise<HomebrewEntryDto>;
}

export interface IDeleteHomebrewModel {
  delete(id: string): Promise<void>;
}

export class HomebrewModel implements IHomebrewModel, IWriteHomebrewModel, IDeleteHomebrewModel {
  private readonly apiClient: IApiClient;

  public constructor(apiClient: IApiClient = new ApiClient()) {
    this.apiClient = apiClient;
  }

  public async list(type?: HomebrewType): Promise<HomebrewEntryDto[]> {
    const query = type ? `?type=${encodeURIComponent(type)}` : '';
    return this.apiClient.get<HomebrewEntryDto[]>(`/api/homebrew${query}`);
  }

  public async getById(id: string): Promise<HomebrewEntryDto> {
    return this.apiClient.get<HomebrewEntryDto>(`/api/homebrew/${encodeURIComponent(id)}`);
  }

  public async create(input: CreateHomebrewRequest): Promise<HomebrewEntryDto> {
    return this.apiClient.post<HomebrewEntryDto>('/api/homebrew', input);
  }

  public async update(id: string, input: CreateHomebrewRequest): Promise<HomebrewEntryDto> {
    return this.apiClient.put<HomebrewEntryDto>(`/api/homebrew/${encodeURIComponent(id)}`, input);
  }

  public async delete(id: string): Promise<void> {
    await this.apiClient.delete(`/api/homebrew/${encodeURIComponent(id)}`);
  }
}
