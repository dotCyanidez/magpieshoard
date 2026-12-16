import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  BackgroundDto,
  CharacterCreatureDto,
  ClassDto,
  FeatDto,
  GlossaryCategory,
  GlossaryEntryDto,
  ItemCategory,
  ItemDto,
  RulesReferenceDto,
  SpeciesDto,
  SpellDto,
} from '@magpies-hoard/domain';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface SpellFilter {
  classId?: string;
  level?: number;
}

export interface ItemFilter {
  category?: ItemCategory;
}

export interface GlossaryFilter {
  category?: GlossaryCategory;
}

export interface IRulesRepository {
  findSpecies(): Promise<SpeciesDto[]>;
  findClasses(): Promise<ClassDto[]>;
  findSpells(filter?: SpellFilter): Promise<SpellDto[]>;
  findBackgrounds(): Promise<BackgroundDto[]>;
  findItems(categoryOrFilter?: ItemCategory | ItemFilter): Promise<ItemDto[]>;
  findMonsters(): Promise<CharacterCreatureDto[]>;
  findFeats(): Promise<FeatDto[]>;
  findGlossary(filter?: GlossaryFilter): Promise<GlossaryEntryDto[]>;
  findRulesReference(): Promise<RulesReferenceDto>;
}

export class JsonRulesRepository implements IRulesRepository {
  private speciesCache: SpeciesDto[] | null = null;
  private classesCache: ClassDto[] | null = null;
  private spellsCache: SpellDto[] | null = null;
  private backgroundsCache: BackgroundDto[] | null = null;
  private itemsCache: ItemDto[] | null = null;
  private monstersCache: CharacterCreatureDto[] | null = null;
  private featsCache: FeatDto[] | null = null;
  private glossaryCache: GlossaryEntryDto[] | null = null;
  private rulesReferenceCache: RulesReferenceDto | null = null;

  public async findSpecies(): Promise<SpeciesDto[]> {
    this.speciesCache ??= this.loadJson<SpeciesDto[]>('species.json');
    return this.speciesCache;
  }

  public async findClasses(): Promise<ClassDto[]> {
    this.classesCache ??= this.loadJson<ClassDto[]>('classes.json');
    return this.classesCache;
  }

  public async findSpells(filter: SpellFilter = {}): Promise<SpellDto[]> {
    this.spellsCache ??= this.loadJson<SpellDto[]>('spells.json');
    return this.spellsCache.filter((spell) => {
      if (filter.classId && !spell.classIds.includes(filter.classId)) return false;
      if (filter.level !== undefined && spell.level !== filter.level) return false;
      return true;
    });
  }

  public async findBackgrounds(): Promise<BackgroundDto[]> {
    this.backgroundsCache ??= this.loadJson<BackgroundDto[]>('backgrounds.json');
    return this.backgroundsCache;
  }

  public async findItems(categoryOrFilter?: ItemCategory | ItemFilter): Promise<ItemDto[]> {
    this.itemsCache ??= this.loadJson<ItemDto[]>('items.json');
    const category =
      typeof categoryOrFilter === 'string' ? categoryOrFilter : categoryOrFilter?.category;
    if (!category) return this.itemsCache;
    return this.itemsCache.filter((item) => item.category === category);
  }

  public async findMonsters(): Promise<CharacterCreatureDto[]> {
    this.monstersCache ??= this.loadJson<CharacterCreatureDto[]>('monsters.json');
    return this.monstersCache;
  }

  public async findFeats(): Promise<FeatDto[]> {
    this.featsCache ??= this.loadJson<FeatDto[]>('feats.json');
    return this.featsCache;
  }

  public async findGlossary(filter: GlossaryFilter = {}): Promise<GlossaryEntryDto[]> {
    this.glossaryCache ??= this.loadJson<GlossaryEntryDto[]>('glossary.json');
    if (!filter.category) return this.glossaryCache;
    return this.glossaryCache.filter((entry) => entry.category === filter.category);
  }

  public async findRulesReference(): Promise<RulesReferenceDto> {
    this.rulesReferenceCache ??= this.loadJson<RulesReferenceDto>('rulesReference.json');
    return this.rulesReferenceCache;
  }

  private loadJson<T>(filename: string): T {
    const candidates = [
      path.resolve(__dirname, '../db/seed', filename),
      path.resolve(process.cwd(), 'apps/backend/src/db/seed', filename),
      path.resolve(process.cwd(), 'src/db/seed', filename),
    ];

    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        return JSON.parse(fs.readFileSync(candidate, 'utf-8')) as T;
      }
    }
    throw new Error(`Rules seed file not found: ${filename}`);
  }
}
