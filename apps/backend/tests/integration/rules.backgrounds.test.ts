import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';

const EXPECTED_SRD_52_BACKGROUNDS = ['Acolyte', 'Criminal', 'Sage', 'Soldier'] as const;
const VALID_ABILITIES = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'] as const;

interface RulesFeatureDto {
  id: string;
  name: string;
  summary: string;
  description: string;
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

interface BackgroundDto {
  id: string;
  name: string;
  source: string;
  originFeatName: string;
  originLore: string;
  features: RulesFeatureDto[];
  abilityBonusOptions: string[];
  skillProficiencies: string[];
  choices: RulesChoiceGroupDto[];
}

describe('MH-103 — GET /api/rules/backgrounds (SRD 5.2 Backgrounds Catalog)', () => {
  const app = createApp();

  it('returns 200 with all 4 official SRD 5.2 backgrounds', async () => {
    const res = await request(app).get('/api/rules/backgrounds');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);

    const backgrounds = res.body as BackgroundDto[];
    expect(backgrounds.length).toBeGreaterThanOrEqual(EXPECTED_SRD_52_BACKGROUNDS.length);

    const names = backgrounds.map((b) => b.name);
    for (const expectedName of EXPECTED_SRD_52_BACKGROUNDS) {
      expect(names).toContain(expectedName);
    }
  });

  it('returns every background conforming strictly to the OpenAPI BackgroundDto schema', async () => {
    const res = await request(app).get('/api/rules/backgrounds');

    expect(res.status).toBe(200);
    const backgrounds = res.body as BackgroundDto[];
    expect(backgrounds.length).toBeGreaterThan(0);

    for (const bg of backgrounds) {
      expect(typeof bg.id).toBe('string');
      expect(bg.id.length).toBeGreaterThan(0);

      expect(typeof bg.name).toBe('string');
      expect(bg.name.length).toBeGreaterThan(0);

      expect(bg.source).toBe('srd-2024');

      expect(typeof bg.originFeatName).toBe('string');
      expect(bg.originFeatName.length).toBeGreaterThan(0);

      expect(typeof bg.originLore).toBe('string');
      expect(bg.originLore.length).toBeGreaterThan(0);

      expect(Array.isArray(bg.features)).toBe(true);
      expect(bg.features.length).toBeGreaterThan(0);
      for (const feature of bg.features) {
        expect(typeof feature.id).toBe('string');
        expect(feature.id.length).toBeGreaterThan(0);
        expect(typeof feature.name).toBe('string');
        expect(feature.name.length).toBeGreaterThan(0);
        expect(typeof feature.summary).toBe('string');
        expect(feature.summary.length).toBeGreaterThan(0);
        expect(typeof feature.description).toBe('string');
        expect(feature.description.length).toBeGreaterThan(0);
      }

      expect(Array.isArray(bg.abilityBonusOptions)).toBe(true);
      expect(bg.abilityBonusOptions.length).toBeGreaterThan(0);
      for (const ability of bg.abilityBonusOptions) {
        expect(VALID_ABILITIES).toContain(ability);
      }

      expect(Array.isArray(bg.skillProficiencies)).toBe(true);
      expect(bg.skillProficiencies.length).toBeGreaterThan(0);
      for (const skill of bg.skillProficiencies) {
        expect(typeof skill).toBe('string');
        expect(skill.length).toBeGreaterThan(0);
      }

      expect(Array.isArray(bg.choices)).toBe(true);
      for (const group of bg.choices) {
        expect(typeof group.id).toBe('string');
        expect(group.id.length).toBeGreaterThan(0);
        expect(typeof group.label).toBe('string');
        expect(group.label.length).toBeGreaterThan(0);
        expect(Number.isInteger(group.count)).toBe(true);
        expect(group.count).toBeGreaterThanOrEqual(1);
        expect(Array.isArray(group.options)).toBe(true);
        expect(group.options.length).toBeGreaterThan(0);
        for (const option of group.options) {
          expect(typeof option.id).toBe('string');
          expect(typeof option.label).toBe('string');
          expect(typeof option.tooltip).toBe('string');
          expect(option.tooltip.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('defines Soldier with Savage Attacker origin feat and Athletics + Intimidation skill proficiencies', async () => {
    const res = await request(app).get('/api/rules/backgrounds');

    expect(res.status).toBe(200);
    const backgrounds = res.body as BackgroundDto[];

    const soldier = backgrounds.find((b) => b.id === 'soldier');
    expect(soldier).toBeDefined();
    expect(soldier!.originFeatName).toBe('Savage Attacker');
    expect(soldier!.skillProficiencies).toEqual(
      expect.arrayContaining(['Athletics', 'Intimidation']),
    );
  });
});
