import { describe, expect, it, vi } from 'vitest';
import type { IHomebrewModel } from '../../src/models/homebrewModel.js';
import { HomebrewViewModel } from '../../src/viewmodels/homebrewViewModel.js';

const EXPECTED_BLUEPRINTS = [
  {
    number: '01',
    type: 'species',
    badge: 'Lineage & Traits',
    title: 'Species',
    ctaLabel: 'Create Species →',
    creatorRoute: '/homebrew/new/species',
  },
  {
    number: '02',
    type: 'class',
    badge: 'L1–20 Chassis ★',
    title: 'Full Class',
    ctaLabel: 'Create Full Class →',
    creatorRoute: '/homebrew/new/class',
  },
  {
    number: '03',
    type: 'subclass',
    badge: 'L3+ Archetype',
    title: 'Subclass',
    ctaLabel: 'Create Subclass →',
    creatorRoute: '/homebrew/new/subclass',
  },
  {
    number: '04',
    type: 'background',
    badge: 'Origin & Story',
    title: 'Background',
    ctaLabel: 'Create Background →',
    creatorRoute: '/homebrew/new/background',
  },
  {
    number: '05',
    type: 'item',
    badge: 'Gear & Relics',
    title: 'Magic Item',
    ctaLabel: 'Create Magic Item →',
    creatorRoute: '/homebrew/new/item',
  },
  {
    number: '06',
    type: 'feat',
    badge: 'Origin & General',
    title: 'Feat',
    ctaLabel: 'Create Feat →',
    creatorRoute: '/homebrew/new/feat',
  },
] as const;

function createMockHomebrewModel(overrides: Partial<IHomebrewModel> = {}): IHomebrewModel {
  return {
    list: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

describe('HomebrewViewModel — HB-01 Choose Homebrew Type', () => {
  it('exposes all 6 homebrew blueprints in exact order with required metadata and creator routes', () => {
    const vm = new HomebrewViewModel(createMockHomebrewModel());

    expect(vm.blueprints).toHaveLength(6);
    expect(vm.blueprints.map((bp) => bp.type)).toEqual([
      'species',
      'class',
      'subclass',
      'background',
      'item',
      'feat',
    ]);

    EXPECTED_BLUEPRINTS.forEach((expected, index) => {
      const actual = vm.blueprints[index];
      expect(actual).toMatchObject(expected);
      expect(typeof actual.description).toBe('string');
      expect(actual.description.trim().length).toBeGreaterThan(0);
    });
  });

  it('initializes selectedCreationType to null and exposes blueprints and selectedCreationType in getSnapshot()', () => {
    const vm = new HomebrewViewModel(createMockHomebrewModel());

    expect(vm.selectedCreationType).toBeNull();

    const snapshot = vm.getSnapshot();
    expect(snapshot.blueprints).toEqual(vm.blueprints);
    expect(snapshot.selectedCreationType).toBeNull();
  });

  it('selectCreationType() updates selectedCreationType, reflects in getSnapshot(), and notifies subscribers', () => {
    const vm = new HomebrewViewModel(createMockHomebrewModel());
    const listener = vi.fn();
    vm.subscribe(listener);

    vm.selectCreationType('species');
    expect(vm.selectedCreationType).toBe('species');
    expect(vm.getSnapshot().selectedCreationType).toBe('species');
    expect(listener).toHaveBeenCalledTimes(1);

    vm.selectCreationType('feat');
    expect(vm.selectedCreationType).toBe('feat');
    expect(vm.getSnapshot().selectedCreationType).toBe('feat');
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('clearSelectedCreationType() resets selectedCreationType to null, reflects in getSnapshot(), and notifies subscribers', () => {
    const vm = new HomebrewViewModel(createMockHomebrewModel());
    vm.selectCreationType('class');
    expect(vm.selectedCreationType).toBe('class');

    const listener = vi.fn();
    vm.subscribe(listener);

    vm.clearSelectedCreationType();
    expect(vm.selectedCreationType).toBeNull();
    expect(vm.getSnapshot().selectedCreationType).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('stops notifying unsubscribed listeners when selectCreationType() or clearSelectedCreationType() is called', () => {
    const vm = new HomebrewViewModel(createMockHomebrewModel());
    const listener = vi.fn();

    const unsubscribe = vm.subscribe(listener);
    vm.selectCreationType('item');
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    vm.clearSelectedCreationType();
    vm.selectCreationType('subclass');
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
