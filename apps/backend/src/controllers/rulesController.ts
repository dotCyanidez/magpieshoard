import type { ItemCategory } from '@magpies-hoard/domain';
import { Router, type NextFunction, type Request, type Response } from 'express';
import type { IRulesService } from '../services/rulesService.js';

const VALID_ITEM_CATEGORIES = new Set<ItemCategory>(['weapon', 'armor', 'shield', 'gear']);

export class RulesController {
  public readonly router: Router;
  private readonly rulesService: IRulesService;

  public constructor(rulesService: IRulesService) {
    this.rulesService = rulesService;
    this.router = Router();
    this.router.get('/species', this.listSpecies);
    this.router.get('/classes', this.listClasses);
    this.router.get('/spells', this.listSpells);
    this.router.get('/backgrounds', this.listBackgrounds);
    this.router.get('/items', this.listItems);
  }

  private readonly listSpecies = async (
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      res.status(200).json(await this.rulesService.listSpecies());
    } catch (err) {
      next(err);
    }
  };

  private readonly listClasses = async (
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      res.status(200).json(await this.rulesService.listClasses());
    } catch (err) {
      next(err);
    }
  };

  private readonly listSpells = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const classId = typeof req.query.classId === 'string' ? req.query.classId : undefined;
      const rawLevel = typeof req.query.level === 'string' ? Number(req.query.level) : undefined;
      const level = rawLevel !== undefined && !Number.isNaN(rawLevel) ? rawLevel : undefined;
      res.status(200).json(await this.rulesService.listSpells({ classId, level }));
    } catch (err) {
      next(err);
    }
  };

  private readonly listBackgrounds = async (
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      res.status(200).json(await this.rulesService.listBackgrounds());
    } catch (err) {
      next(err);
    }
  };

  private readonly listItems = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const rawCat = typeof req.query.category === 'string' ? req.query.category : undefined;
      const category =
        rawCat && VALID_ITEM_CATEGORIES.has(rawCat as ItemCategory)
          ? (rawCat as ItemCategory)
          : undefined;
      res.status(200).json(await this.rulesService.listItems({ category }));
    } catch (err) {
      next(err);
    }
  };
}
