import crypto from 'node:crypto';
import type {
  AttendanceSessionDto,
  CampaignCharacterDto,
  CampaignDetailDto,
  CampaignInvitePreviewDto,
  CampaignNoteDto,
  CampaignSummaryDto,
  CreateAttendanceSessionRequest,
  CreateCampaignNoteRequest,
  CreateCampaignRequest,
  UpdateCampaignNoteRequest,
  UpdateCampaignRequest,
} from '@magpies-hoard/domain';
import { HttpError } from '../middleware/errorHandler.js';
import type {
  ICampaignRepository,
  StoredAttendanceSessionRecord,
  StoredCampaignRecord,
} from '../repositories/campaignRepository.js';
import type { ICharacterRepository } from '../repositories/characterRepository.js';
import type { IHomebrewRepository } from '../repositories/homebrewRepository.js';
import type { IRulesRepository } from '../repositories/rulesRepository.js';
import type { IUserRepository } from '../repositories/userRepository.js';

export interface ICampaignService {
  listForUser(userId: string): Promise<CampaignSummaryDto[]>;
  getForUser(userId: string, campaignId: string): Promise<CampaignDetailDto>;
  createForUser(userId: string, input: CreateCampaignRequest): Promise<CampaignDetailDto>;
  updateForUser(
    userId: string,
    campaignId: string,
    input: UpdateCampaignRequest,
  ): Promise<CampaignDetailDto>;
  deleteForUser(userId: string, campaignId: string): Promise<void>;
  leaveCampaign(userId: string, campaignId: string): Promise<void>;
  regenerateInviteCode(userId: string, campaignId: string): Promise<{ inviteCode: string }>;
  previewInvite(userId: string | null, inviteCode: string): Promise<CampaignInvitePreviewDto>;
  joinByInviteCode(userId: string, inviteCode: string): Promise<CampaignDetailDto>;

  assignCharacter(
    userId: string,
    campaignId: string,
    characterId: string,
  ): Promise<CampaignDetailDto>;
  removeCharacter(
    userId: string,
    campaignId: string,
    characterId: string,
  ): Promise<CampaignDetailDto>;

  createNote(
    userId: string,
    campaignId: string,
    input: CreateCampaignNoteRequest,
  ): Promise<CampaignNoteDto>;
  updateNote(
    userId: string,
    campaignId: string,
    noteId: string,
    input: UpdateCampaignNoteRequest,
  ): Promise<CampaignNoteDto>;
  deleteNote(userId: string, campaignId: string, noteId: string): Promise<void>;

  listAttendance(userId: string, campaignId: string): Promise<AttendanceSessionDto[]>;
  createAttendance(
    userId: string,
    campaignId: string,
    input: CreateAttendanceSessionRequest,
  ): Promise<AttendanceSessionDto>;
}

function generateInviteCode(): string {
  return `mh-${crypto.randomBytes(5).toString('hex')}`;
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export class CampaignService implements ICampaignService {
  private readonly campaignRepo: ICampaignRepository;
  private readonly characterRepo: ICharacterRepository;
  private readonly userRepo: IUserRepository;
  private readonly rulesRepo: IRulesRepository;
  private readonly homebrewRepo?: IHomebrewRepository;

  public constructor(
    campaignRepo: ICampaignRepository,
    characterRepo: ICharacterRepository,
    userRepo: IUserRepository,
    rulesRepo: IRulesRepository,
    homebrewRepo?: IHomebrewRepository,
  ) {
    this.campaignRepo = campaignRepo;
    this.characterRepo = characterRepo;
    this.userRepo = userRepo;
    this.rulesRepo = rulesRepo;
    this.homebrewRepo = homebrewRepo;
  }

  private async resolveDisplayName(userId: string, cache: Map<string, string>): Promise<string> {
    const cached = cache.get(userId);
    if (cached) return cached;
    const user = await this.userRepo.findById(userId);
    const label = user?.displayName?.trim() || user?.email?.split('@')[0] || 'Player';
    cache.set(userId, label);
    return label;
  }

  private async requireCampaignAndMembership(
    userId: string,
    campaignId: string,
  ): Promise<{ campaign: StoredCampaignRecord; role: 'dm' | 'player' }> {
    const campaign = await this.campaignRepo.findById(campaignId);
    if (!campaign) {
      throw new HttpError(404, 'Campaign not found');
    }
    const membership = await this.campaignRepo.findMember(campaignId, userId);
    if (!membership) {
      throw new HttpError(404, 'Campaign not found');
    }
    return { campaign, role: membership.role };
  }

  private async requireDm(userId: string, campaignId: string): Promise<StoredCampaignRecord> {
    const { campaign, role } = await this.requireCampaignAndMembership(userId, campaignId);
    if (role !== 'dm' || campaign.dmUserId !== userId) {
      throw new HttpError(403, 'Only the Dungeon Master can perform this action');
    }
    return campaign;
  }

  public async listForUser(userId: string): Promise<CampaignSummaryDto[]> {
    const items = await this.campaignRepo.listByUser(userId);
    const nameCache = new Map<string, string>();
    const results: CampaignSummaryDto[] = [];

    for (const item of items) {
      const dmDisplayName = await this.resolveDisplayName(item.campaign.dmUserId, nameCache);
      results.push({
        id: item.campaign.id,
        name: item.campaign.name,
        description: item.campaign.description,
        dmUserId: item.campaign.dmUserId,
        dmDisplayName,
        userRole: item.role,
        playerCount: item.playerCount,
        sharedHomebrewEnabled: item.campaign.sharedHomebrewEnabled,
        attendanceEnabled: item.campaign.attendanceEnabled,
        allowPlayersViewSheets: item.campaign.allowPlayersViewSheets,
        createdAt: item.campaign.createdAt.toISOString(),
        updatedAt: item.campaign.updatedAt.toISOString(),
      });
    }

    return results;
  }

  public async getForUser(userId: string, campaignId: string): Promise<CampaignDetailDto> {
    const { campaign, role } = await this.requireCampaignAndMembership(userId, campaignId);
    return this.buildDetailDto(campaign, userId, role);
  }

  public async createForUser(
    userId: string,
    input: CreateCampaignRequest,
  ): Promise<CampaignDetailDto> {
    const inviteCode = generateInviteCode();
    const campaign = await this.campaignRepo.create(userId, input, inviteCode);
    return this.buildDetailDto(campaign, userId, 'dm');
  }

  public async updateForUser(
    userId: string,
    campaignId: string,
    input: UpdateCampaignRequest,
  ): Promise<CampaignDetailDto> {
    await this.requireDm(userId, campaignId);
    const updated = await this.campaignRepo.update(campaignId, input);
    if (!updated) {
      throw new HttpError(404, 'Campaign not found');
    }
    return this.buildDetailDto(updated, userId, 'dm');
  }

  public async deleteForUser(userId: string, campaignId: string): Promise<void> {
    await this.requireDm(userId, campaignId);
    await this.characterRepo.clearCampaignAll(campaignId);
    const deleted = await this.campaignRepo.delete(campaignId);
    if (!deleted) {
      throw new HttpError(404, 'Campaign not found');
    }
  }

  public async leaveCampaign(userId: string, campaignId: string): Promise<void> {
    const { role } = await this.requireCampaignAndMembership(userId, campaignId);
    if (role === 'dm') {
      throw new HttpError(
        400,
        'The Dungeon Master cannot leave their own campaign; delete it instead',
      );
    }
    await this.characterRepo.clearCampaignForUser(campaignId, userId);
    await this.campaignRepo.removeMember(campaignId, userId);
  }

  public async regenerateInviteCode(
    userId: string,
    campaignId: string,
  ): Promise<{ inviteCode: string }> {
    await this.requireDm(userId, campaignId);
    const inviteCode = generateInviteCode();
    const updated = await this.campaignRepo.updateInviteCode(campaignId, inviteCode);
    if (!updated) {
      throw new HttpError(404, 'Campaign not found');
    }
    return { inviteCode: updated.inviteCode };
  }

  public async previewInvite(
    userId: string | null,
    inviteCode: string,
  ): Promise<CampaignInvitePreviewDto> {
    const campaign = await this.campaignRepo.findByInviteCode(inviteCode.trim());
    if (!campaign) {
      throw new HttpError(404, 'Campaign invite link not found or expired');
    }
    const members = await this.campaignRepo.listMembers(campaign.id);
    const nameCache = new Map<string, string>();
    const dmDisplayName = await this.resolveDisplayName(campaign.dmUserId, nameCache);
    const alreadyMember = userId ? members.some((m) => m.userId === userId) : false;

    return {
      id: campaign.id,
      name: campaign.name,
      description: campaign.description,
      dmDisplayName,
      playerCount: members.length,
      sharedHomebrewEnabled: campaign.sharedHomebrewEnabled,
      alreadyMember,
    };
  }

  public async joinByInviteCode(userId: string, inviteCode: string): Promise<CampaignDetailDto> {
    const campaign = await this.campaignRepo.findByInviteCode(inviteCode.trim());
    if (!campaign) {
      throw new HttpError(404, 'Campaign invite link not found or expired');
    }
    const existing = await this.campaignRepo.findMember(campaign.id, userId);
    if (existing) {
      return this.buildDetailDto(campaign, userId, existing.role);
    }
    await this.campaignRepo.addMember(campaign.id, userId, 'player');
    return this.buildDetailDto(campaign, userId, 'player');
  }

  public async assignCharacter(
    userId: string,
    campaignId: string,
    characterId: string,
  ): Promise<CampaignDetailDto> {
    const { campaign, role } = await this.requireCampaignAndMembership(userId, campaignId);
    const character = await this.characterRepo.findByIdAndUser(characterId, userId);
    if (!character) {
      throw new HttpError(404, 'Character not found');
    }
    if (character.campaignId && character.campaignId !== campaignId) {
      throw new HttpError(
        409,
        'This character is already assigned to another campaign. A character can only belong to one campaign at a time.',
      );
    }
    await this.characterRepo.setCampaignId(characterId, campaignId);
    return this.buildDetailDto(campaign, userId, role);
  }

  public async removeCharacter(
    userId: string,
    campaignId: string,
    characterId: string,
  ): Promise<CampaignDetailDto> {
    const { campaign, role } = await this.requireCampaignAndMembership(userId, campaignId);
    const character = await this.characterRepo.findById(characterId);
    if (!character || character.campaignId !== campaignId) {
      throw new HttpError(404, 'Character not found in this campaign');
    }
    if (role !== 'dm' && character.userId !== userId) {
      throw new HttpError(403, 'You can only remove your own characters from this campaign');
    }
    await this.characterRepo.setCampaignId(characterId, null);
    return this.buildDetailDto(campaign, userId, role);
  }

  public async createNote(
    userId: string,
    campaignId: string,
    input: CreateCampaignNoteRequest,
  ): Promise<CampaignNoteDto> {
    await this.requireCampaignAndMembership(userId, campaignId);
    const note = await this.campaignRepo.createNote(campaignId, userId, input);
    const nameCache = new Map<string, string>();
    const authorDisplayName = await this.resolveDisplayName(note.authorUserId, nameCache);
    return {
      id: note.id,
      campaignId: note.campaignId,
      authorUserId: note.authorUserId,
      authorDisplayName,
      title: note.title,
      content: note.content,
      isPrivate: note.isPrivate,
      canEdit: true,
      createdAt: note.createdAt.toISOString(),
      updatedAt: note.updatedAt.toISOString(),
    };
  }

  public async updateNote(
    userId: string,
    campaignId: string,
    noteId: string,
    input: UpdateCampaignNoteRequest,
  ): Promise<CampaignNoteDto> {
    await this.requireCampaignAndMembership(userId, campaignId);
    const existing = await this.campaignRepo.findNoteById(noteId);
    if (!existing || existing.campaignId !== campaignId) {
      throw new HttpError(404, 'Note not found');
    }
    if (existing.authorUserId !== userId) {
      throw new HttpError(403, 'Only the author of this note can edit it');
    }
    const updated = await this.campaignRepo.updateNote(noteId, input);
    if (!updated) {
      throw new HttpError(404, 'Note not found');
    }
    const nameCache = new Map<string, string>();
    const authorDisplayName = await this.resolveDisplayName(updated.authorUserId, nameCache);
    return {
      id: updated.id,
      campaignId: updated.campaignId,
      authorUserId: updated.authorUserId,
      authorDisplayName,
      title: updated.title,
      content: updated.content,
      isPrivate: updated.isPrivate,
      canEdit: true,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  public async deleteNote(userId: string, campaignId: string, noteId: string): Promise<void> {
    await this.requireCampaignAndMembership(userId, campaignId);
    const existing = await this.campaignRepo.findNoteById(noteId);
    if (!existing || existing.campaignId !== campaignId) {
      throw new HttpError(404, 'Note not found');
    }
    if (existing.authorUserId !== userId) {
      throw new HttpError(403, 'Only the author of this note can delete it');
    }
    await this.campaignRepo.deleteNote(noteId);
  }

  public async listAttendance(userId: string, campaignId: string): Promise<AttendanceSessionDto[]> {
    const campaign = await this.requireDm(userId, campaignId);
    if (!campaign.attendanceEnabled) {
      throw new HttpError(400, 'Attendance tracking is not enabled for this campaign');
    }
    const sessions = await this.campaignRepo.listAttendanceSessions(campaignId);
    const nameCache = new Map<string, string>();
    const results: AttendanceSessionDto[] = [];
    for (const session of sessions) {
      results.push(await this.toAttendanceDto(session, nameCache));
    }
    return results;
  }

  public async createAttendance(
    userId: string,
    campaignId: string,
    input: CreateAttendanceSessionRequest,
  ): Promise<AttendanceSessionDto> {
    const campaign = await this.requireDm(userId, campaignId);
    if (!campaign.attendanceEnabled) {
      throw new HttpError(400, 'Attendance tracking is not enabled for this campaign');
    }
    const members = await this.campaignRepo.listMembers(campaignId);
    const memberIds = new Set(members.map((m) => m.userId));
    for (const entry of input.entries) {
      if (!memberIds.has(entry.userId)) {
        throw new HttpError(400, `User ${entry.userId} is not a member of this campaign`);
      }
    }

    const sessionDate = input.sessionDate ?? todayIsoDate();
    const created = await this.campaignRepo.createAttendanceSession(
      campaignId,
      userId,
      sessionDate,
      input.entries,
    );
    return this.toAttendanceDto(created, new Map<string, string>());
  }

  private async toAttendanceDto(
    session: StoredAttendanceSessionRecord,
    nameCache: Map<string, string>,
  ): Promise<AttendanceSessionDto> {
    const entries = [];
    let presentCount = 0;
    for (const e of session.entries) {
      if (e.status === 'present') presentCount += 1;
      entries.push({
        userId: e.userId,
        displayName: await this.resolveDisplayName(e.userId, nameCache),
        status: e.status,
      });
    }
    return {
      id: session.id,
      campaignId: session.campaignId,
      sessionDate: session.sessionDate,
      presentCount,
      totalCount: entries.length,
      entries,
      createdAt: session.createdAt.toISOString(),
    };
  }

  private async buildDetailDto(
    campaign: StoredCampaignRecord,
    viewerUserId: string,
    viewerRole: 'dm' | 'player',
  ): Promise<CampaignDetailDto> {
    const [members, rawCharacters, rawNotes, speciesList, classList] = await Promise.all([
      this.campaignRepo.listMembers(campaign.id),
      this.characterRepo.findByCampaignId(campaign.id),
      this.campaignRepo.listNotes(campaign.id),
      this.rulesRepo.findSpecies(),
      this.rulesRepo.findClasses(),
    ]);

    const nameCache = new Map<string, string>();
    const dmDisplayName = await this.resolveDisplayName(campaign.dmUserId, nameCache);

    const speciesById = new Map(speciesList.map((s) => [s.id, s.name]));
    const classById = new Map(classList.map((c) => [c.id, c.name]));
    const subclassById = new Map<string, string>();
    for (const cls of classList) {
      for (const sc of cls.subclasses) {
        subclassById.set(sc.id, sc.name);
      }
    }

    if (this.homebrewRepo) {
      const ownerIds = new Set<string>([campaign.dmUserId, ...rawCharacters.map((c) => c.userId)]);
      for (const ownerId of ownerIds) {
        const hbEntries = await this.homebrewRepo.listByOwner(ownerId);
        for (const entry of hbEntries) {
          if (entry.type === 'species') speciesById.set(entry.id, entry.name);
          else if (entry.type === 'class') classById.set(entry.id, entry.name);
          else if (entry.type === 'subclass') subclassById.set(entry.id, entry.name);
        }
      }
    }

    const memberDtos = [];
    for (const m of members) {
      memberDtos.push({
        userId: m.userId,
        displayName: await this.resolveDisplayName(m.userId, nameCache),
        role: m.role,
        joinedAt: m.joinedAt.toISOString(),
      });
    }

    const characterDtos: CampaignCharacterDto[] = [];
    for (const ch of rawCharacters) {
      const isOwner = ch.userId === viewerUserId;
      const isDm = viewerRole === 'dm';
      const subclassId = ch.choices.subclassId ?? null;
      characterDtos.push({
        id: ch.id,
        userId: ch.userId,
        ownerDisplayName: await this.resolveDisplayName(ch.userId, nameCache),
        name: ch.name,
        level: ch.level,
        speciesId: ch.speciesId,
        speciesName: speciesById.get(ch.speciesId) ?? ch.speciesId,
        classId: ch.classId,
        className: classById.get(ch.classId) ?? ch.classId,
        subclassId,
        subclassName: subclassId ? (subclassById.get(subclassId) ?? subclassId) : null,
        canView: isDm || isOwner || campaign.allowPlayersViewSheets,
        canEdit: isDm || isOwner,
        canRemove: isDm || isOwner,
      });
    }

    const visibleNotes = rawNotes.filter((n) => !n.isPrivate || n.authorUserId === viewerUserId);
    const noteDtos: CampaignNoteDto[] = [];
    for (const n of visibleNotes) {
      noteDtos.push({
        id: n.id,
        campaignId: n.campaignId,
        authorUserId: n.authorUserId,
        authorDisplayName: await this.resolveDisplayName(n.authorUserId, nameCache),
        title: n.title,
        content: n.content,
        isPrivate: n.isPrivate,
        canEdit: n.authorUserId === viewerUserId,
        createdAt: n.createdAt.toISOString(),
        updatedAt: n.updatedAt.toISOString(),
      });
    }

    return {
      id: campaign.id,
      name: campaign.name,
      description: campaign.description,
      dmUserId: campaign.dmUserId,
      dmDisplayName,
      userRole: viewerRole,
      playerCount: members.length,
      sharedHomebrewEnabled: campaign.sharedHomebrewEnabled,
      attendanceEnabled: campaign.attendanceEnabled,
      allowPlayersViewSheets: campaign.allowPlayersViewSheets,
      inviteCode: campaign.inviteCode,
      members: memberDtos,
      characters: characterDtos,
      notes: noteDtos,
      createdAt: campaign.createdAt.toISOString(),
      updatedAt: campaign.updatedAt.toISOString(),
    };
  }
}
