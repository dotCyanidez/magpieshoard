# Magpies Hoard

**Magpies Hoard** is a D&D 5e (2024 rules / SRD 5.2) Character Creator, Live Character Sheet, and Homebrew Forge web application designed exclusively for tabletop players rolling real physical dice at the table (no digital dice roller).

## Architecture

- **`packages/domain`**: Pure TypeScript D&D 5e (2024) rules engine (Point Buy, ability modifiers, proficiency bonus, saving throws, 18 skills, passive senses, Max HP, Armor Class, weapon actions, spell slots, Short/Long Rest recovery) and Zod validation schemas.
- **`apps/backend`**: 3-layer Express REST API (`controllers/` → `services/` → `repositories/`) with Swagger UI at `/api/docs`, Google OAuth 2.0 (+ PKCE) & email/password authentication, and strict 3NF PostgreSQL 16 Drizzle schema.
- **`apps/frontend`**: 3-layer MVVM React + Vite + TypeScript SPA (`views/` → `viewmodels/` → `models/`) styled with the V8 **Hoard Dark Gold** design system (`1280×840` desktop-first reference layout).

## Quick Start (Docker Compose)

```bash
docker compose up --build
```

- Frontend SPA: `http://localhost:5173`
- Backend API: `http://localhost:3001/api/health`
- Swagger UI: `http://localhost:3001/api/docs`

## Quality Assurance Commands

```bash
npm run build
npm run typecheck
npm run lint
npm run format:check
npm run test:unit
npm run test:coverage
npm run test:integration
npm run test:e2e
```

## Legal Attribution (SRD 5.2 — CC-BY-4.0)

This work includes material from the System Reference Document 5.2 ("SRD 5.2") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International License.
