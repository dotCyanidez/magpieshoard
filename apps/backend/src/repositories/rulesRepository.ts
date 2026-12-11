import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { SpeciesDto } from '@magpies-hoard/domain';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface IRulesRepository {
  findSpecies(): Promise<SpeciesDto[]>;
}

export class JsonRulesRepository implements IRulesRepository {
  private speciesCache: SpeciesDto[] | null = null;

  public async findSpecies(): Promise<SpeciesDto[]> {
    if (!this.speciesCache) {
      const seedPath = this.resolveSeedFile('species.json');
      const raw = fs.readFileSync(seedPath, 'utf-8');
      this.speciesCache = JSON.parse(raw) as SpeciesDto[];
    }
    return this.speciesCache;
  }

  private resolveSeedFile(filename: string): string {
    const candidates = [
      path.resolve(__dirname, '../db/seed', filename),
      path.resolve(process.cwd(), 'apps/backend/src/db/seed', filename),
      path.resolve(process.cwd(), 'src/db/seed', filename),
    ];

    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }
    throw new Error(`Rules seed file not found: ${filename}`);
  }
}
