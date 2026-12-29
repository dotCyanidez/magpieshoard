import { describe, expect, it, vi } from 'vitest';
import { ABILITY_KEYS } from '@magpies-hoard/domain';
import type { IRulesModel } from '../../src/models/rulesModel.js';
import { BuilderViewModel } from '../../src/viewmodels/builderViewModel.js';

const MOCK_BACKGROUNDS = [
  {
    id: 'soldier',
    name: 'Soldier',
    source: 'srd-2024' as const,
    originFeatName: 'Savage Attacker',
    originLore:
      'You began training for war as soon as you reached adulthood and carry little memory of life before taking up arms.',
    features: [
      {
        id: 'soldier-savage-attacker',
        name: 'Savage Attacker',
        summary: 'Roll weapon damage dice twice once per turn and use either total.',
        description:
          'You have trained to deal particularly damaging strikes. Once per turn when you hit a target with a weapon, you can roll the weapon’s damage dice twice and use either roll against the target.',
      },
    ],
    abilityBonusOptions: ['STR', 'DEX', 'CON'] as const,
    skillProficiencies: ['Athletics', 'Intimidation'],
    choices: [
      {
        id: 'soldier-ability-bonus',
        label: 'Ability Score Increase',
        count: 1,
        options: [
          {
            id: 'str-2-con-1',
            label: '+2 STR, +1 CON',
            tooltip: 'Boosts melee attack power and Hit Points.',
          },
          {
            id: 'str-1-dex-1-con-1',
            label: '+1 STR, +1 DEX, +1 CON',
            tooltip: 'Balanced physical resilience across all three soldier stats.',
          },
        ],
      },
    ],
  },
];

function createMockRulesModel(overrides: Partial<IRulesModel> = {}): IRulesModel {
  return {
    getSpecies: vi.fn().mockResolvedValue([]),
    getClasses: vi.fn().mockResolvedValue([]),
    getSpells: vi.fn().mockResolvedValue([]),
    getBackgrounds: vi.fn().mockResolvedValue(MOCK_BACKGROUNDS),
    ...overrides,
  } as IRulesModel;
}

describe('BuilderViewModel — Step IV: Point Buy Abilities & Derived Breakdown', () => {
  it('initializes all 6 abilities at baseScore 8 with 0 spent, 27 remaining, and canContinueFromAbilities true', () => {
    const vm = new BuilderViewModel(createMockRulesModel());

    for (const key of ABILITY_KEYS) {
      expect(vm.abilityScores[key].baseScore).toBe(8);
      expect(vm.abilityScores[key].bonus).toBe(0);
      expect(vm.abilityScores[key].otherModifier).toBe(0);
      expect(vm.abilityScores[key].overrideScore).toBeNull();
    }

    expect(vm.pointsSpent).toBe(0);
    expect(vm.pointsRemaining).toBe(27);
    expect(vm.canContinueFromAbilities).toBe(true);
  });

  it('incrementAbility("STR") increments from 8 up to 15 and refuses to exceed 15', () => {
    const vm = new BuilderViewModel(createMockRulesModel());

    vm.incrementAbility('STR');
    expect(vm.abilityScores.STR.baseScore).toBe(9);
    expect(vm.pointsSpent).toBe(1);
    expect(vm.pointsRemaining).toBe(26);

    // Increment 6 more times to reach 15 (9 -> 10 -> 11 -> 12 -> 13 -> 14 -> 15)
    for (let i = 0; i < 6; i += 1) {
      vm.incrementAbility('STR');
    }
    expect(vm.abilityScores.STR.baseScore).toBe(15);
    expect(vm.pointsSpent).toBe(9);
    expect(vm.pointsRemaining).toBe(18);

    // Attempting to exceed 15 is a no-op
    vm.incrementAbility('STR');
    expect(vm.abilityScores.STR.baseScore).toBe(15);
    expect(vm.pointsSpent).toBe(9);
    expect(vm.pointsRemaining).toBe(18);
  });

  it('enforces the 27-point budget cap when remaining points are insufficient for the next step', () => {
    const vm = new BuilderViewModel(createMockRulesModel());

    // Spend 26 points: STR 15 (9) + DEX 15 (9) + CON 13 (5) + INT 11 (3) = 26 spent, 1 remaining
    for (let i = 0; i < 7; i += 1) vm.incrementAbility('STR');
    for (let i = 0; i < 7; i += 1) vm.incrementAbility('DEX');
    for (let i = 0; i < 5; i += 1) vm.incrementAbility('CON');
    for (let i = 0; i < 3; i += 1) vm.incrementAbility('INT');

    expect(vm.pointsSpent).toBe(26);
    expect(vm.pointsRemaining).toBe(1);
    expect(vm.abilityScores.CON.baseScore).toBe(13);

    // 13 -> 14 costs 2 points, but only 1 point remains -> must be a no-op
    vm.incrementAbility('CON');
    expect(vm.abilityScores.CON.baseScore).toBe(13);
    expect(vm.pointsSpent).toBe(26);
    expect(vm.pointsRemaining).toBe(1);

    // 8 -> 9 costs 1 point -> still allowed
    vm.incrementAbility('WIS');
    expect(vm.abilityScores.WIS.baseScore).toBe(9);
    expect(vm.pointsSpent).toBe(27);
    expect(vm.pointsRemaining).toBe(0);
  });

  it('decrementAbility("STR") decrements down to 8 and stops at 8', () => {
    const vm = new BuilderViewModel(createMockRulesModel());

    vm.incrementAbility('STR');
    vm.incrementAbility('STR');
    expect(vm.abilityScores.STR.baseScore).toBe(10);

    vm.decrementAbility('STR');
    expect(vm.abilityScores.STR.baseScore).toBe(9);

    vm.decrementAbility('STR');
    expect(vm.abilityScores.STR.baseScore).toBe(8);
    expect(vm.pointsSpent).toBe(0);
    expect(vm.pointsRemaining).toBe(27);

    // Attempting to go below 8 is a no-op
    vm.decrementAbility('STR');
    expect(vm.abilityScores.STR.baseScore).toBe(8);
    expect(vm.pointsSpent).toBe(0);
    expect(vm.pointsRemaining).toBe(27);
  });

  it('setAbilityOtherModifier("STR", ...) updates derivedAbilities.STR.totalScore and clamps to -10..10', () => {
    const vm = new BuilderViewModel(createMockRulesModel());

    vm.setAbilityOtherModifier('STR', 2);
    expect(vm.abilityScores.STR.otherModifier).toBe(2);
    expect(vm.derivedAbilities.STR.totalScore).toBe(10);

    vm.setAbilityOtherModifier('STR', 25);
    expect(vm.abilityScores.STR.otherModifier).toBe(10);
    expect(vm.derivedAbilities.STR.totalScore).toBe(18);

    vm.setAbilityOtherModifier('STR', -25);
    expect(vm.abilityScores.STR.otherModifier).toBe(-10);
  });

  it('setAbilityOverrideScore("INT", 19) overrides totalScore to 19 (+4) and null restores calculated total', () => {
    const vm = new BuilderViewModel(createMockRulesModel());

    vm.setAbilityOverrideScore('INT', 19);
    expect(vm.abilityScores.INT.overrideScore).toBe(19);
    expect(vm.derivedAbilities.INT.totalScore).toBe(19);
    expect(vm.derivedAbilities.INT.modifier).toBe(4);

    vm.setAbilityOverrideScore('INT', null);
    expect(vm.abilityScores.INT.overrideScore).toBeNull();
    expect(vm.derivedAbilities.INT.totalScore).toBe(8);
    expect(vm.derivedAbilities.INT.modifier).toBe(-1);
  });

  it('applyStandardArray() sets [15, 14, 13, 12, 10, 8] with 27 spent and 0 remaining', () => {
    const vm = new BuilderViewModel(createMockRulesModel());

    vm.applyStandardArray();

    expect([
      vm.abilityScores.STR.baseScore,
      vm.abilityScores.DEX.baseScore,
      vm.abilityScores.CON.baseScore,
      vm.abilityScores.INT.baseScore,
      vm.abilityScores.WIS.baseScore,
      vm.abilityScores.CHA.baseScore,
    ]).toEqual([15, 14, 13, 12, 10, 8]);
    expect(vm.pointsSpent).toBe(27);
    expect(vm.pointsRemaining).toBe(0);
  });

  it('syncs background ability bonuses when selecting Soldier and choosing str-2-con-1', async () => {
    const vm = new BuilderViewModel(createMockRulesModel());
    await vm.loadBackgrounds();

    vm.selectBackground('soldier');
    vm.setBackgroundChoice('soldier-ability-bonus', 'str-2-con-1');

    expect(vm.abilityScores.STR.bonus).toBe(2);
    expect(vm.abilityScores.CON.bonus).toBe(1);
    expect(vm.abilityScores.DEX.bonus).toBe(0);
    expect(vm.derivedAbilities.STR.totalScore).toBe(10);
    expect(vm.derivedAbilities.CON.totalScore).toBe(9);
  });

  it('allows stepping and directly setting base scores between 3 and 18 without 27-point cap in manual mode', () => {
    const vm = new BuilderViewModel(createMockRulesModel());
    vm.setAbilityMode('manual');

    for (let i = 0; i < 12; i++) vm.incrementAbility('STR');
    for (let i = 0; i < 12; i++) vm.incrementAbility('CON');
    for (let i = 0; i < 10; i++) vm.decrementAbility('INT');

    expect(vm.abilityScores.STR.baseScore).toBe(18);
    expect(vm.abilityScores.CON.baseScore).toBe(18);
    expect(vm.abilityScores.INT.baseScore).toBe(3);

    vm.setAbilityBaseScore('DEX', 16);
    expect(vm.abilityScores.DEX.baseScore).toBe(16);
    vm.setAbilityBaseScore('WIS', 25);
    expect(vm.abilityScores.WIS.baseScore).toBe(18);
    vm.setAbilityBaseScore('CHA', 1);
    expect(vm.abilityScores.CHA.baseScore).toBe(3);
    expect(vm.canContinueFromAbilities).toBe(true);
  });

  it('starts Standard Array at 0 (preserving bonuses), removes chosen values from other stats, supports clearing, and requires all 6 values to continue', async () => {
    const vm = new BuilderViewModel(createMockRulesModel());
    await vm.loadBackgrounds();
    vm.selectBackground('soldier');
    vm.setBackgroundChoice('soldier-ability-bonus', 'str-2-con-1');

    vm.setAbilityMode('standard');

    for (const key of ABILITY_KEYS) {
      expect(vm.abilityScores[key].baseScore).toBe(0);
    }
    expect(vm.derivedAbilities.STR.totalScore).toBe(2);
    expect(vm.derivedAbilities.CON.totalScore).toBe(1);
    expect(vm.derivedAbilities.DEX.totalScore).toBe(0);
    expect(vm.standardArrayAssignedCount).toBe(0);
    expect(vm.standardArrayRemainingValues).toEqual([8, 10, 12, 13, 14, 15]);
    expect(vm.canContinueFromAbilities).toBe(false);

    // Stepping via +/- is disabled in Standard Array
    vm.incrementAbility('STR');
    expect(vm.abilityScores.STR.baseScore).toBe(0);

    // Pick 10 on STR -> cannot pick 10 on DEX
    vm.setAbilityBaseScore('STR', 10);
    expect(vm.abilityScores.STR.baseScore).toBe(10);
    expect(vm.standardArrayRemainingValues).toEqual([8, 12, 13, 14, 15]);

    vm.setAbilityBaseScore('DEX', 10);
    expect(vm.abilityScores.DEX.baseScore).toBe(0);

    // Clear STR back to 0 -> 10 becomes available again
    vm.setAbilityBaseScore('STR', 0);
    expect(vm.abilityScores.STR.baseScore).toBe(0);
    expect(vm.standardArrayRemainingValues).toEqual([8, 10, 12, 13, 14, 15]);

    // Assign all 6 values -> canContinueFromAbilities becomes true
    vm.setAbilityBaseScore('STR', 15);
    vm.setAbilityBaseScore('DEX', 12);
    vm.setAbilityBaseScore('CON', 14);
    vm.setAbilityBaseScore('INT', 8);
    vm.setAbilityBaseScore('WIS', 10);
    vm.setAbilityBaseScore('CHA', 13);

    expect(vm.standardArrayAssignedCount).toBe(6);
    expect(vm.standardArrayRemainingValues).toEqual([]);
    expect(vm.canContinueFromAbilities).toBe(true);
  });

  it('supports direct Point Buy dropdown selection with spending, refunding, and budget enforcement', () => {
    const vm = new BuilderViewModel(createMockRulesModel());

    // Raise STR from 8 to 15 (-9 points -> 18 remaining)
    vm.setAbilityBaseScore('STR', 15);
    expect(vm.abilityScores.STR.baseScore).toBe(15);
    expect(vm.pointsSpent).toBe(9);
    expect(vm.pointsRemaining).toBe(18);

    // Raise DEX and CON to 15 (-18 points -> 0 remaining)
    vm.setAbilityBaseScore('DEX', 15);
    vm.setAbilityBaseScore('CON', 15);
    expect(vm.pointsRemaining).toBe(0);

    // Cannot raise INT when 0 points remain
    vm.setAbilityBaseScore('INT', 9);
    expect(vm.abilityScores.INT.baseScore).toBe(8);

    // Lower STR from 15 to 12 (+5 points refunded -> 5 remaining)
    vm.setAbilityBaseScore('STR', 12);
    expect(vm.abilityScores.STR.baseScore).toBe(12);
    expect(vm.pointsRemaining).toBe(5);

    // Now raising INT to 13 (-5 points) succeeds
    vm.setAbilityBaseScore('INT', 13);
    expect(vm.abilityScores.INT.baseScore).toBe(13);
    expect(vm.pointsRemaining).toBe(0);
  });

  it('normalizes unassigned Standard Array 0 scores to 8 when switching to manual mode', () => {
    const vm = new BuilderViewModel(createMockRulesModel());
    vm.setAbilityMode('standard');
    vm.setAbilityBaseScore('STR', 15);

    vm.setAbilityMode('manual');
    expect(vm.abilityScores.STR.baseScore).toBe(15);
    expect(vm.abilityScores.DEX.baseScore).toBe(8);
    expect(vm.canContinueFromAbilities).toBe(true);
  });

  it('blocks finishAndOpenSheet when Standard Array has unassigned scores and clears error once resolved', async () => {
    const vm = new BuilderViewModel(createMockRulesModel());
    vm.setAbilityMode('standard');
    vm.setAbilityBaseScore('STR', 15);

    const resLoggedOut = await vm.finishAndOpenSheet(false);
    expect(resLoggedOut.status).toBe('error');
    expect(vm.error).toMatch(/Assign all 6 Standard Array/i);

    const resLoggedIn = await vm.finishAndOpenSheet(true);
    expect(resLoggedIn.status).toBe('error');

    vm.setAbilityBaseScore('DEX', 14);
    vm.setAbilityBaseScore('CON', 13);
    vm.setAbilityBaseScore('INT', 12);
    vm.setAbilityBaseScore('WIS', 10);
    vm.setAbilityBaseScore('CHA', 8);
    expect(vm.error).toBeNull();
    expect(vm.canContinueFromAbilities).toBe(true);
  });
});
