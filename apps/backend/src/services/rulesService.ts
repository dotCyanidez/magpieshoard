import type { BackgroundDto, ClassDto, ItemDto, SpeciesDto, SpellDto } from '@magpies-hoard/domain';
import type { IRulesRepository, ItemFilter, SpellFilter } from '../repositories/rulesRepository.js';

export interface IRulesService {
  listSpecies(): Promise<SpeciesDto[]>;
  listClasses(): Promise<ClassDto[]>;
  listSpells(filter?: SpellFilter): Promise<SpellDto[]>;
  listBackgrounds(): Promise<BackgroundDto[]>;
  listItems(filter?: ItemFilter): Promise<ItemDto[]>;
}

export class RulesService implements IRulesService {
  private readonly rulesRepo: IRulesRepository;

  public constructor(rulesRepo: IRulesRepository) {
    this.rulesRepo = rulesRepo;
  }

  public async listSpecies(): Promise<SpeciesDto[]> {
    return this.rulesRepo.findSpecies();
  }

  public async listClasses(): Promise<ClassDto[]> {
    return this.rulesRepo.findClasses();
  }

  public async listSpells(filter?: SpellFilter): Promise<SpellDto[]> {
    return this.rulesRepo.findSpells(filter);
  }

  public async listBackgrounds(): Promise<BackgroundDto[]> {
    return this.rulesRepo.findBackgrounds();
  }

  public async listItems(filter?: ItemFilter): Promise<ItemDto[]> {
    return this.rulesRepo.findItems(filter);
  }
}
