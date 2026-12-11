import { describe, expect, it } from 'vitest';
import { HealthService } from '../../src/services/healthService.js';

describe('HealthService', () => {
  it('returns ok status with configured service name and ISO timestamp', () => {
    const service = new HealthService('magpies-hoard-backend');
    const result = service.getStatus();

    expect(result.status).toBe('ok');
    expect(result.service).toBe('magpies-hoard-backend');
    expect(Number.isNaN(Date.parse(result.timestamp))).toBe(false);
  });
});
