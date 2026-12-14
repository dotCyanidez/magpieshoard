import type { CreateHomebrewRequest, HomebrewEntryDto } from '@magpies-hoard/domain';
import { describe, expect, it, vi } from 'vitest';
import type { IHomebrewModel, IWriteHomebrewModel } from '../../src/models/homebrewModel';
import { FeatCreatorViewModel } from '../../src/viewmodels/featCreatorViewModel';
import { HomebrewViewModel } from '../../src/viewmodels/homebrewViewModel';
import { SpeciesCreatorViewModel } from '../../src/viewmodels/speciesCreatorViewModel';

const SAMPLE_SPECIES_ENTRY: HomebrewEntryDto = {
  id: 'hb-species-1',
  ownerUserId: 'user-a',
  type: 'species',
  name: 'Starborn',
  shortDescription: 'Celestial wanderers',
  description: 'Born among the stars.',
  payload: {
    size: 'Medium',
    speedFt: 35,
    creatureType: 'Celestial',
    hasSubspecies: false,
    traits: [
      {
        id: 't-1',
        name: 'Starlight Vision',
        description: 'See in the dark.',
        attachments: {
          prerequisites: [],
          options: [],
          modifiers: [],
          spells: [],
          actions: [],
          creatures: [],
        },
      },
    ],
  },
  source: 'homebrew',
  createdAt: '2026-12-14T00:00:00.000Z',
  updatedAt: '2026-12-14T00:00:00.000Z',
};

describe('Homebrew QA Fixes — Edit, Sign-Out Reset & Auth Handling', () => {
  it('hydrates SpeciesCreatorViewModel for edit and calls update() instead of create()', async () => {
    const create = vi.fn<IWriteHomebrewModel['create']>();
    const update = vi.fn<NonNullable<IWriteHomebrewModel['update']>>(
      async (id: string, input: CreateHomebrewRequest) => ({
        ...SAMPLE_SPECIES_ENTRY,
        id,
        name: input.name,
        description: input.description,
      }),
    );

    const vm = new SpeciesCreatorViewModel({ create, update });
    vm.loadForEdit(SAMPLE_SPECIES_ENTRY);

    expect(vm.editingId).toBe('hb-species-1');
    expect(vm.draft.name).toBe('Starborn');
    expect(vm.draft.speedFt).toBe(35);
    expect(vm.draft.traits).toHaveLength(1);

    vm.updateIdentity({ name: 'Starborn Revised' });
    const saved = await vm.saveSpecies();

    expect(create).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledTimes(1);
    expect(update.mock.calls[0]?.[0]).toBe('hb-species-1');
    expect(saved?.name).toBe('Starborn Revised');
    expect(vm.editingId).toBeNull();
  });

  it('hydrates FeatCreatorViewModel for edit and calls update() instead of create()', async () => {
    const create = vi.fn<IWriteHomebrewModel['create']>();
    const update = vi.fn<NonNullable<IWriteHomebrewModel['update']>>(
      async (id: string, input: CreateHomebrewRequest) => ({
        id,
        ownerUserId: 'user-a',
        type: 'feat',
        name: input.name,
        shortDescription: input.shortDescription,
        description: input.description,
        payload: input.payload,
        source: 'homebrew',
        createdAt: '2026-12-14T00:00:00.000Z',
        updatedAt: '2026-12-14T00:00:00.000Z',
      }),
    );

    const vm = new FeatCreatorViewModel({ create, update });
    vm.loadForEdit({
      id: 'hb-feat-1',
      ownerUserId: 'user-a',
      type: 'feat',
      name: 'Magpie Reflex',
      shortDescription: 'Quick hands',
      description: 'Quick hands in combat.',
      payload: {
        prerequisites: [],
        options: [],
        modifiers: [],
        spells: [],
        actions: [],
        creatures: [],
      },
      source: 'homebrew',
      createdAt: '2026-12-14T00:00:00.000Z',
      updatedAt: '2026-12-14T00:00:00.000Z',
    });

    expect(vm.getSnapshot().draft.name).toBe('Magpie Reflex');
    vm.updateIdentity({ name: 'Magpie Reflex II' });
    const saved = await vm.saveFeat();

    expect(create).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledTimes(1);
    expect(saved?.name).toBe('Magpie Reflex II');
  });

  it('sets authRequired instead of raw error on 401 and clears items on reset()', async () => {
    const list = vi
      .fn<IHomebrewModel['list']>()
      .mockRejectedValueOnce(new Error('Not authenticated'))
      .mockResolvedValueOnce([SAMPLE_SPECIES_ENTRY]);

    const vm = new HomebrewViewModel({ list });

    await vm.loadHomebrew();
    expect(vm.authRequired).toBe(true);
    expect(vm.error).toBeNull();
    expect(vm.items).toEqual([]);

    await vm.loadHomebrew();
    expect(vm.authRequired).toBe(false);
    expect(vm.items).toHaveLength(1);

    vm.reset();
    expect(vm.items).toEqual([]);
    expect(vm.authRequired).toBe(false);
    expect(vm.error).toBeNull();
  });
});
