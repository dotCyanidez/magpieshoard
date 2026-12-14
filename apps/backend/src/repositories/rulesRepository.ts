import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  BackgroundDto,
  ClassDto,
  ItemCategory,
  ItemDto,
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

export interface IRulesRepository {
  findSpecies(): Promise<SpeciesDto[]>;
  findClasses(): Promise<ClassDto[]>;
  findSpells(filter?: SpellFilter): Promise<SpellDto[]>;
  findBackgrounds(): Promise<BackgroundDto[]>;
  findItems(filter?: ItemFilter): Promise<ItemDto[]>;
}

export class JsonRulesRepository implements IRulesRepository {
  private speciesCache: SpeciesDto[] | null = null;
  private classesCache: ClassDto[] | null = null;
  // shortcut: starter SRD 5.2 spell subset, expand to full ~339 SRD spells in MH-501
  private spellsCache: SpellDto[] | null = null;
  private backgroundsCache: BackgroundDto[] | null = null;
  private itemsCache: ItemDto[] | null = null;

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

  public async findItems(filter: ItemFilter = {}): Promise<ItemDto[]> {
    this.itemsCache ??= this.loadJson<ItemDto[]>('items.json');
    if (!filter.category) return this.itemsCache;
    return this.itemsCache.filter((item) => item.category === filter.category);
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
