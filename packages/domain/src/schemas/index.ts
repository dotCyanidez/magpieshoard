import { z } from 'zod';

export const abilityKeySchema = z.enum(['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA']);

export const ruleSourceSchema = z.enum(['srd-2024', 'homebrew']);

export const homebrewTypeSchema = z.enum([
  'species',
  'class',
  'subclass',
  'background',
  'item',
  'feat',
]);

export const abilityScoreInputSchema = z.object({
  ability: abilityKeySchema,
  baseScore: z.number().int().min(8).max(15),
  bonus: z.number().int().min(0).max(2).default(0),
  otherModifier: z.number().int().min(-10).max(10).default(0),
  overrideScore: z.number().int().min(1).max(30).nullable().default(null),
});

export const characterBioSchema = z.object({
  useAlignment: z.boolean().default(false),
  alignmentIndex: z.string().max(40).nullable().default(null),
  hair: z.string().max(60).nullable().default(null),
  skin: z.string().max(60).nullable().default(null),
  eyes: z.string().max(60).nullable().default(null),
  height: z.string().max(60).nullable().default(null),
  age: z.string().max(60).nullable().default(null),
  gender: z.string().max(60).nullable().default(null),
  backstory: z.string().max(5000).nullable().default(null),
});

export const characterLiveStateSchema = z.object({
  currentHp: z.number().int().min(0),
  tempHp: z.number().int().min(0).default(0),
  expendedHitDice: z.number().int().min(0).max(20).default(0),
  deathSaveSuccesses: z.number().int().min(0).max(3).default(0),
  deathSaveFailures: z.number().int().min(0).max(3).default(0),
  gp: z.number().int().min(0).default(0),
  sp: z.number().int().min(0).default(0),
  cp: z.number().int().min(0).default(0),
});

export const createCharacterSchema = z.object({
  name: z.string().trim().min(1).max(80),
  level: z.number().int().min(1).max(20).default(1),
  speciesIndex: z.string().min(1).max(64),
  subspeciesIndex: z.string().max(64).nullable().default(null),
  classIndex: z.string().min(1).max(64),
  subclassIndex: z.string().max(64).nullable().default(null),
  backgroundIndex: z.string().min(1).max(64),
  bio: characterBioSchema.prefault({}),
  abilityScores: z.array(abilityScoreInputSchema).length(6),
});

export const registerUserSchema = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(128),
});

export const loginUserSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(128),
});

export const createHomebrewSchema = z.object({
  type: homebrewTypeSchema,
  name: z.string().trim().min(1).max(80),
  shortDescription: z.string().trim().max(240).optional(),
  description: z.string().trim().min(1).max(5000),
  templateSourceId: z.string().trim().max(64).nullable().optional(),
  payload: z.record(z.string(), z.unknown()),
});
