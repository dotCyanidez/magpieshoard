import type { SpeciesDto } from '@magpies-hoard/domain';
import { ApiClient, type IApiClient } from './apiClient.js';

export interface IRulesModel {
  getSpecies(): Promise<SpeciesDto[]>;
}

export class RulesModel implements IRulesModel {
  private readonly apiClient: IApiClient;

  public constructor(apiClient: IApiClient = new ApiClient()) {
    this.apiClient = apiClient;
  }

  public async getSpecies(): Promise<SpeciesDto[]> {
    return this.apiClient.get<SpeciesDto[]>('/api/rules/species');
  }
}
