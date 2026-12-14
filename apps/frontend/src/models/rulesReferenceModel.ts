import type { RulesReferenceDto } from '@magpies-hoard/domain';
import { ApiClient, type IApiClient } from './apiClient.js';

/** Read-only access to the SRD 5.2 rules reference shown on the Rules page. */
export interface IRulesReferenceModel {
  getRulesReference(): Promise<RulesReferenceDto>;
}

export class RulesReferenceModel implements IRulesReferenceModel {
  private readonly apiClient: IApiClient;

  public constructor(apiClient: IApiClient = new ApiClient()) {
    this.apiClient = apiClient;
  }

  public async getRulesReference(): Promise<RulesReferenceDto> {
    return this.apiClient.get<RulesReferenceDto>('/api/rules/reference');
  }
}
