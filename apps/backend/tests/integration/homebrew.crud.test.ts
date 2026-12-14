import crypto from 'node:crypto';
import type { CreateHomebrewRequest, HomebrewType } from '@magpies-hoard/domain';
import type { Express } from 'express';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}@magpies-hoard.test`;
}

interface RegisteredTestUser {
  id: string;
  email: string;
  token: string;
  agent: ReturnType<typeof request.agent>;
}

async function registerUser(app: Express, prefix: string): Promise<RegisteredTestUser> {
  const agent = request.agent(app);
  const email = uniqueEmail(prefix);
  const res = await agent.post('/api/auth/register').send({
    email,
    password: 'HoardPassword123!',
    displayName: prefix,
  });
  expect(res.status).toBe(201);
  return {
    id: res.body.user.id as string,
    email,
    token: res.body.token as string,
    agent,
  };
}

function makeHomebrewInput(overrides: Partial<CreateHomebrewRequest> = {}): CreateHomebrewRequest {
  return {
    type: 'species',
    name: 'Starlight Kenku',
    shortDescription: 'Celestial-touched corvid folk who mimic starlight echoes.',
    description:
      'Born beneath meteor showers, Starlight Kenku possess darkvision and a resonant mimicry trait.',
    templateSourceId: 'elf',
    payload: {
      size: 'Medium',
      speedFt: 30,
      traits: [{ name: 'Starlight Mimicry', summary: 'Echoes astral melodies.' }],
    },
    ...overrides,
  };
}

describe('MH-601 — Private Homebrew Forge CRUD (/api/homebrew)', () => {
  let app: Express;

  beforeAll(() => {
    process.env.OAUTH_MOCK_ENABLED = 'true';
    process.env.JWT_SECRET = 'test-jwt-secret';
    app = createApp();
  });

  describe('Authentication enforcement', () => {
    it('returns 401 on all /api/homebrew endpoints when unauthenticated', async () => {
      const listRes = await request(app).get('/api/homebrew');
      expect(listRes.status).toBe(401);

      const createRes = await request(app).post('/api/homebrew').send(makeHomebrewInput());
      expect(createRes.status).toBe(401);

      const fakeId = crypto.randomUUID();

      const getRes = await request(app).get(`/api/homebrew/${fakeId}`);
      expect(getRes.status).toBe(401);

      const putRes = await request(app).put(`/api/homebrew/${fakeId}`).send(makeHomebrewInput());
      expect(putRes.status).toBe(401);

      const deleteRes = await request(app).delete(`/api/homebrew/${fakeId}`);
      expect(deleteRes.status).toBe(401);
    });
  });

  describe('POST /api/homebrew', () => {
    it('returns 201 with HomebrewEntryDto (source: homebrew, ownerUserId, timestamps) via Bearer auth', async () => {
      const userA = await registerUser(app, 'hb-create-bearer');
      const input = makeHomebrewInput();

      const res = await request(app)
        .post('/api/homebrew')
        .set('Authorization', `Bearer ${userA.token}`)
        .send(input);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(String),
        ownerUserId: userA.id,
        source: 'homebrew',
        type: input.type,
        name: input.name,
        shortDescription: input.shortDescription,
        description: input.description,
        templateSourceId: input.templateSourceId,
        payload: input.payload,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
      expect(res.body.id.length).toBeGreaterThan(0);
      expect(Number.isNaN(Date.parse(res.body.createdAt))).toBe(false);
      expect(Number.isNaN(Date.parse(res.body.updatedAt))).toBe(false);
    });

    it('returns 201 when authenticated via HttpOnly mh_session cookie and supports all 6 HomebrewType values', async () => {
      const userA = await registerUser(app, 'hb-create-types');
      const allTypes: HomebrewType[] = [
        'species',
        'class',
        'subclass',
        'background',
        'item',
        'feat',
      ];

      for (const hbType of allTypes) {
        const res = await userA.agent.post('/api/homebrew').send({
          type: hbType,
          name: `Custom ${hbType}`,
          description: `Detailed homebrew rules for ${hbType}.`,
          payload: { customType: hbType },
        });

        expect(res.status).toBe(201);
        expect(res.body.type).toBe(hbType);
        expect(res.body.ownerUserId).toBe(userA.id);
        expect(res.body.source).toBe('homebrew');
      }
    });

    it('returns 400 when request payload is invalid', async () => {
      const userA = await registerUser(app, 'hb-create-invalid');

      const missingName = await request(app)
        .post('/api/homebrew')
        .set('Authorization', `Bearer ${userA.token}`)
        .send(makeHomebrewInput({ name: '' }));
      expect(missingName.status).toBe(400);

      const longName = await request(app)
        .post('/api/homebrew')
        .set('Authorization', `Bearer ${userA.token}`)
        .send(makeHomebrewInput({ name: 'A'.repeat(81) }));
      expect(longName.status).toBe(400);

      const invalidType = await request(app)
        .post('/api/homebrew')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ ...makeHomebrewInput(), type: 'monster' });
      expect(invalidType.status).toBe(400);

      const missingDescription = await request(app)
        .post('/api/homebrew')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({
          type: 'feat',
          name: 'No Description Feat',
          payload: {},
        });
      expect(missingDescription.status).toBe(400);

      const missingPayload = await request(app)
        .post('/api/homebrew')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({
          type: 'item',
          name: 'Missing Payload Blade',
          description: 'A sword without rules payload.',
        });
      expect(missingPayload.status).toBe(400);

      const longShortDesc = await request(app)
        .post('/api/homebrew')
        .set('Authorization', `Bearer ${userA.token}`)
        .send(makeHomebrewInput({ shortDescription: 'S'.repeat(241) }));
      expect(longShortDesc.status).toBe(400);
    });
  });

  describe('GET /api/homebrew', () => {
    it('returns 200 with [] for a newly registered user', async () => {
      const freshUser = await registerUser(app, 'hb-list-empty');

      const res = await request(app)
        .get('/api/homebrew')
        .set('Authorization', `Bearer ${freshUser.token}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('returns only the authenticated user entries and supports optional ?type= filtering', async () => {
      const userA = await registerUser(app, 'hb-list-owner-a');
      const userB = await registerUser(app, 'hb-list-owner-b');

      const aSpecies = await request(app)
        .post('/api/homebrew')
        .set('Authorization', `Bearer ${userA.token}`)
        .send(makeHomebrewInput({ type: 'species', name: 'Aether Elf' }));
      expect(aSpecies.status).toBe(201);

      const aItem = await request(app)
        .post('/api/homebrew')
        .set('Authorization', `Bearer ${userA.token}`)
        .send(
          makeHomebrewInput({
            type: 'item',
            name: 'Magpie Cloak',
            description: 'A shimmering cloak woven from iridescent feathers.',
            payload: { category: 'gear', weightLb: 2 },
          }),
        );
      expect(aItem.status).toBe(201);

      const bSpecies = await request(app)
        .post('/api/homebrew')
        .set('Authorization', `Bearer ${userB.token}`)
        .send(makeHomebrewInput({ type: 'species', name: 'User B Private Species' }));
      expect(bSpecies.status).toBe(201);

      // User A sees only their own 2 entries
      const listA = await request(app)
        .get('/api/homebrew')
        .set('Authorization', `Bearer ${userA.token}`);
      expect(listA.status).toBe(200);
      expect(listA.body).toHaveLength(2);
      expect(
        listA.body.every((entry: { ownerUserId: string }) => entry.ownerUserId === userA.id),
      ).toBe(true);
      expect(listA.body.map((e: { id: string }) => e.id)).toEqual(
        expect.arrayContaining([aSpecies.body.id, aItem.body.id]),
      );

      // Filtered by ?type=item for User A
      const listAItems = await request(app)
        .get('/api/homebrew?type=item')
        .set('Authorization', `Bearer ${userA.token}`);
      expect(listAItems.status).toBe(200);
      expect(listAItems.body).toHaveLength(1);
      expect(listAItems.body[0].id).toBe(aItem.body.id);
      expect(listAItems.body[0].type).toBe('item');

      // User B sees only their own 1 entry
      const listB = await userB.agent.get('/api/homebrew');
      expect(listB.status).toBe(200);
      expect(listB.body).toHaveLength(1);
      expect(listB.body[0].id).toBe(bSpecies.body.id);
    });

    it('returns 400 when ?type= is an invalid HomebrewType', async () => {
      const userA = await registerUser(app, 'hb-list-bad-type');

      const res = await request(app)
        .get('/api/homebrew?type=invalid_type')
        .set('Authorization', `Bearer ${userA.token}`);

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/homebrew/:id', () => {
    it('returns 200 with owned HomebrewEntryDto', async () => {
      const userA = await registerUser(app, 'hb-get-owner');
      const created = await userA.agent.post('/api/homebrew').send(
        makeHomebrewInput({
          type: 'feat',
          name: 'Hoard Sense',
          description: 'You sense precious metals within 30 feet.',
          payload: { category: 'general' },
        }),
      );
      expect(created.status).toBe(201);

      const getRes = await userA.agent.get(`/api/homebrew/${created.body.id}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body).toEqual(created.body);
    });

    it('returns 404 when entry does not exist', async () => {
      const userA = await registerUser(app, 'hb-get-missing');

      const res = await request(app)
        .get(`/api/homebrew/${crypto.randomUUID()}`)
        .set('Authorization', `Bearer ${userA.token}`);

      expect(res.status).toBe(404);
    });

    it('returns 404 when User B requests User A entry without leaking data', async () => {
      const userA = await registerUser(app, 'hb-get-iso-a');
      const userB = await registerUser(app, 'hb-get-iso-b');

      const secretName = 'Ultra Secret Corvid Relic';
      const created = await request(app)
        .post('/api/homebrew')
        .set('Authorization', `Bearer ${userA.token}`)
        .send(makeHomebrewInput({ type: 'item', name: secretName }));
      expect(created.status).toBe(201);

      const res = await request(app)
        .get(`/api/homebrew/${created.body.id}`)
        .set('Authorization', `Bearer ${userB.token}`);

      expect(res.status).toBe(404);
      expect(JSON.stringify(res.body)).not.toContain(secretName);
    });
  });

  describe('PUT /api/homebrew/:id', () => {
    it('returns 200 with updated fields and updatedAt for owned entry', async () => {
      const userA = await registerUser(app, 'hb-put-owner');

      const created = await request(app)
        .post('/api/homebrew')
        .set('Authorization', `Bearer ${userA.token}`)
        .send(makeHomebrewInput({ name: 'Draft Subclass', type: 'subclass' }));
      expect(created.status).toBe(201);

      const updatedInput = makeHomebrewInput({
        type: 'subclass',
        name: 'Oath of the Silver Feather',
        shortDescription: 'Paladins sworn to protect forgotten hoards.',
        description: 'Channel Divinity to conjure shimmering spectral wings.',
        templateSourceId: null,
        payload: { parentClassId: 'paladin', unlockLevel: 3 },
      });

      const putRes = await request(app)
        .put(`/api/homebrew/${created.body.id}`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send(updatedInput);

      expect(putRes.status).toBe(200);
      expect(putRes.body).toMatchObject({
        id: created.body.id,
        ownerUserId: userA.id,
        source: 'homebrew',
        type: 'subclass',
        name: updatedInput.name,
        shortDescription: updatedInput.shortDescription,
        description: updatedInput.description,
        templateSourceId: null,
        payload: updatedInput.payload,
        createdAt: created.body.createdAt,
        updatedAt: expect.any(String),
      });
      expect(Number.isNaN(Date.parse(putRes.body.updatedAt))).toBe(false);
      expect(Date.parse(putRes.body.updatedAt)).toBeGreaterThanOrEqual(
        Date.parse(created.body.createdAt),
      );

      // Verify persistence via GET
      const getRes = await request(app)
        .get(`/api/homebrew/${created.body.id}`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.name).toBe('Oath of the Silver Feather');
    });

    it('returns 400 on invalid update request body', async () => {
      const userA = await registerUser(app, 'hb-put-invalid');

      const created = await request(app)
        .post('/api/homebrew')
        .set('Authorization', `Bearer ${userA.token}`)
        .send(makeHomebrewInput());
      expect(created.status).toBe(201);

      const badPut = await request(app)
        .put(`/api/homebrew/${created.body.id}`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send(makeHomebrewInput({ name: '' }));

      expect(badPut.status).toBe(400);
    });

    it('returns 404 when entry does not exist or belongs to another user', async () => {
      const userA = await registerUser(app, 'hb-put-iso-a');
      const userB = await registerUser(app, 'hb-put-iso-b');

      const missingRes = await request(app)
        .put(`/api/homebrew/${crypto.randomUUID()}`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send(makeHomebrewInput());
      expect(missingRes.status).toBe(404);

      const created = await request(app)
        .post('/api/homebrew')
        .set('Authorization', `Bearer ${userA.token}`)
        .send(makeHomebrewInput({ name: 'User A Original' }));
      expect(created.status).toBe(201);

      const crossUserPut = await request(app)
        .put(`/api/homebrew/${created.body.id}`)
        .set('Authorization', `Bearer ${userB.token}`)
        .send(makeHomebrewInput({ name: 'Hijacked By B' }));
      expect(crossUserPut.status).toBe(404);

      // Confirm User A entry was not modified
      const verifyA = await request(app)
        .get(`/api/homebrew/${created.body.id}`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(verifyA.status).toBe(200);
      expect(verifyA.body.name).toBe('User A Original');
    });
  });

  describe('DELETE /api/homebrew/:id', () => {
    it('returns 204 and deletes owned entry so subsequent GET returns 404', async () => {
      const userA = await registerUser(app, 'hb-del-owner');

      const created = await request(app)
        .post('/api/homebrew')
        .set('Authorization', `Bearer ${userA.token}`)
        .send(makeHomebrewInput({ name: 'Ephemeral Background', type: 'background' }));
      expect(created.status).toBe(201);

      const delRes = await request(app)
        .delete(`/api/homebrew/${created.body.id}`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(delRes.status).toBe(204);

      const getAfter = await request(app)
        .get(`/api/homebrew/${created.body.id}`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(getAfter.status).toBe(404);

      const listAfter = await request(app)
        .get('/api/homebrew')
        .set('Authorization', `Bearer ${userA.token}`);
      expect(listAfter.status).toBe(200);
      expect(listAfter.body).toEqual([]);
    });

    it('returns 404 when entry does not exist or belongs to another user, leaving User A entry intact', async () => {
      const userA = await registerUser(app, 'hb-del-iso-a');
      const userB = await registerUser(app, 'hb-del-iso-b');

      const missingRes = await request(app)
        .delete(`/api/homebrew/${crypto.randomUUID()}`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(missingRes.status).toBe(404);

      const created = await request(app)
        .post('/api/homebrew')
        .set('Authorization', `Bearer ${userA.token}`)
        .send(makeHomebrewInput({ name: 'Protected Relic' }));
      expect(created.status).toBe(201);

      const crossUserDel = await request(app)
        .delete(`/api/homebrew/${created.body.id}`)
        .set('Authorization', `Bearer ${userB.token}`);
      expect(crossUserDel.status).toBe(404);

      // User A's entry must remain intact
      const verifyA = await request(app)
        .get(`/api/homebrew/${created.body.id}`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(verifyA.status).toBe(200);
      expect(verifyA.body.name).toBe('Protected Relic');
    });
  });
});
