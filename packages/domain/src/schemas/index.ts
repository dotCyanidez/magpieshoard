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

export const itemCategorySchema = z.enum(['weapon', 'armor', 'shield', 'gear', 'pack', 'tool']);

export const armorTypeSchema = z.enum(['light', 'medium', 'heavy', 'shield']);

export const alignmentCodeSchema = z.enum(['LG', 'NG', 'CG', 'LN', 'TN', 'CN', 'LE', 'NE', 'CE']);

export const abilityScoreInputSchema = z.object({
  ability: abilityKeySchema,
  baseScore: z.number().int().min(8).max(15),
  bonus: z.number().int().min(0).max(2).default(0),
  otherModifier: z.number().int().min(-10).max(10).default(0),
  overrideScore: z.number().int().min(1).max(30).nullable().default(null),
});

export const manualAbilityScoreInputSchema = z.object({
  ability: abilityKeySchema,
  baseScore: z.number().int().min(3).max(18),
  bonus: z.number().int().min(0).max(2).default(0),
  otherModifier: z.number().int().min(-10).max(10).default(0),
  overrideScore: z.number().int().min(1).max(30).nullable().default(null),
});

export const abilityScoreEntrySchema = z.object({
  base: z.number().int().min(3).max(18),
  bonus: z.number().int().min(0).max(2).default(0),
  otherModifier: z.number().int().min(-10).max(10).default(0),
  overrideScore: z.number().int().min(1).max(30).nullable().default(null),
});

export const abilityScoresMapSchema = z.object({
  STR: abilityScoreEntrySchema,
  DEX: abilityScoreEntrySchema,
  CON: abilityScoreEntrySchema,
  INT: abilityScoreEntrySchema,
  WIS: abilityScoreEntrySchema,
  CHA: abilityScoreEntrySchema,
});

export const characterBioSchema = z.object({
  useAlignment: z.boolean().default(false),
  alignmentIndex: alignmentCodeSchema.nullable().default(null),
  hair: z.string().max(60).nullable().default(null),
  skin: z.string().max(60).nullable().default(null),
  eyes: z.string().max(60).nullable().default(null),
  height: z.string().max(60).nullable().default(null),
  age: z.string().max(60).nullable().default(null),
  gender: z.string().max(60).nullable().default(null),
  backstory: z.string().max(5000).nullable().default(null),
});

export const storySchema = z.object({
  useAlignment: z.boolean().default(false),
  alignment: alignmentCodeSchema.nullable().default(null),
  hair: z.string().max(60).default(''),
  skin: z.string().max(60).default(''),
  eyes: z.string().max(60).default(''),
  height: z.string().max(60).default(''),
  age: z.string().max(60).default(''),
  gender: z.string().max(60).default(''),
  backstory: z.string().max(5000).default(''),
});

export const equipmentEntrySchema = z.object({
  itemId: z.string().min(1).max(64),
  name: z.string().min(1).max(100),
  quantity: z.number().int().min(1),
  equipped: z.boolean(),
  category: itemCategorySchema,
  weightLb: z.number().min(0),
  damage: z.string().max(40).nullable().optional(),
  acBase: z.number().int().min(0).max(30).nullable().optional(),
  armorType: armorTypeSchema.nullable().optional(),
  maxDexBonus: z.number().int().min(0).max(10).nullable().optional(),
  mastery: z.string().max(40).nullable().optional(),
  tooltip: z.string().max(500).optional(),
});

export const MAX_CURRENCY_AMOUNT = 2_147_483_647;

export const currencySchema = z.object({
  pp: z.number().int().min(0).max(MAX_CURRENCY_AMOUNT),
  gp: z.number().int().min(0).max(MAX_CURRENCY_AMOUNT),
  sp: z.number().int().min(0).max(MAX_CURRENCY_AMOUNT),
  cp: z.number().int().min(0).max(MAX_CURRENCY_AMOUNT),
});

export const proficiencyLevelSchema = z.enum(['none', 'half', 'proficient', 'expertise']);

export const skillKeySchema = z.enum([
  'acrobatics',
  'animal_handling',
  'arcana',
  'athletics',
  'deception',
  'history',
  'insight',
  'intimidation',
  'investigation',
  'medicine',
  'nature',
  'perception',
  'performance',
  'persuasion',
  'religion',
  'sleight_of_hand',
  'stealth',
  'survival',
]);

const savingThrowOverrideValueSchema = z.union([z.boolean(), proficiencyLevelSchema]);

export const savingThrowOverridesSchema = z.object({
  STR: savingThrowOverrideValueSchema.optional(),
  DEX: savingThrowOverrideValueSchema.optional(),
  CON: savingThrowOverrideValueSchema.optional(),
  INT: savingThrowOverrideValueSchema.optional(),
  WIS: savingThrowOverrideValueSchema.optional(),
  CHA: savingThrowOverrideValueSchema.optional(),
});

export const skillProficiencyOverridesSchema = z.partialRecord(
  skillKeySchema,
  proficiencyLevelSchema,
);

export const characterChoicesSchema = z.object({
  speciesChoices: z.record(z.string(), z.array(z.string())).default({}),
  classChoices: z.record(z.string(), z.array(z.string())).default({}),
  backgroundChoices: z.record(z.string(), z.array(z.string())).default({}),
  subclassId: z.string().max(64).nullable().optional().default(null),
});

export const characterSpellsSchema = z.object({
  knownSpellIds: z.array(z.string()).default([]),
  preparedSpellIds: z.array(z.string()).default([]),
});

export const characterCreatureSchema = z.object({
  monsterId: z.string().min(1).max(64),
  name: z.string().min(1).max(100),
  role: z.enum(['wildshape', 'familiar', 'companion']),
  size: z.string().min(1).max(32),
  creatureType: z.string().min(1).max(48),
  armorClass: z.number().int().min(1),
  hitPoints: z.number().int().min(1),
  speed: z.string().min(1).max(64),
  challengeRating: z.string().min(1).max(16),
  isFavorite: z.boolean().default(false),
  summary: z.string().max(500).optional(),
  actions: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        description: z.string().min(1).max(1000),
      }),
    )
    .optional(),
});

export const characterLiveStateSchema = z.object({
  currentHp: z.number().int().min(0),
  tempHp: z.number().int().min(0).default(0),
  expendedHitDice: z.number().int().min(0).max(20).default(0),
  deathSaveSuccesses: z.number().int().min(0).max(3).default(0),
  deathSaveFailures: z.number().int().min(0).max(3).default(0),
  pp: z.number().int().min(0).max(MAX_CURRENCY_AMOUNT).default(0),
  gp: z.number().int().min(0).max(MAX_CURRENCY_AMOUNT).default(0),
  sp: z.number().int().min(0).max(MAX_CURRENCY_AMOUNT).default(0),
  cp: z.number().int().min(0).max(MAX_CURRENCY_AMOUNT).default(0),
});

export const partialLiveStateSchema = z.object({
  currentHp: z.number().int().min(0).optional(),
  tempHp: z.number().int().min(0).optional(),
  expendedHitDice: z.number().int().min(0).max(20).optional(),
  deathSaves: z
    .object({
      successes: z.number().int().min(0).max(3).optional(),
      failures: z.number().int().min(0).max(3).optional(),
    })
    .optional(),
  expendedSpellSlots: z.record(z.string(), z.number().int().min(0)).optional(),
  expendedFeatures: z.record(z.string(), z.number().int().min(0)).optional(),
  savingThrowProficiencyOverrides: savingThrowOverridesSchema.optional(),
  skillProficiencyOverrides: skillProficiencyOverridesSchema.optional(),
  currency: currencySchema.optional(),
  creatureFavorites: z.record(z.string(), z.boolean()).optional(),
});

export const patchLiveStateRequestSchema = z.object({
  level: z.number().int().min(1).max(20).optional(),
  liveState: partialLiveStateSchema.optional(),
  equipment: z.array(equipmentEntrySchema).optional(),
  spells: z
    .object({
      knownSpellIds: z.array(z.string()).optional(),
      preparedSpellIds: z.array(z.string()).optional(),
    })
    .optional(),
});

export const restRequestSchema = z.object({
  restType: z.enum(['short', 'long']),
  hitDiceSpent: z.number().int().min(0).max(20).optional(),
  hitDiceHealed: z.number().int().min(0).optional(),
});

export const hpCalculationModeSchema = z.enum(['fixed', 'rolled']);

export const hpRollsMapSchema = z.record(
  z.string().regex(/^(?:[2-9]|1[0-9]|20)$/, 'HP roll keys must be character levels 2 through 20'),
  z.number().int().min(1).max(12),
);

export const createCharacterRequestSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    speciesId: z.string().min(1).max(64),
    classId: z.string().min(1).max(64),
    level: z.number().int().min(1).max(20),
    backgroundId: z.string().min(1).max(64),
    campaignId: z.string().uuid().nullable().optional(),
    abilityMode: z.enum(['standard', 'point-buy', 'manual']).optional(),
    hpMode: hpCalculationModeSchema.optional().default('fixed'),
    hpRolls: hpRollsMapSchema.optional().default({}),
    choices: characterChoicesSchema,
    abilityScores: abilityScoresMapSchema,
    story: storySchema,
    equipment: z.array(equipmentEntrySchema).default([]),
    spells: characterSpellsSchema,
    currency: currencySchema.optional(),
    creatures: z.array(characterCreatureSchema).optional(),
  })
  .superRefine((data, ctx) => {
    const entries = Object.entries(data.abilityScores);
    const totalBonus = entries.reduce((sum, [, entry]) => sum + entry.bonus, 0);
    if (totalBonus > 3) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['abilityScores'],
        message: `Background ability bonuses cannot exceed +3 total (received +${totalBonus}).`,
      });
    }
    if (data.abilityMode !== 'manual') {
      for (const [key, entry] of entries) {
        if (entry.base < 8 || entry.base > 15) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['abilityScores', key, 'base'],
            message: `${key} base score must be between 8 and 15 unless abilityMode is "manual".`,
          });
        }
      }
    }
  });

export const createCharacterSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    level: z.number().int().min(1).max(20).default(1),
    speciesIndex: z.string().min(1).max(64),
    subspeciesIndex: z.string().max(64).nullable().default(null),
    classIndex: z.string().min(1).max(64),
    subclassIndex: z.string().max(64).nullable().default(null),
    backgroundIndex: z.string().min(1).max(64),
    campaignId: z.string().uuid().nullable().optional(),
    abilityMode: z.enum(['standard', 'point-buy', 'manual']).default('point-buy'),
    hpMode: hpCalculationModeSchema.optional().default('fixed'),
    hpRolls: hpRollsMapSchema.optional().default({}),
    bio: characterBioSchema.prefault({}),
    abilityScores: z.array(manualAbilityScoreInputSchema).length(6),
    choices: characterChoicesSchema.optional(),
    spells: characterSpellsSchema.optional(),
    equipment: z.array(equipmentEntrySchema).optional(),
    currency: currencySchema.optional(),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    let totalBonus = 0;
    data.abilityScores.forEach((entry, idx) => {
      if (seen.has(entry.ability)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['abilityScores', idx, 'ability'],
          message: `Duplicate ability key "${entry.ability}".`,
        });
      }
      seen.add(entry.ability);
      totalBonus += entry.bonus;
      if (data.abilityMode !== 'manual' && (entry.baseScore < 8 || entry.baseScore > 15)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['abilityScores', idx, 'baseScore'],
          message: `${entry.ability} baseScore must be between 8 and 15 in ${data.abilityMode} mode.`,
        });
      }
    });
    if (totalBonus > 3) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['abilityScores'],
        message: `Background ability bonuses cannot exceed +3 total (received +${totalBonus}).`,
      });
    }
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

export const campaignMemberRoleSchema = z.enum(['dm', 'player']);
export const attendanceStatusSchema = z.enum(['present', 'not_present', 'sick_event']);

export const createCampaignSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(2000).optional().default(''),
  sharedHomebrewEnabled: z.boolean(),
  attendanceEnabled: z.boolean(),
  allowPlayersViewSheets: z.boolean(),
});

export const updateCampaignSchema = createCampaignSchema;

export const assignCampaignCharacterSchema = z.object({
  characterId: z.string().uuid(),
});

export const createCampaignNoteSchema = z.object({
  title: z.string().trim().min(1).max(140),
  content: z.string().trim().max(10000).default(''),
  isPrivate: z.boolean().default(false),
});

export const updateCampaignNoteSchema = createCampaignNoteSchema;

export const createAttendanceSessionSchema = z.object({
  sessionDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'sessionDate must be YYYY-MM-DD')
    .optional(),
  entries: z
    .array(
      z.object({
        userId: z.string().uuid(),
        status: attendanceStatusSchema,
      }),
    )
    .min(1, 'At least one attendance entry is required'),
});
