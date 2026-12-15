import type { ClassDto, SpeciesDto } from '@magpies-hoard/domain';
import { describe, expect, it, vi } from 'vitest';
import type { IBuilderCharacterModel } from '../../src/models/characterModel.js';
import type { IDraftStorageModel } from '../../src/models/draftStorageModel.js';
import type { IRulesModel } from '../../src/models/rulesModel.js';
import { BuilderViewModel } from '../../src/viewmodels/builderViewModel.js';

const MOCK_SPECIES: SpeciesDto = {
  id: 'human',
  name: 'Human',
  size: 'Medium',
  speedFt: 30,
  lore: 'Versatile.',
  features: [],
  choices: [],
  source: 'srd-2024',
};

const PALADIN: ClassDto = {
  id: 'paladin',
  name: 'Paladin',
  hitDie: 10,
  keyStats: ['STR', 'CHA'],
  savingThrowProficiencies: ['WIS', 'CHA'],
  armorProficiencies: [],
  weaponProficiencies: [],
  spellcastingAbility: 'CHA',
  lore: 'Oath-bound.',
  features: [],
  choices: [],
  subclasses: [],
  source: 'srd-2024',
};

const WIZARD: ClassDto = {
  id: 'wizard',
  name: 'Wizard',
  hitDie: 6,
  keyStats: ['INT'],
  savingThrowProficiencies: ['INT', 'WIS'],
  armorProficiencies: [],
  weaponProficiencies: [],
  spellcastingAbility: 'INT',
  lore: 'Arcane.',
  features: [],
  choices: [],
  subclasses: [],
  source: 'srd-2024',
};

function createVm() {
  const rulesModel: IRulesModel = {
    getSpecies: vi.fn().mockResolvedValue([MOCK_SPECIES]),
    getClasses: vi.fn().mockResolvedValue([PALADIN, WIZARD]),
    getBackgrounds: vi.fn().mockResolvedValue([]),
    getSpells: vi.fn().mockResolvedValue([]),
    getItems: vi.fn().mockResolvedValue([]),
  };
  const charModel: IBuilderCharacterModel = {
    create: vi.fn(),
  };
  const draftStorage: IDraftStorageModel = {
    save: vi.fn(),
    load: vi.fn().mockReturnValue(null),
    clear: vi.fn(),
  };
  return new BuilderViewModel(rulesModel, charModel, draftStorage);
}

describe('BuilderViewModel — Manage HP (Fixed vs. Rolled per Level)', () => {
  it('updates characterSummary.maxHp when toggling rolled mode and editing per-level rolls, and clamps rolls when switching to a smaller hit die class', async () => {
    const vm = createVm();
    await vm.loadSpecies();
    await vm.loadClasses();

    vm.selectSpecies('human');
    vm.selectClass('paladin');
    vm.setPreviewLevel(3);
    // Default CON is 8 (-1 mod):
    // Fixed Paladin d10 Lv 3: L1 = 10-1=9, L2..3 = 2*(6-1)=10 -> 19
    expect(vm.characterSummary.maxHp).toBe(19);

    vm.setHpMode('rolled');
    vm.setHpRollForLevel(2, 10);
    vm.setHpRollForLevel(3, 9);
    // Rolled: L1 = 9, L2 = 10-1=9, L3 = 9-1=8 -> 26
    expect(vm.characterSummary.maxHp).toBe(26);
    expect(vm.buildCreatePayload().hpMode).toBe('rolled');
    expect(vm.buildCreatePayload().hpRolls).toEqual({ '2': 10, '3': 9 });

    // Switching to Wizard (d6) clamps existing rolls (10, 9) to 6
    vm.selectClass('wizard');
    expect(vm.hpRolls).toEqual({ '2': 6, '3': 6 });
    // Rolled Wizard d6 Lv 3 (CON -1): L1 = 6-1=5, L2 = 6-1=5, L3 = 6-1=5 -> 15
    expect(vm.characterSummary.maxHp).toBe(15);
  });
});
