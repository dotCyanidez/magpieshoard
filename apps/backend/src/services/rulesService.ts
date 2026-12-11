import type { SpeciesDto } from '@magpies-hoard/domain';
import type { IRulesRepository } from '../repositories/rulesRepository.js';

export interface IRulesService {
  listSpecies(): Promise<SpeciesDto[]>;
}

export class RulesService implements IRulesService {
  private readonly rulesRepo: IRulesRepository;

  public constructor(rulesRepo: IRulesRepository) {
    this.rulesRepo = rulesRepo;
  }

  public async listSpecies(): Promise<SpeciesDto[]> {
    return this.rulesRepo.findSpecies();
  }
}
