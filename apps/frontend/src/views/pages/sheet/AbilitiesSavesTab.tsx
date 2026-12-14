import {
  ABILITY_KEYS,
  SRD_SKILLS,
  type AbilityKey,
  type BackgroundDto,
  type DerivedCharacterStatsDto,
  type SpeciesDto,
} from '@magpies-hoard/domain';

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
      {/* Saving Throws (Figma V8 09 — 2-column pill buttons) */}
      <section className="mh-v8-section" aria-label="Saving Throws">
        <h2 className="mh-v8-heading">Saving throws:</h2>
        <ul className="mh-saves-list mh-saves-list--pills">
          {ABILITY_KEYS.map((ability) => {
            const save = derived.savingThrows[ability];
            return (
              <li key={ability} className="mh-saves-list__row">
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
            <div className="mh-sense-row">
              <span className="mh-sense-row__label">Perception</span>
              <span className="mh-sense-row__value">{derived.passiveSenses.perception}</span>
            </div>
            <div className="mh-sense-row">
              <span className="mh-sense-row__label">Investigation</span>
              <span className="mh-sense-row__value">{derived.passiveSenses.investigation}</span>
            </div>
            <div className="mh-sense-row">
              <span className="mh-sense-row__label">Insight</span>
              <span className="mh-sense-row__value">{derived.passiveSenses.insight}</span>
            </div>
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
                    <td className="mh-skill-name">{skillDef.name}</td>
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
