import type { CreateHomebrewRequest, HomebrewEntryDto, HomebrewType } from '@magpies-hoard/domain';
import { HttpError } from '../middleware/errorHandler.js';
import type { IHomebrewRepository } from '../repositories/homebrewRepository.js';

/**
 * Open/Closed Principle (SOLID OCP):
 * Each homebrew creation type plugs in its own validation/normalization strategy
 * without modifying core HomebrewService orchestration.
 */
export interface IHomebrewTypeHandler {
  readonly type: HomebrewType;
  assertValidPayload(payload: Record<string, unknown>): void;
}

class DefaultHomebrewTypeHandler implements IHomebrewTypeHandler {
  public readonly type: HomebrewType;

  public constructor(type: HomebrewType) {
    this.type = type;
  }

  public assertValidPayload(payload: Record<string, unknown>): void {
    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new HttpError(400, `Invalid payload for homebrew type '${this.type}'`);
    }
  }
}

export class SpeciesHomebrewHandler extends DefaultHomebrewTypeHandler {
  public constructor() {
    super('species');
  }
}

export class ClassHomebrewHandler extends DefaultHomebrewTypeHandler {
  public constructor() {
    super('class');
  }
}

export class SubclassHomebrewHandler extends DefaultHomebrewTypeHandler {
  public constructor() {
    super('subclass');
  }
}

export class BackgroundHomebrewHandler extends DefaultHomebrewTypeHandler {
  public constructor() {
    super('background');
  }
}

export class ItemHomebrewHandler extends DefaultHomebrewTypeHandler {
  public constructor() {
    super('item');
  }
}

export class FeatHomebrewHandler extends DefaultHomebrewTypeHandler {
  public constructor() {
    super('feat');
  }
}

export const DEFAULT_HOMEBREW_HANDLERS: readonly IHomebrewTypeHandler[] = [
  new SpeciesHomebrewHandler(),
  new ClassHomebrewHandler(),
  new SubclassHomebrewHandler(),
  new BackgroundHomebrewHandler(),
  new ItemHomebrewHandler(),
  new FeatHomebrewHandler(),
];

export interface IHomebrewService {
  list(ownerUserId: string, type?: HomebrewType): Promise<HomebrewEntryDto[]>;
  getById(id: string, ownerUserId: string): Promise<HomebrewEntryDto>;
  create(ownerUserId: string, input: CreateHomebrewRequest): Promise<HomebrewEntryDto>;
  update(
    id: string,
    ownerUserId: string,
    input: CreateHomebrewRequest,
  ): Promise<HomebrewEntryDto>;
  delete(id: string, ownerUserId: string): Promise<void>;
}

export class HomebrewService implements IHomebrewService {
  private readonly homebrewRepo: IHomebrewRepository;
  private readonly handlers: Map<HomebrewType, IHomebrewTypeHandler>;

  public constructor(
    homebrewRepo: IHomebrewRepository,
    handlers: readonly IHomebrewTypeHandler[] = DEFAULT_HOMEBREW_HANDLERS,
  ) {
    this.homebrewRepo = homebrewRepo;
    this.handlers = new Map(handlers.map((handler) => [handler.type, handler]));
  }

  public async list(ownerUserId: string, type?: HomebrewType): Promise<HomebrewEntryDto[]> {
    return this.homebrewRepo.listByOwner(ownerUserId, type);
  }

  public async getById(id: string, ownerUserId: string): Promise<HomebrewEntryDto> {
    const entry = await this.homebrewRepo.findByIdForOwner(id, ownerUserId);
    if (!entry) {
      throw new HttpError(404, 'Homebrew entry not found');
    }
    return entry;
  }

  public async create(
    ownerUserId: string,
    input: CreateHomebrewRequest,
  ): Promise<HomebrewEntryDto> {
    this.validateForType(input);
    return this.homebrewRepo.create(ownerUserId, input);
  }

  public async update(
    id: string,
    ownerUserId: string,
    input: CreateHomebrewRequest,
  ): Promise<HomebrewEntryDto> {
    this.validateForType(input);
    const updated = await this.homebrewRepo.update(id, ownerUserId, input);
    if (!updated) {
      throw new HttpError(404, 'Homebrew entry not found');
    }
    return updated;
  }

  public async delete(id: string, ownerUserId: string): Promise<void> {
    const deleted = await this.homebrewRepo.delete(id, ownerUserId);
    if (!deleted) {
      throw new HttpError(404, 'Homebrew entry not found');
    }
  }

  private validateForType(input: CreateHomebrewRequest): void {
    const handler = this.handlers.get(input.type);
    if (!handler) {
      throw new HttpError(400, `Unsupported homebrew type '${input.type}'`);
    }
    handler.assertValidPayload(input.payload);
  }
}
