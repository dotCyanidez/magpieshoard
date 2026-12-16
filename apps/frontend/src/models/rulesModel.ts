import type {
  BackgroundDto,
  CharacterCreatureDto,
  ClassDto,
  FeatDto,
  GlossaryCategory,
  GlossaryEntryDto,
  ItemCategory,
  ItemDto,
  SpeciesDto,
  SpellDto,
} from '@magpies-hoard/domain';
import { ApiClient, type IApiClient } from './apiClient.js';

export interface IRulesModel {
  getSpecies(): Promise<SpeciesDto[]>;
  getClasses(): Promise<ClassDto[]>;
  getSpells(classId?: string, level?: number): Promise<SpellDto[]>;
  getBackgrounds(): Promise<BackgroundDto[]>;
  getItems?(category?: ItemCategory): Promise<ItemDto[]>;
  getFeats?(): Promise<FeatDto[]>;
  getMonsters?(): Promise<CharacterCreatureDto[]>;
  getGlossary?(category?: GlossaryCategory): Promise<GlossaryEntryDto[]>;
}

export class RulesModel implements IRulesModel {
  private readonly apiClient: IApiClient;

  public constructor(apiClient: IApiClient = new ApiClient()) {
    this.apiClient = apiClient;
  }

  public async getSpecies(): Promise<SpeciesDto[]> {
    return this.apiClient.get<SpeciesDto[]>('/api/rules/species');
  }

  public async getClasses(): Promise<ClassDto[]> {
    return this.apiClient.get<ClassDto[]>('/api/rules/classes');
  }

  public async getSpells(classId?: string, level?: number): Promise<SpellDto[]> {
    const params = new URLSearchParams();
    if (classId) params.set('classId', classId);
    if (level !== undefined) params.set('level', String(level));
    const query = params.toString();
    return this.apiClient.get<SpellDto[]>(`/api/rules/spells${query ? `?${query}` : ''}`);
  }

  public async getBackgrounds(): Promise<BackgroundDto[]> {
    return this.apiClient.get<BackgroundDto[]>('/api/rules/backgrounds');
  }

  public async getItems(category?: ItemCategory): Promise<ItemDto[]> {
    const query = category ? `?category=${encodeURIComponent(category)}` : '';
    return this.apiClient.get<ItemDto[]>(`/api/rules/items${query}`);
  }

  public async getFeats(): Promise<FeatDto[]> {
    return this.apiClient.get<FeatDto[]>('/api/rules/feats');
  }

  public async getMonsters(): Promise<CharacterCreatureDto[]> {
    return this.apiClient.get<CharacterCreatureDto[]>('/api/rules/monsters');
  }

  public async getGlossary(category?: GlossaryCategory): Promise<GlossaryEntryDto[]> {
    const query = category ? `?category=${encodeURIComponent(category)}` : '';
    return this.apiClient.get<GlossaryEntryDto[]>(`/api/rules/glossary${query}`);
  }
}
