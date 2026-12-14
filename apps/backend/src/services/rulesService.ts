import type {
  BackgroundDto,
  CharacterCreatureDto,
  ClassDto,
  FeatDto,
  GlossaryEntryDto,
  ItemCategory,
  ItemDto,
  RulesReferenceDto,
  SpeciesDto,
  SpellDto,
} from '@magpies-hoard/domain';
import type {
  GlossaryFilter,
  IRulesRepository,
  ItemFilter,
  SpellFilter,
} from '../repositories/rulesRepository.js';

export interface IRulesService {
  listSpecies(): Promise<SpeciesDto[]>;
  listClasses(): Promise<ClassDto[]>;
  listSpells(filter?: SpellFilter): Promise<SpellDto[]>;
  listBackgrounds(): Promise<BackgroundDto[]>;
  listItems(categoryOrFilter?: ItemCategory | ItemFilter): Promise<ItemDto[]>;
  listMonsters(): Promise<CharacterCreatureDto[]>;
  listFeats(): Promise<FeatDto[]>;
  listGlossary(filter?: GlossaryFilter): Promise<GlossaryEntryDto[]>;
  getRulesReference(): Promise<RulesReferenceDto>;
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

  public async listItems(categoryOrFilter?: ItemCategory | ItemFilter): Promise<ItemDto[]> {
    return this.rulesRepo.findItems(categoryOrFilter);
  }

  public async listMonsters(): Promise<CharacterCreatureDto[]> {
    return this.rulesRepo.findMonsters();
  }

  public async listFeats(): Promise<FeatDto[]> {
    return this.rulesRepo.findFeats();
  }

  public async listGlossary(filter?: GlossaryFilter): Promise<GlossaryEntryDto[]> {
    return this.rulesRepo.findGlossary(filter);
  }

  public async getRulesReference(): Promise<RulesReferenceDto> {
    return this.rulesRepo.findRulesReference();
  }
}
