import type { ClassDto, HomebrewEntryDto, SpeciesDto } from '@magpies-hoard/domain';
import { describe, expect, it, vi } from 'vitest';
import type { IHomebrewModel } from '../../src/models/homebrewModel.js';
import type { IRulesModel } from '../../src/models/rulesModel.js';
import { BuilderViewModel } from '../../src/viewmodels/builderViewModel.js';

const SRD_SPECIES: SpeciesDto[] = [
  {
    id: 'human',
    name: 'Human',
    source: 'srd-2024',
    speedFt: 30,
    size: 'Medium',
    lore: 'Adaptable.',
    artworkKey: null,
    features: [],
    choices: [],
  },
];

const SRD_CLASSES: ClassDto[] = [
  {
    id: 'fighter',
    name: 'Fighter',
    source: 'srd-2024',
    hitDie: 10,
    keyStats: ['STR', 'CON'],
    savingThrowProficiencies: ['STR', 'CON'],
    spellcastingAbility: null,
    spellSlotRecovery: 'none',
    unarmoredDefenseAbility: null,
    lore: 'Master of arms.',
    artworkKey: null,
    features: [],
    subclasses: [],
    choices: [],
  },
];

const HB_SPECIES: HomebrewEntryDto = {
  id: 'hb-species-moonkin',
  ownerUserId: 'user-1',
  source: 'homebrew',
  type: 'species',
  name: 'Moonkin',
  description: 'Fey wanderers.',
  payload: { size: 'Medium', speedFt: 35, traits: [] },
  createdAt: '2026-12-15T00:00:00.000Z',
  updatedAt: '2026-12-15T00:00:00.000Z',
};

const HB_CLASS: HomebrewEntryDto = {
  id: 'hb-class-stormblade',
  ownerUserId: 'user-1',
  source: 'homebrew',
  type: 'class',
  name: 'Stormblade',
  description: 'Wind warrior.',
  payload: { hitDie: 'd10', keyStats: 'STR, CHA', savingThrows: 'STR, CON', spellcasting: 'None' },
  createdAt: '2026-12-15T00:00:00.000Z',
  updatedAt: '2026-12-15T00:00:00.000Z',
};

function createMocks() {
  const rulesModel: IRulesModel = {
    getSpecies: vi.fn().mockResolvedValue(SRD_SPECIES),
    getClasses: vi.fn().mockResolvedValue(SRD_CLASSES),
    getSpells: vi.fn().mockResolvedValue([]),
    getBackgrounds: vi.fn().mockResolvedValue([]),
  };
  const homebrewModel: IHomebrewModel = {
    list: vi.fn().mockImplementation(async (type) => {
      if (type === 'species') return [HB_SPECIES];
      if (type === 'class') return [HB_CLASS];
      return [HB_SPECIES, HB_CLASS];
    }),
    getById: vi.fn().mockResolvedValue(HB_SPECIES),
    delete: vi.fn().mockResolvedValue(undefined),
  };
  return { rulesModel, homebrewModel };
}

describe('BuilderViewModel — Homebrew Species & Classes Toggle', () => {
  it('hides homebrew entries until toggled on, then merges and selects them cleanly', async () => {
    const { rulesModel, homebrewModel } = createMocks();
    const vm = new BuilderViewModel(rulesModel, undefined, undefined, homebrewModel);

    await vm.loadSpecies();
    await vm.loadClasses();

    expect(vm.visibleSpeciesList.map((s) => s.id)).toEqual(['human']);
    expect(vm.visibleClassList.map((c) => c.id)).toEqual(['fighter']);

    await vm.setIncludeHomebrewSpecies(true);
    expect(vm.visibleSpeciesList.map((s) => s.id)).toEqual(['human', 'hb-species-moonkin']);
    vm.selectSpecies('hb-species-moonkin');
    expect(vm.selectedSpecies?.source).toBe('homebrew');
    expect(vm.canContinueFromSpecies).toBe(false);
    vm.setSpeciesChoice('species-language-1', 'elvish');
    vm.setSpeciesChoice('species-language-2', 'draconic');
    expect(vm.canContinueFromSpecies).toBe(true);

    await vm.setIncludeHomebrewClasses(true);
    expect(vm.visibleClassList.map((c) => c.id)).toEqual(['fighter', 'hb-class-stormblade']);
    vm.selectClass('hb-class-stormblade');
    expect(vm.selectedClass?.source).toBe('homebrew');
    expect(vm.canContinueFromClass).toBe(true);
  });

  it('clears homebrew toggles and cached private entries on sign-out reset', async () => {
    const { rulesModel, homebrewModel } = createMocks();
    const vm = new BuilderViewModel(rulesModel, undefined, undefined, homebrewModel);

    await vm.loadSpecies();
    await vm.setIncludeHomebrewSpecies(true);
    await vm.setIncludeHomebrewClasses(true);
    expect(vm.homebrewSpeciesList).toHaveLength(1);
    expect(vm.homebrewClassList).toHaveLength(1);

    vm.clearHomebrewOptions();
    expect(vm.includeHomebrewSpecies).toBe(false);
    expect(vm.includeHomebrewClasses).toBe(false);
    expect(vm.homebrewSpeciesList).toEqual([]);
    expect(vm.homebrewClassList).toEqual([]);
  });
});
