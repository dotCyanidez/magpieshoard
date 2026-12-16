import type { GlossaryCategory, ItemCategory } from '@magpies-hoard/domain';
import { Router, type NextFunction, type Request, type Response } from 'express';
import { HttpError } from '../middleware/errorHandler.js';
import type { IRulesService } from '../services/rulesService.js';

const VALID_ITEM_CATEGORIES = new Set<ItemCategory>([
  'weapon',
  'armor',
  'shield',
  'gear',
  'pack',
  'tool',
]);

const VALID_GLOSSARY_CATEGORIES = new Set<GlossaryCategory>([
  'property',
  'damage',
  'skill',
  'condition',
  'rule',
  'mastery',
]);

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
    this.router.get('/monsters', this.listMonsters);
    this.router.get('/feats', this.listFeats);
    this.router.get('/glossary', this.listGlossary);
    this.router.get('/reference', this.getReference);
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
      const rawLevelStr = typeof req.query.level === 'string' ? req.query.level.trim() : '';
      const rawLevel = rawLevelStr.length > 0 ? Number(rawLevelStr) : undefined;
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
      const rawCategory = typeof req.query.category === 'string' ? req.query.category : undefined;
      if (rawCategory !== undefined && !VALID_ITEM_CATEGORIES.has(rawCategory as ItemCategory)) {
        throw new HttpError(400, `Invalid item category: ${rawCategory}`);
      }
      const category = rawCategory as ItemCategory | undefined;
      res.status(200).json(await this.rulesService.listItems(category));
    } catch (err) {
      next(err);
    }
  };

  private readonly listMonsters = async (
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      res.status(200).json(await this.rulesService.listMonsters());
    } catch (err) {
      next(err);
    }
  };

  private readonly listFeats = async (
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      res.status(200).json(await this.rulesService.listFeats());
    } catch (err) {
      next(err);
    }
  };

  private readonly listGlossary = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const rawCategory = typeof req.query.category === 'string' ? req.query.category : undefined;
      if (
        rawCategory !== undefined &&
        !VALID_GLOSSARY_CATEGORIES.has(rawCategory as GlossaryCategory)
      ) {
        throw new HttpError(400, `Invalid glossary category: ${rawCategory}`);
      }
      const category = rawCategory as GlossaryCategory | undefined;
      res.status(200).json(await this.rulesService.listGlossary({ category }));
    } catch (err) {
      next(err);
    }
  };

  private readonly getReference = async (
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      res.status(200).json(await this.rulesService.getRulesReference());
    } catch (err) {
      next(err);
    }
  };
}
