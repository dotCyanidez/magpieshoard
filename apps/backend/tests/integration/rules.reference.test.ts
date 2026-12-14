import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';

/*
 * RED tests for spec 002 — Rules Reference Page (FR-R01..FR-R05).
 * Contract: GET /api/rules/reference → RulesReferenceDto (specs/001-magpies-hoard/contracts/openapi.yaml).
 */

interface RulesChapterDto {
  id: string;
  name: string;
}

interface RulesScaleEntryDto {
  value: string;
  label: string;
}

interface RulesTopicDto {
  id: string;
  chapterId: string;
  name: string;
  keyValue: string;
  summary: string;
  details: string[];
  scale?: RulesScaleEntryDto[];
}

interface RulesEffectDto {
  label: string;
  text: string;
}

interface RulesConditionDto {
  id: string;
  name: string;
  summary: string;
  effects: RulesEffectDto[];
  howItEnds: string;
}

interface RulesActionDto {
  id: string;
  name: string;
  summary: string;
}

interface RulesReferenceDto {
  source: string;
  chapters: RulesChapterDto[];
  topics: RulesTopicDto[];
  conditions: RulesConditionDto[];
  actions: RulesActionDto[];
}

/** FR-R02 — chapters in order (`id` → `name`). */
const EXPECTED_CHAPTERS: RulesChapterDto[] = [
  { id: 'conditions', name: 'Conditions' },
  { id: 'actions', name: 'Actions' },
  { id: 'combat', name: 'Combat' },
  { id: 'resting', name: 'Resting' },
  { id: 'spellcasting', name: 'Spellcasting' },
  { id: 'basics', name: 'The basics' },
];

/** FR-R03 — topics in order (`id` / `chapterId` / `name` / `keyValue`). */
const EXPECTED_TOPICS: Array<Pick<RulesTopicDto, 'id' | 'chapterId' | 'name' | 'keyValue'>> = [
  { id: 'advantage', chapterId: 'basics', name: 'Advantage', keyValue: '2d20' },
  { id: 'difficulty-class', chapterId: 'basics', name: 'Difficulty Class', keyValue: 'DC' },
  { id: 'death-saves', chapterId: 'combat', name: 'Death saves', keyValue: 'DC 10' },
  { id: 'concentration', chapterId: 'spellcasting', name: 'Concentration', keyValue: 'CON' },
  { id: 'cover', chapterId: 'combat', name: 'Cover', keyValue: '+2 / +5' },
  { id: 'resting', chapterId: 'resting', name: 'Resting', keyValue: '1 h / 8 h' },
];

/** FR-R03 — the 6-step Difficulty Class scale. */
const EXPECTED_DC_SCALE: RulesScaleEntryDto[] = [
  { value: '5', label: 'Very easy' },
  { value: '10', label: 'Easy' },
  { value: '15', label: 'Medium' },
  { value: '20', label: 'Hard' },
  { value: '25', label: 'Very hard' },
  { value: '30', label: 'Nearly impossible' },
];

/** FR-R04 — the 15 SRD 5.2 conditions in alphabetical order. */
const EXPECTED_CONDITION_NAMES = [
  'Blinded',
  'Charmed',
  'Deafened',
  'Exhaustion',
  'Frightened',
  'Grappled',
  'Incapacitated',
  'Invisible',
  'Paralyzed',
  'Petrified',
  'Poisoned',
  'Prone',
  'Restrained',
  'Stunned',
  'Unconscious',
] as const;

const EXPECTED_GRAPPLED_EFFECT_LABELS = ['Speed 0', 'Attacks', 'Movable', 'Escape'] as const;

/** FR-R05 — the 12 SRD 5.2 actions in order. */
const EXPECTED_ACTION_NAMES = [
  'Attack',
  'Dash',
  'Disengage',
  'Dodge',
  'Help',
  'Hide',
  'Influence',
  'Magic',
  'Ready',
  'Search',
  'Study',
  'Utilize',
] as const;

function expectNonEmptyString(value: unknown): void {
  expect(typeof value).toBe('string');
  expect((value as string).trim().length).toBeGreaterThan(0);
}

async function fetchReference(app: ReturnType<typeof createApp>): Promise<RulesReferenceDto> {
  const res = await request(app).get('/api/rules/reference');
  expect(res.status).toBe(200);
  return res.body as RulesReferenceDto;
}

describe('Spec 002 — GET /api/rules/reference (SRD 5.2 Rules Reference)', () => {
  const app = createApp();

  describe('FR-R01 — public endpoint returning a source-tagged RulesReferenceDto', () => {
    it('returns 200 JSON without any authentication', async () => {
      const res = await request(app).get('/api/rules/reference');

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toMatch(/application\/json/i);
    });

    it("tags the reference with source 'srd-2024' and includes every required collection", async () => {
      const body = await fetchReference(app);

      expect(body.source).toBe('srd-2024');
      expect(Array.isArray(body.chapters)).toBe(true);
      expect(Array.isArray(body.topics)).toBe(true);
      expect(Array.isArray(body.conditions)).toBe(true);
      expect(Array.isArray(body.actions)).toBe(true);
    });
  });

  describe('FR-R02 — chapters', () => {
    it('returns exactly the 6 chapters with their ids and names, in order', async () => {
      const body = await fetchReference(app);

      expect(body.chapters.map(({ id, name }) => ({ id, name }))).toEqual(EXPECTED_CHAPTERS);
    });
  });

  describe('FR-R03 — quick-reference topics', () => {
    it('returns exactly the 6 topics with their ids, chapterIds, names and keyValues, in order', async () => {
      const body = await fetchReference(app);

      expect(
        body.topics.map(({ id, chapterId, name, keyValue }) => ({ id, chapterId, name, keyValue })),
      ).toEqual(EXPECTED_TOPICS);
    });

    it('gives Difficulty Class the 6-step scale from Very easy (5) to Nearly impossible (30)', async () => {
      const body = await fetchReference(app);
      const dc = body.topics.find((topic) => topic.id === 'difficulty-class');

      expect(dc).toBeDefined();
      expect(Array.isArray(dc!.scale)).toBe(true);
      expect(dc!.scale!.map(({ value, label }) => ({ value, label }))).toEqual(EXPECTED_DC_SCALE);
    });

    it("references only existing chapters from every topic's chapterId", async () => {
      const body = await fetchReference(app);
      const chapterIds = new Set(body.chapters.map((chapter) => chapter.id));

      expect(body.topics.length).toBeGreaterThan(0);
      for (const topic of body.topics) {
        expect(chapterIds.has(topic.chapterId), `unknown chapterId on ${topic.id}`).toBe(true);
      }
    });

    it('gives every topic a non-empty summary and at least one details entry', async () => {
      const body = await fetchReference(app);

      expect(body.topics.length).toBeGreaterThan(0);
      for (const topic of body.topics) {
        expectNonEmptyString(topic.summary);
        expect(Array.isArray(topic.details)).toBe(true);
        expect(topic.details.length, `no details on ${topic.id}`).toBeGreaterThanOrEqual(1);
        for (const detail of topic.details) {
          expectNonEmptyString(detail);
        }
      }
    });
  });

  describe('FR-R04 — conditions', () => {
    it('returns exactly the 15 SRD 5.2 conditions in alphabetical order with lower-case ids', async () => {
      const body = await fetchReference(app);

      expect(body.conditions.map((condition) => condition.name)).toEqual([
        ...EXPECTED_CONDITION_NAMES,
      ]);
      expect(body.conditions.map((condition) => condition.id)).toEqual(
        EXPECTED_CONDITION_NAMES.map((name) => name.toLowerCase()),
      );
    });

    it('gives every condition a non-empty summary, at least one effect and a non-empty howItEnds', async () => {
      const body = await fetchReference(app);

      expect(body.conditions).toHaveLength(EXPECTED_CONDITION_NAMES.length);
      for (const condition of body.conditions) {
        expectNonEmptyString(condition.summary);
        expect(Array.isArray(condition.effects)).toBe(true);
        expect(condition.effects.length, `no effects on ${condition.id}`).toBeGreaterThanOrEqual(1);
        for (const effect of condition.effects) {
          expectNonEmptyString(effect.label);
          expectNonEmptyString(effect.text);
        }
        expectNonEmptyString(condition.howItEnds);
      }
    });

    it('lists the Grappled effects as Speed 0, Attacks, Movable and Escape', async () => {
      const body = await fetchReference(app);
      const grappled = body.conditions.find((condition) => condition.id === 'grappled');

      expect(grappled).toBeDefined();
      expect(grappled!.name).toBe('Grappled');
      expect(grappled!.effects.map((effect) => effect.label)).toEqual([
        ...EXPECTED_GRAPPLED_EFFECT_LABELS,
      ]);
    });
  });

  describe('FR-R05 — actions', () => {
    it('returns exactly the 12 SRD 5.2 actions in order with lower-case ids', async () => {
      const body = await fetchReference(app);

      expect(body.actions.map((action) => action.name)).toEqual([...EXPECTED_ACTION_NAMES]);
      expect(body.actions.map((action) => action.id)).toEqual(
        EXPECTED_ACTION_NAMES.map((name) => name.toLowerCase()),
      );
    });

    it('gives every action a non-empty summary', async () => {
      const body = await fetchReference(app);

      expect(body.actions).toHaveLength(EXPECTED_ACTION_NAMES.length);
      for (const action of body.actions) {
        expectNonEmptyString(action.summary);
      }
    });
  });
});
