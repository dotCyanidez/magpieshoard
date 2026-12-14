import { createCharacterSchema, type CreateCharacterDto } from '@magpies-hoard/domain';
import { Router, type NextFunction, type RequestHandler, type Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { HttpError } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validateRequest.js';
import type { ICharacterService } from '../services/characterService.js';

export class CharacterController {
  public readonly router: Router;
  private readonly characterService: ICharacterService;

  public constructor(characterService: ICharacterService, requireAuth: RequestHandler) {
    this.characterService = characterService;
    this.router = Router();
    this.router.post('/', requireAuth, validateBody(createCharacterSchema), this.create);
  }

  private readonly create = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      if (!req.authUserId) {
        throw new HttpError(401, 'Not authenticated');
      }
      const created = await this.characterService.create(
        req.authUserId,
        req.body as CreateCharacterDto,
      );
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  };
}
