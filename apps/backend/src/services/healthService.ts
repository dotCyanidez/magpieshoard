import type { HealthResponse } from '@magpies-hoard/domain';

export interface IHealthService {
  getStatus(): HealthResponse;
}

export class HealthService implements IHealthService {
  private readonly serviceName: string;

  public constructor(serviceName = 'magpies-hoard-backend') {
    this.serviceName = serviceName;
  }

  public getStatus(): HealthResponse {
    return {
      status: 'ok',
      service: this.serviceName,
      timestamp: new Date().toISOString(),
    };
  }
}
