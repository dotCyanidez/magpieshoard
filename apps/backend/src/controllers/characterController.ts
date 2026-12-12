import {
  createCharacterRequestSchema,
  patchLiveStateRequestSchema,
  restRequestSchema,
  type CreateCharacterRequest,
  type PatchLiveStateRequest,
  type RestRequest,
} from '@magpies-hoard/domain';
import { Router, type NextFunction, type RequestHandler, type Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { HttpError } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validateRequest.js';
import type { ICharacterService } from '../services/characterService.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertValidUuid(rawId: unknown): string {
  const id = String(rawId ?? '');
  if (!UUID_PATTERN.test(id)) {
    throw new HttpError(400, 'Invalid character ID format (expected UUID)');
  }
  return id;
}

export class CharacterController {
  public readonly router: Router;
  private readonly characterService: ICharacterService;

  public constructor(characterService: ICharacterService, requireAuth: RequestHandler) {
    this.characterService = characterService;
    this.router = Router();

    this.router.use(requireAuth);
    this.router.get('/', this.listCharacters);
    this.router.post('/', validateBody(createCharacterRequestSchema), this.createCharacter);
    this.router.get('/:id', this.getCharacter);
    this.router.put('/:id', validateBody(createCharacterRequestSchema), this.updateCharacter);
    this.router.delete('/:id', this.deleteCharacter);
    this.router.patch(
      '/:id/live-state',
      validateBody(patchLiveStateRequestSchema),
      this.patchLiveState,
    );
    this.router.post('/:id/rest', validateBody(restRequestSchema), this.applyRest);
  }

  private readonly listCharacters = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const result = await this.characterService.listForUser(req.authUserId ?? '');
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  private readonly createCharacter = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const payload = req.body as CreateCharacterRequest;
      const created = await this.characterService.createForUser(req.authUserId ?? '', payload);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  };

  private readonly getCharacter = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const characterId = assertValidUuid(req.params.id);
      const detail = await this.characterService.getForUser(req.authUserId ?? '', characterId);
      res.status(200).json(detail);
    } catch (err) {
      next(err);
    }
  };

  private readonly updateCharacter = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const characterId = assertValidUuid(req.params.id);
      const payload = req.body as CreateCharacterRequest;
      const updated = await this.characterService.updateForUser(
        req.authUserId ?? '',
        characterId,
        payload,
      );
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  };

  private readonly deleteCharacter = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const characterId = assertValidUuid(req.params.id);
      await this.characterService.deleteForUser(req.authUserId ?? '', characterId);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  private readonly patchLiveState = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const characterId = assertValidUuid(req.params.id);
      const patch = req.body as PatchLiveStateRequest;
      const updated = await this.characterService.patchLiveState(
        req.authUserId ?? '',
        characterId,
        patch,
      );
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  };

  private readonly applyRest = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const characterId = assertValidUuid(req.params.id);
      const restPayload = req.body as RestRequest;
      const updated = await this.characterService.applyRest(
        req.authUserId ?? '',
        characterId,
        restPayload,
      );
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  };
}
