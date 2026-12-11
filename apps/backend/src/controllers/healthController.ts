import { Router, type Request, type Response } from 'express';
import type { IHealthService } from '../services/healthService.js';

export class HealthController {
  public readonly router: Router;
  private readonly healthService: IHealthService;

  public constructor(healthService: IHealthService) {
    this.healthService = healthService;
    this.router = Router();
    this.router.get('/health', this.getHealth);
  }

  private readonly getHealth = (_req: Request, res: Response): void => {
    res.status(200).json(this.healthService.getStatus());
  };
}
