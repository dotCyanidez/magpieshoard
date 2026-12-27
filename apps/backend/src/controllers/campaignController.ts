import {
  assignCampaignCharacterSchema,
  createAttendanceSessionSchema,
  createCampaignNoteSchema,
  createCampaignSchema,
  updateCampaignNoteSchema,
  updateCampaignSchema,
  type AssignCampaignCharacterRequest,
  type CreateAttendanceSessionRequest,
  type CreateCampaignNoteRequest,
  type CreateCampaignRequest,
  type UpdateCampaignNoteRequest,
  type UpdateCampaignRequest,
} from '@magpies-hoard/domain';
import {
  Router,
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';
import { SESSION_COOKIE_NAME, type AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { HttpError } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validateRequest.js';
import type { IAuthService } from '../services/authService.js';
import type { ICampaignService } from '../services/campaignService.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertValidUuid(raw: string | string[] | undefined, label = 'ID'): string {
  const id = Array.isArray(raw) ? raw[0] : raw;
  if (!id || !UUID_REGEX.test(id)) {
    throw new HttpError(400, `Invalid ${label} format`);
  }
  return id;
}

export class CampaignController {
  public readonly router: Router;
  private readonly campaignService: ICampaignService;
  private readonly authService: IAuthService;

  public constructor(
    campaignService: ICampaignService,
    authService: IAuthService,
    requireAuth: RequestHandler,
  ) {
    this.campaignService = campaignService;
    this.authService = authService;
    this.router = Router();

    // Invite preview is accessible even before sign-in so QR/link shows the campaign name
    this.router.get('/invite/:code', this.previewInvite);
    this.router.post('/invite/:code/join', requireAuth, this.joinByInvite);

    // Authenticated campaign routes
    this.router.get('/', requireAuth, this.listCampaigns);
    this.router.post('/', requireAuth, validateBody(createCampaignSchema), this.createCampaign);
    this.router.get('/:id', requireAuth, this.getCampaign);
    this.router.put('/:id', requireAuth, validateBody(updateCampaignSchema), this.updateCampaign);
    this.router.delete('/:id', requireAuth, this.deleteCampaign);
    this.router.post('/:id/leave', requireAuth, this.leaveCampaign);
    this.router.post('/:id/regenerate-invite', requireAuth, this.regenerateInvite);

    // Campaign characters
    this.router.post(
      '/:id/characters',
      requireAuth,
      validateBody(assignCampaignCharacterSchema),
      this.assignCharacter,
    );
    this.router.delete('/:id/characters/:characterId', requireAuth, this.removeCharacter);

    // Session notes / recaps
    this.router.post(
      '/:id/notes',
      requireAuth,
      validateBody(createCampaignNoteSchema),
      this.createNote,
    );
    this.router.put(
      '/:id/notes/:noteId',
      requireAuth,
      validateBody(updateCampaignNoteSchema),
      this.updateNote,
    );
    this.router.delete('/:id/notes/:noteId', requireAuth, this.deleteNote);

    // Attendance (DM only)
    this.router.get('/:id/attendance', requireAuth, this.listAttendance);
    this.router.post(
      '/:id/attendance',
      requireAuth,
      validateBody(createAttendanceSessionSchema),
      this.createAttendance,
    );
  }

  private extractOptionalUserId(req: Request): string | null {
    const authHeader = req.headers.authorization;
    const bearerToken =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : null;
    const cookies = req.cookies as Record<string, string | undefined> | undefined;
    const cookieToken = cookies?.[SESSION_COOKIE_NAME] ?? null;
    const token = bearerToken || cookieToken;
    if (!token) return null;
    try {
      return this.authService.verifyToken(token);
    } catch {
      return null;
    }
  }

  private readonly previewInvite = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const code = Array.isArray(req.params.code) ? req.params.code[0] : req.params.code;
      if (!code) throw new HttpError(400, 'Invite code is required');
      const userId = this.extractOptionalUserId(req);
      const preview = await this.campaignService.previewInvite(userId, code);
      res.status(200).json(preview);
    } catch (err) {
      next(err);
    }
  };

  private readonly joinByInvite = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const code = Array.isArray(req.params.code) ? req.params.code[0] : req.params.code;
      if (!code) throw new HttpError(400, 'Invite code is required');
      const detail = await this.campaignService.joinByInviteCode(req.authUserId ?? '', code);
      res.status(200).json(detail);
    } catch (err) {
      next(err);
    }
  };

  private readonly listCampaigns = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const list = await this.campaignService.listForUser(req.authUserId ?? '');
      res.status(200).json(list);
    } catch (err) {
      next(err);
    }
  };

  private readonly createCampaign = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const created = await this.campaignService.createForUser(
        req.authUserId ?? '',
        req.body as CreateCampaignRequest,
      );
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  };

  private readonly getCampaign = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const id = assertValidUuid(req.params.id, 'campaign ID');
      const detail = await this.campaignService.getForUser(req.authUserId ?? '', id);
      res.status(200).json(detail);
    } catch (err) {
      next(err);
    }
  };

  private readonly updateCampaign = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const id = assertValidUuid(req.params.id, 'campaign ID');
      const updated = await this.campaignService.updateForUser(
        req.authUserId ?? '',
        id,
        req.body as UpdateCampaignRequest,
      );
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  };

  private readonly deleteCampaign = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const id = assertValidUuid(req.params.id, 'campaign ID');
      await this.campaignService.deleteForUser(req.authUserId ?? '', id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  private readonly leaveCampaign = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const id = assertValidUuid(req.params.id, 'campaign ID');
      await this.campaignService.leaveCampaign(req.authUserId ?? '', id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  private readonly regenerateInvite = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const id = assertValidUuid(req.params.id, 'campaign ID');
      const result = await this.campaignService.regenerateInviteCode(req.authUserId ?? '', id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  private readonly assignCharacter = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const id = assertValidUuid(req.params.id, 'campaign ID');
      const { characterId } = req.body as AssignCampaignCharacterRequest;
      const detail = await this.campaignService.assignCharacter(
        req.authUserId ?? '',
        id,
        characterId,
      );
      res.status(200).json(detail);
    } catch (err) {
      next(err);
    }
  };

  private readonly removeCharacter = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const id = assertValidUuid(req.params.id, 'campaign ID');
      const characterId = assertValidUuid(req.params.characterId, 'character ID');
      const detail = await this.campaignService.removeCharacter(
        req.authUserId ?? '',
        id,
        characterId,
      );
      res.status(200).json(detail);
    } catch (err) {
      next(err);
    }
  };

  private readonly createNote = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const id = assertValidUuid(req.params.id, 'campaign ID');
      const created = await this.campaignService.createNote(
        req.authUserId ?? '',
        id,
        req.body as CreateCampaignNoteRequest,
      );
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  };

  private readonly updateNote = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const id = assertValidUuid(req.params.id, 'campaign ID');
      const noteId = assertValidUuid(req.params.noteId, 'note ID');
      const updated = await this.campaignService.updateNote(
        req.authUserId ?? '',
        id,
        noteId,
        req.body as UpdateCampaignNoteRequest,
      );
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  };

  private readonly deleteNote = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const id = assertValidUuid(req.params.id, 'campaign ID');
      const noteId = assertValidUuid(req.params.noteId, 'note ID');
      await this.campaignService.deleteNote(req.authUserId ?? '', id, noteId);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  private readonly listAttendance = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const id = assertValidUuid(req.params.id, 'campaign ID');
      const sessions = await this.campaignService.listAttendance(req.authUserId ?? '', id);
      res.status(200).json(sessions);
    } catch (err) {
      next(err);
    }
  };

  private readonly createAttendance = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const id = assertValidUuid(req.params.id, 'campaign ID');
      const created = await this.campaignService.createAttendance(
        req.authUserId ?? '',
        id,
        req.body as CreateAttendanceSessionRequest,
      );
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  };
}
