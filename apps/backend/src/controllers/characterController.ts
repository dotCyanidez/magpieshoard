import {
  ABILITY_KEYS,
  createCharacterRequestSchema,
  createCharacterSchema,
  patchLiveStateRequestSchema,
  restRequestSchema,
  validatePointBuy,
  validateStandardArray,
  type AbilityScoresMap,
  type AlignmentCode,
  type CreateCharacterDto,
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

function isLegacyBuilderPayload(body: unknown): boolean {
  return (
    typeof body === 'object' && body !== null && 'speciesIndex' in body && !('speciesId' in body)
  );
}

function adaptBuilderPayloadToRequest(dto: CreateCharacterDto): CreateCharacterRequest {
  if (dto.abilityMode === 'standard') {
    const sa = validateStandardArray(dto.abilityScores);
    if (!sa.valid) {
      throw new HttpError(400, sa.errors.join('; ') || 'Invalid Standard Array allocation');
    }
  } else if (dto.abilityMode !== 'manual') {
    const pb = validatePointBuy(dto.abilityScores);
    if (!pb.valid) {
      throw new HttpError(400, pb.errors.join('; ') || 'Invalid Point Buy allocation');
    }
  }

  const abilityMap = {} as AbilityScoresMap;
  for (const key of ABILITY_KEYS) {
    const entry = dto.abilityScores.find((a) => a.ability === key);
    abilityMap[key] = {
      base: entry?.baseScore ?? 8,
      bonus: entry?.bonus ?? 0,
      otherModifier: entry?.otherModifier ?? 0,
      overrideScore: entry?.overrideScore ?? null,
    };
  }

  return {
    name: dto.name.trim(),
    speciesId: dto.speciesIndex,
    classId: dto.classIndex,
    level: dto.level,
    backgroundId: dto.backgroundIndex,
    campaignId: dto.campaignId ?? null,
    abilityMode: dto.abilityMode,
    hpMode: dto.hpMode ?? 'fixed',
    hpRolls: dto.hpRolls ?? {},
    choices: {
      speciesChoices: dto.choices?.speciesChoices ?? {},
      classChoices: dto.choices?.classChoices ?? {},
      backgroundChoices: dto.choices?.backgroundChoices ?? {},
      subclassId: dto.choices?.subclassId ?? dto.subclassIndex ?? null,
    },
    abilityScores: abilityMap,
    story: {
      useAlignment: dto.bio.useAlignment,
      alignment: (dto.bio.alignmentIndex as AlignmentCode | null) ?? null,
      hair: dto.bio.hair ?? '',
      skin: dto.bio.skin ?? '',
      eyes: dto.bio.eyes ?? '',
      height: dto.bio.height ?? '',
      age: dto.bio.age ?? '',
      gender: dto.bio.gender ?? '',
      backstory: dto.bio.backstory ?? '',
    },
    equipment: dto.equipment ?? [],
    spells: {
      knownSpellIds: dto.spells?.knownSpellIds ?? [],
      preparedSpellIds: dto.spells?.preparedSpellIds ?? [],
    },
    ...(dto.currency ? { currency: dto.currency } : {}),
  };
}

export class CharacterController {
  public readonly router: Router;
  private readonly characterService: ICharacterService;

  public constructor(characterService: ICharacterService, requireAuth: RequestHandler) {
    this.characterService = characterService;
    this.router = Router();

    this.router.use(requireAuth);
    this.router.get('/', this.listCharacters);
    this.router.post('/', this.createCharacter);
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
      if (isLegacyBuilderPayload(req.body)) {
        const parsed = createCharacterSchema.safeParse(req.body);
        if (!parsed.success) {
          throw new HttpError(400, 'Request validation failed', parsed.error.flatten());
        }
        const adapted = adaptBuilderPayloadToRequest(parsed.data);
        const created = await this.characterService.createForUser(req.authUserId ?? '', adapted);
        res.status(201).json({
          ...created,
          speciesIndex: created.speciesId,
          classIndex: created.classId,
          backgroundIndex: created.backgroundId,
          subspeciesIndex: parsed.data.subspeciesIndex ?? null,
          subclassIndex: parsed.data.subclassIndex ?? null,
          abilityScores: parsed.data.abilityScores,
          bio: parsed.data.bio,
          liveState: {
            ...created.liveState,
            deathSaveSuccesses: created.liveState.deathSaves.successes,
            deathSaveFailures: created.liveState.deathSaves.failures,
            pp: created.liveState.currency.pp,
            gp: created.liveState.currency.gp,
            sp: created.liveState.currency.sp,
            cp: created.liveState.currency.cp,
          },
        });
        return;
      }

      const parsed = createCharacterRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new HttpError(400, 'Request validation failed', parsed.error.flatten());
      }
      const created = await this.characterService.createForUser(req.authUserId ?? '', parsed.data);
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
