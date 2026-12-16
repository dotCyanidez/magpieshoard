import type { AbilityKey } from '@magpies-hoard/domain';
import { GoldHoverTip } from './GoldHoverTip';

export interface CompactAbilityCardProps {
  ability: AbilityKey;
  totalScore: number;
  modifier: number;
}

const ABILITY_FULL_NAMES: Readonly<Record<AbilityKey, string>> = {
  STR: 'STRENGTH',
  DEX: 'DEXTERITY',
  CON: 'CONSTITUTION',
  INT: 'INTELLIGENCE',
  WIS: 'WISDOM',
  CHA: 'CHARISMA',
};

const ABILITY_TOOLTIPS: Readonly<Record<AbilityKey, string>> = {
  STR: 'Strength — Athletics, melee strikes, carrying capacity, and raw physical force.',
  DEX: 'Dexterity — Initiative, Stealth, Acrobatics, Armor Class, and nimble reflexes.',
  CON: 'Constitution — Scaling Hit Points, stamina, concentration, and endurance.',
  INT: 'Intelligence — Arcane knowledge, Investigation, History, and deductive recall.',
  WIS: 'Wisdom — Perception, Survival, Insight, and situational awareness.',
  CHA: 'Charisma — Persuasion, Performance, Intimidation, and force of presence.',
};

function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

export function CompactAbilityCard({ ability, totalScore, modifier }: CompactAbilityCardProps) {
  const isPositive = modifier > 0;
  return (
    <GoldHoverTip tip={ABILITY_TOOLTIPS[ability]} placement="top" block>
      <div
        className={
          isPositive ? 'mh-compact-ability mh-compact-ability--gold' : 'mh-compact-ability'
        }
        tabIndex={0}
      >
        <div className="mh-compact-ability__head">
          <span className="mh-compact-ability__name">{ABILITY_FULL_NAMES[ability]}</span>
          <span className="mh-compact-ability__key">{ability}</span>
        </div>
        <span
          className={
            isPositive
              ? 'mh-compact-ability__mod mh-compact-ability__mod--gold'
              : 'mh-compact-ability__mod'
          }
        >
          {formatSigned(modifier)}
        </span>
        <span
          className={
            isPositive
              ? 'mh-compact-ability__score mh-compact-ability__score--gold'
              : 'mh-compact-ability__score'
          }
        >
          {totalScore}
        </span>
      </div>
    </GoldHoverTip>
  );
}
