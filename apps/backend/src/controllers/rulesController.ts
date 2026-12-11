import { Router, type NextFunction, type Request, type Response } from 'express';
import type { IRulesService } from '../services/rulesService.js';

export class RulesController {
  public readonly router: Router;
  private readonly rulesService: IRulesService;

  public constructor(rulesService: IRulesService) {
    this.rulesService = rulesService;
    this.router = Router();
    this.router.get('/species', this.listSpecies);
  }

  private readonly listSpecies = async (
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const species = await this.rulesService.listSpecies();
      res.status(200).json(species);
    } catch (err) {
      next(err);
    }
  };
}
