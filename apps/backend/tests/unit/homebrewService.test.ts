import type { CreateHomebrewRequest, HomebrewEntryDto } from '@magpies-hoard/domain';
import { describe, expect, it, vi } from 'vitest';
import { HttpError } from '../../src/middleware/errorHandler.js';
import type { IHomebrewRepository } from '../../src/repositories/homebrewRepository.js';
import { HomebrewService } from '../../src/services/homebrewService.js';

function makeEntry(overrides: Partial<HomebrewEntryDto> = {}): HomebrewEntryDto {
  return {
    id: 'hb-entry-1',
    ownerUserId: 'user-a-uuid',
    source: 'homebrew',
    type: 'species',
    name: 'Starlight Kenku',
    shortDescription: 'Celestial corvid folk.',
    description: 'Kenku touched by astral starlight.',
    templateSourceId: 'elf',
    payload: { speedFt: 30, size: 'Medium' },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeInput(overrides: Partial<CreateHomebrewRequest> = {}): CreateHomebrewRequest {
  return {
    type: 'species',
    name: 'Starlight Kenku',
    shortDescription: 'Celestial corvid folk.',
    description: 'Kenku touched by astral starlight.',
    templateSourceId: 'elf',
    payload: { speedFt: 30, size: 'Medium' },
    ...overrides,
  };
}

function createMockRepo() {
  const repo: IHomebrewRepository = {
    listByOwner: vi.fn(),
    findByIdForOwner: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
  return repo;
}

describe('HomebrewService', () => {
  describe('list', () => {
    it('delegates to repository.listByOwner without type filter', async () => {
      const repo = createMockRepo();
      const entries = [makeEntry(), makeEntry({ id: 'hb-entry-2', type: 'item', name: 'Relic' })];
      vi.mocked(repo.listByOwner).mockResolvedValue(entries);

      const service = new HomebrewService(repo);
      const result = await service.list('user-a-uuid');

      expect(repo.listByOwner).toHaveBeenCalledWith('user-a-uuid', undefined);
      expect(result).toEqual(entries);
    });

    it('delegates to repository.listByOwner with a specific HomebrewType filter', async () => {
      const repo = createMockRepo();
      const items = [makeEntry({ id: 'hb-item-1', type: 'item', name: 'Relic' })];
      vi.mocked(repo.listByOwner).mockResolvedValue(items);

      const service = new HomebrewService(repo);
      const result = await service.list('user-a-uuid', 'item');

      expect(repo.listByOwner).toHaveBeenCalledWith('user-a-uuid', 'item');
      expect(result).toEqual(items);
    });
  });

  describe('getById', () => {
    it('returns the owned entry when found', async () => {
      const repo = createMockRepo();
      const entry = makeEntry();
      vi.mocked(repo.findByIdForOwner).mockResolvedValue(entry);

      const service = new HomebrewService(repo);
      const result = await service.getById('hb-entry-1', 'user-a-uuid');

      expect(repo.findByIdForOwner).toHaveBeenCalledWith('hb-entry-1', 'user-a-uuid');
      expect(result).toEqual(entry);
    });

    it('throws HttpError 404 when entry does not exist or belongs to another user', async () => {
      const repo = createMockRepo();
      vi.mocked(repo.findByIdForOwner).mockResolvedValue(null);

      const service = new HomebrewService(repo);

      await expect(service.getById('missing-id', 'user-b-uuid')).rejects.toThrow(HttpError);
      await expect(service.getById('missing-id', 'user-b-uuid')).rejects.toMatchObject({
        statusCode: 404,
      });
      expect(repo.findByIdForOwner).toHaveBeenCalledWith('missing-id', 'user-b-uuid');
    });
  });

  describe('create', () => {
    it('delegates to repository.create and returns created HomebrewEntryDto', async () => {
      const repo = createMockRepo();
      const input = makeInput();
      const created = makeEntry();
      vi.mocked(repo.create).mockResolvedValue(created);

      const service = new HomebrewService(repo);
      const result = await service.create('user-a-uuid', input);

      expect(repo.create).toHaveBeenCalledWith('user-a-uuid', input);
      expect(result).toEqual(created);
      expect(result.source).toBe('homebrew');
    });
  });

  describe('update', () => {
    it('returns updated HomebrewEntryDto when owned entry exists', async () => {
      const repo = createMockRepo();
      const input = makeInput({ name: 'Ascended Kenku' });
      const updated = makeEntry({
        name: 'Ascended Kenku',
        updatedAt: '2026-01-02T00:00:00.000Z',
      });
      vi.mocked(repo.update).mockResolvedValue(updated);

      const service = new HomebrewService(repo);
      const result = await service.update('hb-entry-1', 'user-a-uuid', input);

      expect(repo.update).toHaveBeenCalledWith('hb-entry-1', 'user-a-uuid', input);
      expect(result).toEqual(updated);
    });

    it('throws HttpError 404 when entry does not exist or belongs to another user', async () => {
      const repo = createMockRepo();
      const input = makeInput({ name: 'Hijacked' });
      vi.mocked(repo.update).mockResolvedValue(null);

      const service = new HomebrewService(repo);

      await expect(service.update('hb-entry-1', 'user-b-uuid', input)).rejects.toThrow(HttpError);
      await expect(service.update('hb-entry-1', 'user-b-uuid', input)).rejects.toMatchObject({
        statusCode: 404,
      });
      expect(repo.update).toHaveBeenCalledWith('hb-entry-1', 'user-b-uuid', input);
    });
  });

  describe('delete', () => {
    it('resolves when repository.delete returns true', async () => {
      const repo = createMockRepo();
      vi.mocked(repo.delete).mockResolvedValue(true);

      const service = new HomebrewService(repo);
      await expect(service.delete('hb-entry-1', 'user-a-uuid')).resolves.toBeUndefined();
      expect(repo.delete).toHaveBeenCalledWith('hb-entry-1', 'user-a-uuid');
    });

    it('throws HttpError 404 when repository.delete returns false', async () => {
      const repo = createMockRepo();
      vi.mocked(repo.delete).mockResolvedValue(false);

      const service = new HomebrewService(repo);

      await expect(service.delete('hb-entry-1', 'user-b-uuid')).rejects.toThrow(HttpError);
      await expect(service.delete('hb-entry-1', 'user-b-uuid')).rejects.toMatchObject({
        statusCode: 404,
      });
      expect(repo.delete).toHaveBeenCalledWith('hb-entry-1', 'user-b-uuid');
    });
  });
});
