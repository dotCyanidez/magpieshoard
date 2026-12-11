import { describe, expect, it } from 'vitest';
import {
  abilityScoreInputSchema,
  characterBioSchema,
  createCharacterSchema,
} from '../src/schemas/index.js';

describe('Domain Schemas — Core Constraints', () => {
  it('defaults useAlignment to false per Figma V8 rule', () => {
    const bio = characterBioSchema.parse({});
    expect(bio.useAlignment).toBe(false);
  });

  it('enforces Point Buy base score bounds 8..15', () => {
    expect(abilityScoreInputSchema.safeParse({ ability: 'STR', baseScore: 7 }).success).toBe(false);
    expect(abilityScoreInputSchema.safeParse({ ability: 'STR', baseScore: 16 }).success).toBe(
      false,
    );
    expect(abilityScoreInputSchema.safeParse({ ability: 'STR', baseScore: 15 }).success).toBe(true);
  });

  it('rejects level outside 1..20 on character creation', () => {
    const basePayload = {
      name: 'Rowan Halstead',
      speciesIndex: 'human',
      classIndex: 'paladin',
      backgroundIndex: 'soldier',
      abilityScores: [
        { ability: 'STR', baseScore: 15 },
        { ability: 'DEX', baseScore: 10 },
        { ability: 'CON', baseScore: 14 },
        { ability: 'INT', baseScore: 8 },
        { ability: 'WIS', baseScore: 10 },
        { ability: 'CHA', baseScore: 14 },
      ],
    };

    expect(createCharacterSchema.safeParse({ ...basePayload, level: 0 }).success).toBe(false);
    expect(createCharacterSchema.safeParse({ ...basePayload, level: 21 }).success).toBe(false);
    expect(createCharacterSchema.safeParse({ ...basePayload, level: 1 }).success).toBe(true);
  });
});
