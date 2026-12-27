import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

const BASE_CHARACTER_PAYLOAD = {
  name: 'Lyra Moonwhisper',
  speciesId: 'elf',
  classId: 'wizard',
  level: 3,
  backgroundId: 'sage',
  choices: {
    speciesChoices: {},
    classChoices: {},
    backgroundChoices: {},
    subclassId: null,
  },
  abilityScores: {
    STR: { base: 8, bonus: 0, otherModifier: 0, overrideScore: null },
    DEX: { base: 14, bonus: 1, otherModifier: 0, overrideScore: null },
    CON: { base: 12, bonus: 0, otherModifier: 0, overrideScore: null },
    INT: { base: 15, bonus: 2, otherModifier: 0, overrideScore: null },
    WIS: { base: 12, bonus: 0, otherModifier: 0, overrideScore: null },
    CHA: { base: 10, bonus: 0, otherModifier: 0, overrideScore: null },
  },
  story: {
    useAlignment: false,
    alignment: null,
    hair: '',
    skin: '',
    eyes: '',
    height: '',
    age: '',
    gender: '',
    backstory: '',
  },
  equipment: [],
  spells: { knownSpellIds: [], preparedSpellIds: [] },
};

async function registerUser(app: ReturnType<typeof createApp>, email: string, displayName: string) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email, password: 'Password123!', displayName });
  expect(res.status).toBe(201);
  return {
    token: res.body.token as string,
    userId: res.body.user.id as string,
  };
}

describe('Campaigns REST API (Løsning 1: Invite Link & QR)', () => {
  it('supports create, invite preview, join, permissions, characters, notes, attendance, and safe delete', async () => {
    const app = createApp();
    const dm = await registerUser(app, 'dm@ringsted.dk', 'Lasse DM');
    const player = await registerUser(app, 'player@ringsted.dk', 'Mathias');
    const outsider = await registerUser(app, 'outsider@ringsted.dk', 'Outsider');

    // 1. DM creates campaign
    const createRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${dm.token}`)
      .send({
        name: 'Shadows of Ringsted',
        description: 'Weekly youth club adventure',
        sharedHomebrewEnabled: true,
        attendanceEnabled: true,
        allowPlayersViewSheets: true,
      });
    expect(createRes.status).toBe(201);
    const campaignId = createRes.body.id as string;
    const inviteCode = createRes.body.inviteCode as string;
    expect(createRes.body.userRole).toBe('dm');
    expect(inviteCode).toMatch(/^mh-/);

    // 2. Outsider cannot view private campaign
    const outsiderRes = await request(app)
      .get(`/api/campaigns/${campaignId}`)
      .set('Authorization', `Bearer ${outsider.token}`);
    expect(outsiderRes.status).toBe(404);

    // 3. Invite preview works publicly and player joins
    const previewRes = await request(app).get(`/api/campaigns/invite/${inviteCode}`);
    expect(previewRes.status).toBe(200);
    expect(previewRes.body.name).toBe('Shadows of Ringsted');
    expect(previewRes.body.dmDisplayName).toBe('Lasse DM');

    const joinRes = await request(app)
      .post(`/api/campaigns/invite/${inviteCode}/join`)
      .set('Authorization', `Bearer ${player.token}`);
    expect(joinRes.status).toBe(200);
    expect(joinRes.body.userRole).toBe('player');
    expect(joinRes.body.playerCount).toBe(2);

    // 4. Player cannot edit campaign or record attendance
    const forbiddenEdit = await request(app)
      .put(`/api/campaigns/${campaignId}`)
      .set('Authorization', `Bearer ${player.token}`)
      .send({
        name: 'Hijacked',
        description: '',
        sharedHomebrewEnabled: false,
        attendanceEnabled: false,
        allowPlayersViewSheets: false,
      });
    expect(forbiddenEdit.status).toBe(403);

    const forbiddenAttendance = await request(app)
      .post(`/api/campaigns/${campaignId}/attendance`)
      .set('Authorization', `Bearer ${player.token}`)
      .send({ entries: [{ userId: player.userId, status: 'present' }] });
    expect(forbiddenAttendance.status).toBe(403);

    // 5. Player creates a character and assigns it to the campaign
    const charRes = await request(app)
      .post('/api/characters')
      .set('Authorization', `Bearer ${player.token}`)
      .send(BASE_CHARACTER_PAYLOAD);
    expect(charRes.status).toBe(201);
    const charId = charRes.body.id as string;

    const assignRes = await request(app)
      .post(`/api/campaigns/${campaignId}/characters`)
      .set('Authorization', `Bearer ${player.token}`)
      .send({ characterId: charId });
    expect(assignRes.status).toBe(200);
    expect(assignRes.body.characters).toHaveLength(1);
    expect(assignRes.body.characters[0].id).toBe(charId);

    // 1-campaign-per-character rule: cannot assign to a second campaign
    const c2Res = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${player.token}`)
      .send({
        name: 'Second Campaign',
        description: '',
        sharedHomebrewEnabled: false,
        attendanceEnabled: false,
        allowPlayersViewSheets: false,
      });
    expect(c2Res.status).toBe(201);
    const conflictAssign = await request(app)
      .post(`/api/campaigns/${c2Res.body.id}/characters`)
      .set('Authorization', `Bearer ${player.token}`)
      .send({ characterId: charId });
    expect(conflictAssign.status).toBe(409);

    // DM can view player's character in the campaign
    const dmViewChar = await request(app)
      .get(`/api/characters/${charId}`)
      .set('Authorization', `Bearer ${dm.token}`);
    expect(dmViewChar.status).toBe(200);
    expect(dmViewChar.body.name).toBe('Lyra Moonwhisper');

    // 6. Session notes & privacy
    const dmPrivateNote = await request(app)
      .post(`/api/campaigns/${campaignId}/notes`)
      .set('Authorization', `Bearer ${dm.token}`)
      .send({ title: 'DM Secret', content: 'Hidden plot', isPrivate: true });
    expect(dmPrivateNote.status).toBe(201);

    const playerPublicNote = await request(app)
      .post(`/api/campaigns/${campaignId}/notes`)
      .set('Authorization', `Bearer ${player.token}`)
      .send({ title: 'Session 1', content: 'We met at the tavern', isPrivate: false });
    expect(playerPublicNote.status).toBe(201);

    // Player sees only public note, not DM private note
    const playerDetail = await request(app)
      .get(`/api/campaigns/${campaignId}`)
      .set('Authorization', `Bearer ${player.token}`);
    expect(playerDetail.status).toBe(200);
    expect(playerDetail.body.notes).toHaveLength(1);
    expect(playerDetail.body.notes[0].title).toBe('Session 1');

    // DM cannot edit player's note (author-only)
    const dmEditPlayerNote = await request(app)
      .put(`/api/campaigns/${campaignId}/notes/${playerPublicNote.body.id}`)
      .set('Authorization', `Bearer ${dm.token}`)
      .send({ title: 'Changed', content: 'No', isPrivate: false });
    expect(dmEditPlayerNote.status).toBe(403);

    // 7. Attendance logged by DM
    const attRes = await request(app)
      .post(`/api/campaigns/${campaignId}/attendance`)
      .set('Authorization', `Bearer ${dm.token}`)
      .send({
        sessionDate: '2026-12-26',
        entries: [{ userId: player.userId, status: 'present' }],
      });
    expect(attRes.status).toBe(201);
    expect(attRes.body.presentCount).toBe(1);

    const attListRes = await request(app)
      .get(`/api/campaigns/${campaignId}/attendance`)
      .set('Authorization', `Bearer ${dm.token}`);
    expect(attListRes.status).toBe(200);
    expect(attListRes.body).toHaveLength(1);

    // 8. Regenerating invite code invalidates old code
    const regenRes = await request(app)
      .post(`/api/campaigns/${campaignId}/regenerate-invite`)
      .set('Authorization', `Bearer ${dm.token}`);
    expect(regenRes.status).toBe(200);
    expect(regenRes.body.inviteCode).not.toBe(inviteCode);

    const oldPreview = await request(app).get(`/api/campaigns/invite/${inviteCode}`);
    expect(oldPreview.status).toBe(404);

    // 9. Deleting campaign keeps player's character safely in their library
    const delRes = await request(app)
      .delete(`/api/campaigns/${campaignId}`)
      .set('Authorization', `Bearer ${dm.token}`);
    expect(delRes.status).toBe(204);

    const charStillExists = await request(app)
      .get(`/api/characters/${charId}`)
      .set('Authorization', `Bearer ${player.token}`);
    expect(charStillExists.status).toBe(200);
    expect(charStillExists.body.campaignId).toBeNull();
  });

  it('strictly enforces allowPlayersViewSheets toggle, ownerDisplayName, read-only sheet protection, private notes, and attendanceEnabled toggle', async () => {
    const app = createApp();
    const dm = await registerUser(app, 'dm-sec@ringsted.dk', 'Lasse DM');
    const alice = await registerUser(app, 'alice@ringsted.dk', 'Alice Player');
    const bob = await registerUser(app, 'bob@ringsted.dk', 'Bob Player');
    const outsider = await registerUser(app, 'outsider-sec@ringsted.dk', 'Sneaky Outsider');

    // DM creates campaign with allowPlayersViewSheets = true
    const cRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${dm.token}`)
      .send({
        name: 'Permission Test Campaign',
        description: 'Testing all toggles',
        sharedHomebrewEnabled: true,
        attendanceEnabled: true,
        allowPlayersViewSheets: true,
      });
    expect(cRes.status).toBe(201);
    const campaignId = cRes.body.id as string;
    const inviteCode = cRes.body.inviteCode as string;

    // Alice and Bob join via invite link
    await request(app)
      .post(`/api/campaigns/invite/${inviteCode}/join`)
      .set('Authorization', `Bearer ${alice.token}`)
      .expect(200);
    await request(app)
      .post(`/api/campaigns/invite/${inviteCode}/join`)
      .set('Authorization', `Bearer ${bob.token}`)
      .expect(200);

    // Alice creates and assigns her character
    const aliceCharRes = await request(app)
      .post('/api/characters')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ ...BASE_CHARACTER_PAYLOAD, name: 'Alice Hero' });
    expect(aliceCharRes.status).toBe(201);
    const aliceCharId = aliceCharRes.body.id as string;

    await request(app)
      .post(`/api/campaigns/${campaignId}/characters`)
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ characterId: aliceCharId })
      .expect(200);

    // 1. With allowPlayersViewSheets = true, Bob CAN view Alice's sheet and sees Alice's ownerDisplayName
    const bobViewAllowed = await request(app)
      .get(`/api/characters/${aliceCharId}`)
      .set('Authorization', `Bearer ${bob.token}`);
    expect(bobViewAllowed.status).toBe(200);
    expect(bobViewAllowed.body.ownerDisplayName).toBe('Alice Player');

    // Bob CANNOT mutate, rest, delete, or remove Alice's character
    await request(app)
      .patch(`/api/characters/${aliceCharId}/live-state`)
      .set('Authorization', `Bearer ${bob.token}`)
      .send({ liveState: { currentHp: 1 } })
      .expect(404);
    await request(app)
      .post(`/api/characters/${aliceCharId}/rest`)
      .set('Authorization', `Bearer ${bob.token}`)
      .send({ restType: 'long' })
      .expect(404);
    await request(app)
      .delete(`/api/characters/${aliceCharId}`)
      .set('Authorization', `Bearer ${bob.token}`)
      .expect(404);
    await request(app)
      .delete(`/api/campaigns/${campaignId}/characters/${aliceCharId}`)
      .set('Authorization', `Bearer ${bob.token}`)
      .expect(403);

    // Outsider can NEVER view Alice's character
    await request(app)
      .get(`/api/characters/${aliceCharId}`)
      .set('Authorization', `Bearer ${outsider.token}`)
      .expect(404);

    // 2. DM disables allowPlayersViewSheets AND attendanceEnabled
    await request(app)
      .put(`/api/campaigns/${campaignId}`)
      .set('Authorization', `Bearer ${dm.token}`)
      .send({
        name: 'Permission Test Campaign',
        description: 'Locked down',
        sharedHomebrewEnabled: false,
        attendanceEnabled: false,
        allowPlayersViewSheets: false,
      })
      .expect(200);

    // Bob's campaign detail marks Alice's character as canView: false
    const bobDetailLocked = await request(app)
      .get(`/api/campaigns/${campaignId}`)
      .set('Authorization', `Bearer ${bob.token}`)
      .expect(200);
    expect(bobDetailLocked.body.characters[0].canView).toBe(false);
    expect(bobDetailLocked.body.characters[0].canEdit).toBe(false);
    expect(bobDetailLocked.body.characters[0].canRemove).toBe(false);

    // Direct URL access to Alice's character by Bob is NOW BLOCKED (404)!
    await request(app)
      .get(`/api/characters/${aliceCharId}`)
      .set('Authorization', `Bearer ${bob.token}`)
      .expect(404);

    // DM can STILL view Alice's character and still sees Alice as ownerDisplayName
    const dmStillViews = await request(app)
      .get(`/api/characters/${aliceCharId}`)
      .set('Authorization', `Bearer ${dm.token}`)
      .expect(200);
    expect(dmStillViews.body.ownerDisplayName).toBe('Alice Player');

    // Attendance endpoints now return 400 when disabled
    await request(app)
      .get(`/api/campaigns/${campaignId}/attendance`)
      .set('Authorization', `Bearer ${dm.token}`)
      .expect(400);

    // 3. Private note isolation in BOTH directions (Alice's private note hidden from DM and Bob!)
    const alicePriv = await request(app)
      .post(`/api/campaigns/${campaignId}/notes`)
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ title: 'Alice Diary', content: 'Secret backstory', isPrivate: true })
      .expect(201);

    const dmDetailNotes = await request(app)
      .get(`/api/campaigns/${campaignId}`)
      .set('Authorization', `Bearer ${dm.token}`)
      .expect(200);
    expect(dmDetailNotes.body.notes.some((n: { id: string }) => n.id === alicePriv.body.id)).toBe(
      false,
    );

    const bobDetailNotes = await request(app)
      .get(`/api/campaigns/${campaignId}`)
      .set('Authorization', `Bearer ${bob.token}`)
      .expect(200);
    expect(bobDetailNotes.body.notes.some((n: { id: string }) => n.id === alicePriv.body.id)).toBe(
      false,
    );

    // Even DM cannot delete Alice's private note
    await request(app)
      .delete(`/api/campaigns/${campaignId}/notes/${alicePriv.body.id}`)
      .set('Authorization', `Bearer ${dm.token}`)
      .expect(403);
  });
});
