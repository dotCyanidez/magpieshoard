import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';

const EXPECTED_SRD_52_CLASSES = [
  'Barbarian',
  'Bard',
  'Cleric',
  'Druid',
  'Fighter',
  'Monk',
  'Paladin',
  'Ranger',
  'Rogue',
  'Sorcerer',
  'Warlock',
  'Wizard',
] as const;

const VALID_ABILITIES = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'] as const;
const VALID_HIT_DICE = [6, 8, 10, 12] as const;
const VALID_RECOVERY = ['long_rest', 'short_rest', 'none'] as const;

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

interface SubclassDto {
  id: string;
  name: string;
  unlockLevel: number;
  summary: string;
  features: RulesFeatureDto[];
}

interface ClassDto {
  id: string;
  name: string;
  source: string;
  hitDie: number;
  keyStats: string[];
  savingThrowProficiencies: string[];
  spellcastingAbility?: string | null;
  spellSlotRecovery: string;
  unarmoredDefenseAbility?: string | null;
  lore: string;
  artworkKey?: string | null;
  features: RulesFeatureDto[];
  subclasses: SubclassDto[];
  choices: RulesChoiceGroupDto[];
}

describe('MH-102 — GET /api/rules/classes (SRD 5.2 Classes Catalog)', () => {
  const app = createApp();

  it('returns 200 with all 12 official SRD 5.2 classes', async () => {
    const res = await request(app).get('/api/rules/classes');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);

    const classes = res.body as ClassDto[];
    expect(classes.length).toBeGreaterThanOrEqual(EXPECTED_SRD_52_CLASSES.length);

    const names = classes.map((c) => c.name);
    for (const expectedName of EXPECTED_SRD_52_CLASSES) {
      expect(names).toContain(expectedName);
    }
  });

  it('returns every class conforming strictly to the OpenAPI ClassDto schema with at least 1 SRD subclass each', async () => {
    const res = await request(app).get('/api/rules/classes');

    expect(res.status).toBe(200);
    const classes = res.body as ClassDto[];
    expect(classes.length).toBeGreaterThan(0);

    for (const cls of classes) {
      expect(typeof cls.id).toBe('string');
      expect(cls.id.length).toBeGreaterThan(0);

      expect(typeof cls.name).toBe('string');
      expect(cls.name.length).toBeGreaterThan(0);

      expect(cls.source).toBe('srd-2024');

      expect(VALID_HIT_DICE).toContain(cls.hitDie);

      expect(Array.isArray(cls.keyStats)).toBe(true);
      expect(cls.keyStats.length).toBeGreaterThan(0);
      for (const stat of cls.keyStats) {
        expect(VALID_ABILITIES).toContain(stat);
      }

      expect(Array.isArray(cls.savingThrowProficiencies)).toBe(true);
      expect(cls.savingThrowProficiencies.length).toBeGreaterThanOrEqual(2);
      for (const save of cls.savingThrowProficiencies) {
        expect(VALID_ABILITIES).toContain(save);
      }

      expect(VALID_RECOVERY).toContain(cls.spellSlotRecovery);

      expect(typeof cls.lore).toBe('string');
      expect(cls.lore.length).toBeGreaterThan(0);

      expect(Array.isArray(cls.features)).toBe(true);
      expect(cls.features.length).toBeGreaterThan(0);
      for (const feature of cls.features) {
        expect(typeof feature.id).toBe('string');
        expect(feature.id.length).toBeGreaterThan(0);
        expect(typeof feature.name).toBe('string');
        expect(feature.name.length).toBeGreaterThan(0);
        expect(typeof feature.summary).toBe('string');
        expect(feature.summary.length).toBeGreaterThan(0);
        expect(typeof feature.description).toBe('string');
        expect(feature.description.length).toBeGreaterThan(0);
      }

      expect(Array.isArray(cls.subclasses)).toBe(true);
      expect(cls.subclasses.length).toBeGreaterThanOrEqual(1);
      for (const subclass of cls.subclasses) {
        expect(typeof subclass.id).toBe('string');
        expect(subclass.id.length).toBeGreaterThan(0);
        expect(typeof subclass.name).toBe('string');
        expect(subclass.name.length).toBeGreaterThan(0);
        expect(Number.isInteger(subclass.unlockLevel)).toBe(true);
        expect(subclass.unlockLevel).toBeGreaterThanOrEqual(1);
        expect(typeof subclass.summary).toBe('string');
        expect(subclass.summary.length).toBeGreaterThan(0);
        expect(Array.isArray(subclass.features)).toBe(true);
      }

      expect(Array.isArray(cls.choices)).toBe(true);
      for (const group of cls.choices) {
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

  it('defines Paladin with hitDie 10 and STR/CON/CHA keyStats, and Warlock with short_rest spellSlotRecovery', async () => {
    const res = await request(app).get('/api/rules/classes');

    expect(res.status).toBe(200);
    const classes = res.body as ClassDto[];

    const paladin = classes.find((c) => c.id === 'paladin');
    expect(paladin).toBeDefined();
    expect(paladin!.hitDie).toBe(10);
    expect(paladin!.keyStats).toEqual(expect.arrayContaining(['STR', 'CON', 'CHA']));

    const warlock = classes.find((c) => c.id === 'warlock');
    expect(warlock).toBeDefined();
    expect(warlock!.spellSlotRecovery).toBe('short_rest');
  });
});
