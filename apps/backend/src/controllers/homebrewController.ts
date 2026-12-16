import {
  createHomebrewSchema,
  homebrewTypeSchema,
  type CreateHomebrewRequest,
  type HomebrewType,
} from '@magpies-hoard/domain';
import { Router, type NextFunction, type RequestHandler, type Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { HttpError } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validateRequest.js';
import type { IHomebrewService } from '../services/homebrewService.js';

export class HomebrewController {
  public readonly router: Router;
  private readonly homebrewService: IHomebrewService;

  public constructor(homebrewService: IHomebrewService, requireAuth: RequestHandler) {
    this.homebrewService = homebrewService;
    this.router = Router();

    this.router.get('/', requireAuth, this.list);
    this.router.post('/', requireAuth, validateBody(createHomebrewSchema), this.create);
    this.router.get('/:id', requireAuth, this.getById);
    this.router.put('/:id', requireAuth, validateBody(createHomebrewSchema), this.update);
    this.router.delete('/:id', requireAuth, this.remove);
  }

  private readonly list = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const ownerUserId = this.requireUserId(req);
      let typeFilter: HomebrewType | undefined;

      if (typeof req.query.type === 'string' && req.query.type.length > 0) {
        const parsed = homebrewTypeSchema.safeParse(req.query.type);
        if (!parsed.success) {
          throw new HttpError(400, `Invalid homebrew type filter '${req.query.type}'`);
        }
        typeFilter = parsed.data;
      }

      const entries = await this.homebrewService.list(ownerUserId, typeFilter);
      res.status(200).json(entries);
    } catch (err) {
      next(err);
    }
  };

  private readonly create = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const ownerUserId = this.requireUserId(req);
      const input = req.body as CreateHomebrewRequest;
      const created = await this.homebrewService.create(ownerUserId, input);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  };

  private readonly getById = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const ownerUserId = this.requireUserId(req);
      const id = String(req.params.id ?? '');
      const entry = await this.homebrewService.getById(id, ownerUserId);
      res.status(200).json(entry);
    } catch (err) {
      next(err);
    }
  };

  private readonly update = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const ownerUserId = this.requireUserId(req);
      const id = String(req.params.id ?? '');
      const input = req.body as CreateHomebrewRequest;
      const updated = await this.homebrewService.update(id, ownerUserId, input);
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  };

  private readonly remove = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const ownerUserId = this.requireUserId(req);
      const id = String(req.params.id ?? '');
      await this.homebrewService.delete(id, ownerUserId);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  private requireUserId(req: AuthenticatedRequest): string {
    if (!req.authUserId) {
      throw new HttpError(401, 'Not authenticated');
    }
    return req.authUserId;
  }
}
