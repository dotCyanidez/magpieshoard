import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Express } from 'express';
import swaggerUi from 'swagger-ui-express';
import { parse } from 'yaml';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function resolveOpenApiPath(): string {
  const candidates = [
    path.resolve(process.cwd(), 'specs/001-magpies-hoard/contracts/openapi.yaml'),
    path.resolve(__dirname, '../../../../specs/001-magpies-hoard/contracts/openapi.yaml'),
    path.resolve(__dirname, '../../../../../specs/001-magpies-hoard/contracts/openapi.yaml'),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error(`OpenAPI contract not found. Checked: ${candidates.join(', ')}`);
}

export function mountSwaggerUi(app: Express): void {
  const specPath = resolveOpenApiPath();
  const rawYaml = fs.readFileSync(specPath, 'utf-8');
  const openApiDoc = parse(rawYaml) as Record<string, unknown>;

  app.get('/api/docs.json', (_req, res) => {
    res.json(openApiDoc);
  });

  app.get('/api/openapi.json', (_req, res) => {
    res.json(openApiDoc);
  });

  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDoc));
}
