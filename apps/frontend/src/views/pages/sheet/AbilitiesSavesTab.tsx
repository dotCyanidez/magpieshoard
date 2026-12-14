import {
  ABILITY_KEYS,
  SRD_SKILLS,
  type AbilityKey,
  type BackgroundDto,
  type DerivedCharacterStatsDto,
  type SkillKey,
  type SpeciesDto,
} from '@magpies-hoard/domain';
import { GoldHoverTip } from '../../components/GoldHoverTip';

export interface AbilitiesSavesTabProps {
  derived: DerivedCharacterStatsDto;
  species?: SpeciesDto | null;
  background?: BackgroundDto | null;
  disabled?: boolean;
  onToggleSavingThrow: (ability: AbilityKey) => void;
}

const ABILITY_NAMES: Readonly<Record<AbilityKey, string>> = {
  STR: 'Strength',
  DEX: 'Dexterity',
  CON: 'Constitution',
  INT: 'Intelligence',
  WIS: 'Wisdom',
  CHA: 'Charisma',
};

const ABILITY_SHORT_CASE: Readonly<Record<AbilityKey, string>> = {
  STR: 'Str',
  DEX: 'Dex',
  CON: 'Con',
  INT: 'Int',
  WIS: 'Wis',
  CHA: 'Cha',
};

const SAVE_TOOLTIPS: Readonly<Record<AbilityKey, string>> = {
  STR: 'Strength Save — Resisting shoves, grapples, and effects that try to knock you down. Click to toggle proficiency.',
  DEX: 'Dexterity Save — Dodging fireballs, dragon breath, and sudden traps. Click to toggle proficiency.',
  CON: 'Constitution Save — Shrugging off poison, cold, and keeping Concentration on spells. Click to toggle proficiency.',
  INT: 'Intelligence Save — Seeing through illusions and resisting psychic assaults. Click to toggle proficiency.',
  WIS: 'Wisdom Save — Resisting charm, fear, and mind-controlling magic. Click to toggle proficiency.',
  CHA: 'Charisma Save — Resisting banishment, possession, and force of will effects. Click to toggle proficiency.',
};

const SKILL_TOOLTIPS: Readonly<Record<SkillKey, string>> = {
  acrobatics: 'Acrobatics (DEX) — Keeping your balance, tumbling, and slipping free of holds.',
  animal_handling: 'Animal Handling (WIS) — Calming mounts, reading animals, and guiding beasts.',
  arcana: 'Arcana (INT) — Recalling lore about spells, magic items, and other planes.',
  athletics: 'Athletics (STR) — Climbing, swimming, jumping, and overpowering foes.',
  deception: 'Deception (CHA) — Convincing lies, disguises, and misleading distractions.',
  history: 'History (INT) — Remembering historical events, kingdoms, and ancient lineages.',
  insight: 'Insight (WIS) — Reading body language, spotting lies, and sensing true intentions.',
  intimidation: 'Intimidation (CHA) — Influencing others through threats or imposing presence.',
  investigation:
    'Investigation (INT) — Searching for clues, hidden switches, and deducing puzzles.',
  medicine: 'Medicine (WIS) — Stabilizing dying allies and diagnosing wounds or illness.',
  nature: 'Nature (INT) — Recalling knowledge about terrain, plants, weather, and beasts.',
  perception: 'Perception (WIS) — Spotting hidden creatures, ambushes, and distant details.',
  performance: 'Performance (CHA) — Entertaining an audience with music, dance, or storytelling.',
  persuasion: 'Persuasion (CHA) — Winning people over with diplomacy, tact, and charm.',
  religion: 'Religion (INT) — Recalling lore about deities, rites, and sacred traditions.',
  sleight_of_hand: 'Sleight of Hand (DEX) — Pickpocketing, palming objects, and fine fingerwork.',
  stealth: 'Stealth (DEX) — Moving silently, staying out of sight, and sneaking past guards.',
  survival: 'Survival (WIS) — Tracking creatures, foraging, and navigating the wilderness.',
};

function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

export function AbilitiesSavesTab({
  derived,
  species = null,
  background = null,
  disabled = false,
  onToggleSavingThrow,
}: AbilitiesSavesTabProps) {
  const highlights: string[] = [];
  if (species?.features[0]) {
    highlights.push(`${species.features[0].name}: ${species.features[0].summary}`);
  }
  if (background?.originFeatName) {
    highlights.push(`${background.originFeatName} (Origin Feat)`);
  }
  if (highlights.length === 0) {
    highlights.push('No special immunities or resistances recorded.');
  }

  return (
    <div className="mh-tab-panel mh-tab-panel--v8" role="tabpanel" aria-labelledby="rail-tab-1">
      {/* Saving Throws (Figma V8 09 — 2-column pill buttons with gold hover tips) */}
      <section className="mh-v8-section" aria-label="Saving Throws">
        <h2 className="mh-v8-heading">Saving throws:</h2>
        <ul className="mh-saves-list mh-saves-list--pills">
          {ABILITY_KEYS.map((ability) => {
            const save = derived.savingThrows[ability];
            return (
              <li key={ability} className="mh-saves-list__row">
                <GoldHoverTip tip={SAVE_TOOLTIPS[ability]} placement="top" block>
                  <button
                    type="button"
                    data-testid={`save-toggle-${ability}`}
                    aria-label={`${ability} Saving Throw`}
                    aria-pressed={save.proficient}
                    disabled={disabled}
                    className={
                      save.proficient ? 'mh-save-toggle mh-save-toggle--active' : 'mh-save-toggle'
                    }
                    onClick={() => onToggleSavingThrow(ability)}
                  >
                    <span className="mh-save-toggle__dot" aria-hidden="true">
                      {save.proficient ? '●' : '○'}
                    </span>
                    <span className="mh-save-toggle__name">{ABILITY_NAMES[ability]}</span>
                    <span className="mh-save-toggle__bonus">{formatSigned(save.bonus)}</span>
                  </button>
                </GoldHoverTip>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Middle 2-col row: Passive Senses + Immunities & Resistances (Figma V8 09) */}
      <div className="mh-senses-immunities-grid">
        <section className="mh-v8-section" aria-label="Passive Senses">
          <h2 className="mh-v8-heading">Passive senses:</h2>
          <div className="mh-senses-stack">
            <GoldHoverTip
              tip="Passive Perception (10 + Perception) — What your character notices automatically without rolling."
              placement="top"
              block
            >
              <div className="mh-sense-row">
                <span className="mh-sense-row__label">Perception</span>
                <span className="mh-sense-row__value">{derived.passiveSenses.perception}</span>
              </div>
            </GoldHoverTip>
            <GoldHoverTip
              tip="Passive Investigation (10 + Investigation) — Clues and hidden mechanisms you spot at a glance."
              placement="top"
              block
            >
              <div className="mh-sense-row">
                <span className="mh-sense-row__label">Investigation</span>
                <span className="mh-sense-row__value">{derived.passiveSenses.investigation}</span>
              </div>
            </GoldHoverTip>
            <GoldHoverTip
              tip="Passive Insight (10 + Insight) — Reading body language and sensing deception automatically."
              placement="top"
              block
            >
              <div className="mh-sense-row">
                <span className="mh-sense-row__label">Insight</span>
                <span className="mh-sense-row__value">{derived.passiveSenses.insight}</span>
              </div>
            </GoldHoverTip>
          </div>
        </section>

        <section className="mh-v8-section" aria-label="Immunities and Resistances">
          <h2 className="mh-v8-heading">Immunities &amp; Resistances</h2>
          <div className="mh-immunities-card">
            <ul className="mh-immunities-list">
              {highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Skills Table (Figma V8 09 — Proficiency | Modifier | Skill | Bonus) */}
      <section className="mh-v8-section" aria-label="Skills">
        <h2 className="mh-v8-heading">Skills:</h2>
        <div className="mh-skills-scroll mh-skills-scroll--v8">
          <table className="mh-skills-table mh-skills-table--v8">
            <thead>
              <tr>
                <th>Proficiency</th>
                <th>Modifier</th>
                <th>Skill</th>
                <th className="mh-skills-table__num">Bonus</th>
              </tr>
            </thead>
            <tbody>
              {SRD_SKILLS.map((skillDef) => {
                const derivedSkill = derived.skills[skillDef.id];
                const marker = derivedSkill.expertise ? '◆' : derivedSkill.proficient ? '●' : '○';
                return (
                  <tr
                    key={skillDef.id}
                    className={derivedSkill.proficient ? 'mh-skill-row--proficient' : undefined}
                  >
                    <td
                      className={
                        derivedSkill.proficient
                          ? 'mh-skill-prof mh-skill-prof--active'
                          : 'mh-skill-prof'
                      }
                      aria-label={
                        derivedSkill.expertise
                          ? 'Expertise'
                          : derivedSkill.proficient
                            ? 'Proficient'
                            : 'Not proficient'
                      }
                    >
                      {marker}
                    </td>
                    <td className="mh-skill-ability">{ABILITY_SHORT_CASE[skillDef.ability]}</td>
                    <td className="mh-skill-name">
                      <GoldHoverTip tip={SKILL_TOOLTIPS[skillDef.id]} placement="right">
                        <span className="mh-skill-name__trigger">{skillDef.name}</span>
                      </GoldHoverTip>
                    </td>
                    <td
                      className={
                        derivedSkill.proficient
                          ? 'mh-skills-table__num mh-skill-bonus mh-skill-bonus--gold'
                          : 'mh-skills-table__num mh-skill-bonus'
                      }
                    >
                      {formatSigned(derivedSkill.bonus)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
