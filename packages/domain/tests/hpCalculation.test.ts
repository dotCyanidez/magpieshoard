import {
  CombatCalculator,
  calculateMaxHp,
  createDefaultAbilityScores,
  deriveCharacterSummary,
} from '../src/index.js';
import { describe, expect, it } from 'vitest';

describe('HP Calculation Mode (Fixed vs. Rolled per Level)', () => {
  const combat = new CombatCalculator();

  it('uses standard fixed average by default and when hpMode is fixed', () => {
    // d10, Lv 4, CON +2: L1 = 12, L2..4 = 3 * (6 + 2) = 24 -> 36
    expect(combat.calculateMaxHp(10, 4, 2, 0, 'fixed')).toBe(36);
    expect(calculateMaxHp({ hitDie: 10, level: 4, conModifier: 2, hpMode: 'fixed' })).toBe(36);
  });

  it('sums Level 1 max hit die plus per-level rolled values for levels 2..N', () => {
    // d10, Lv 4, CON +2, rolls {2: 9, 3: 3, 4: 10}:
    // L1: 10+2=12, L2: 9+2=11, L3: 3+2=5, L4: 10+2=12 -> 40
    const maxHp = combat.calculateMaxHp(10, 4, 2, 0, 'rolled', { '2': 9, '3': 3, '4': 10 });
    expect(maxHp).toBe(40);
  });

  it('clamps out-of-range rolls to 1..hitDie, falls back to fixed for missing levels, and enforces min 1 HP per level', () => {
    // d6, Lv 3, CON -3, rolls {2: 99 -> clamped to 6, 3: missing -> fixed 4}:
    // L1: max(1, 6-3)=3, L2: max(1, 6-3)=3, L3: max(1, 4-3)=1 -> 7
    expect(combat.calculateMaxHp(6, 3, -3, 0, 'rolled', { '2': 99 })).toBe(7);

    // d6, Lv 2, CON -4, roll 1 -> L1: max(1, 2)=2, L2: max(1, 1-4)=1 -> 3
    expect(combat.calculateMaxHp(6, 2, -4, 0, 'rolled', { '2': 1 })).toBe(3);
  });

  it('passes hpMode and hpRolls through deriveCharacterSummary with bonus HP per level', () => {
    const abilities = createDefaultAbilityScores();
    abilities.CON = { ...abilities.CON, baseScore: 14 }; // +2 mod
    const summary = deriveCharacterSummary({
      level: 3,
      hitDie: 10,
      speedFt: 30,
      abilities,
      savingThrowProficiencies: ['WIS', 'CHA'],
      skillProficiencies: [],
      hpBonusPerLevel: 1, // e.g., Dwarven Toughness
      hpMode: 'rolled',
      hpRolls: { '2': 8, '3': 5 },
    });
    // L1: 10+2+1=13, L2: 8+2+1=11, L3: 5+2+1=8 -> 32
    expect(summary.maxHp).toBe(32);
  });
});
