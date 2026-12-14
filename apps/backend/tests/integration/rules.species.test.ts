import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';

const EXPECTED_SRD_52_SPECIES = [
  'Human',
  'Elf',
  'Orc',
  'Dwarf',
  'Tiefling',
  'Dragonborn',
  'Gnome',
  'Goliath',
  'Halfling',
] as const;

interface RulesFeatureDto {
  id: string;
  name: string;
  summary: string;
  description: string;
  levelRequired?: number;
  recharge?: 'short_rest' | 'long_rest' | null;
  maxUses?: number | null;
}

interface RulesChoiceOptionDto {
  id: string;
  label: string;
  tooltip: string;
}

interface RulesChoiceGroupDto {
  id: string;
  label: string;
  count: number;
  options: RulesChoiceOptionDto[];
}

interface SpeciesDto {
  id: string;
  name: string;
  source: string;
  speedFt: number;
  size: string;
  lore: string;
  artworkKey?: string | null;
  features: RulesFeatureDto[];
  choices: RulesChoiceGroupDto[];
}

describe('MH-101 — GET /api/rules/species (SRD 5.2 Species Catalog)', () => {
  const app = createApp();

  it('returns 200 with all 9 official SRD 5.2 species and excludes non-SRD Aasimar', async () => {
    const res = await request(app).get('/api/rules/species');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);

    const speciesList = res.body as SpeciesDto[];
    expect(speciesList.length).toBeGreaterThanOrEqual(EXPECTED_SRD_52_SPECIES.length);

    const names = speciesList.map((s) => s.name);
    for (const expectedName of EXPECTED_SRD_52_SPECIES) {
      expect(names).toContain(expectedName);
    }

    const lowerNames = names.map((n) => n.toLowerCase());
    const lowerIds = speciesList.map((s) => s.id.toLowerCase());
    expect(lowerNames).not.toContain('aasimar');
    expect(lowerIds).not.toContain('aasimar');
  });

  it('returns every species conforming strictly to the OpenAPI SpeciesDto schema', async () => {
    const res = await request(app).get('/api/rules/species');

    expect(res.status).toBe(200);
    const speciesList = res.body as SpeciesDto[];
    expect(speciesList.length).toBeGreaterThan(0);

    for (const species of speciesList) {
      expect(typeof species.id).toBe('string');
      expect(species.id.length).toBeGreaterThan(0);

      expect(typeof species.name).toBe('string');
      expect(species.name.length).toBeGreaterThan(0);

      expect(species.source).toBe('srd-2024');

      expect(typeof species.speedFt).toBe('number');
      expect(Number.isInteger(species.speedFt)).toBe(true);
      expect(species.speedFt).toBeGreaterThanOrEqual(5);

      expect(typeof species.size).toBe('string');
      expect(species.size.length).toBeGreaterThan(0);

      expect(typeof species.lore).toBe('string');
      expect(species.lore.length).toBeGreaterThan(0);

      expect(Array.isArray(species.features)).toBe(true);
      for (const feature of species.features) {
        expect(typeof feature.id).toBe('string');
        expect(feature.id.length).toBeGreaterThan(0);
        expect(typeof feature.name).toBe('string');
        expect(feature.name.length).toBeGreaterThan(0);
        expect(typeof feature.summary).toBe('string');
        expect(feature.summary.length).toBeGreaterThan(0);
        expect(typeof feature.description).toBe('string');
        expect(feature.description.length).toBeGreaterThan(0);
      }

      expect(Array.isArray(species.choices)).toBe(true);
      for (const choiceGroup of species.choices) {
        expect(typeof choiceGroup.id).toBe('string');
        expect(choiceGroup.id.length).toBeGreaterThan(0);
        expect(typeof choiceGroup.label).toBe('string');
        expect(choiceGroup.label.length).toBeGreaterThan(0);
        expect(typeof choiceGroup.count).toBe('number');
        expect(Number.isInteger(choiceGroup.count)).toBe(true);
        expect(choiceGroup.count).toBeGreaterThanOrEqual(1);
        expect(Array.isArray(choiceGroup.options)).toBe(true);
        expect(choiceGroup.options.length).toBeGreaterThan(0);

        for (const option of choiceGroup.options) {
          expect(typeof option.id).toBe('string');
          expect(option.id.length).toBeGreaterThan(0);
          expect(typeof option.label).toBe('string');
          expect(option.label.length).toBeGreaterThan(0);
          expect(typeof option.tooltip).toBe('string');
          expect(option.tooltip.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('includes Human with 30 ft speed, at least one feature, and at least one choice group with beginner tooltips', async () => {
    const res = await request(app).get('/api/rules/species');

    expect(res.status).toBe(200);
    const speciesList = res.body as SpeciesDto[];
    const human = speciesList.find((s) => s.id === 'human');

    expect(human).toBeDefined();
    expect(human!.name).toBe('Human');
    expect(human!.source).toBe('srd-2024');
    expect(human!.speedFt).toBe(30);
    expect(human!.features.length).toBeGreaterThanOrEqual(1);
    expect(human!.choices.length).toBeGreaterThanOrEqual(1);

    for (const group of human!.choices) {
      expect(group.options.length).toBeGreaterThan(0);
      for (const option of group.options) {
        expect(option.tooltip.trim().length).toBeGreaterThan(0);
      }
    }
  });
});
