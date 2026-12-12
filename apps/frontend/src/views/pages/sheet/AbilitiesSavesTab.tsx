import {
  ABILITY_KEYS,
  SRD_SKILLS,
  type AbilityKey,
  type DerivedCharacterStatsDto,
} from '@magpies-hoard/domain';

export interface AbilitiesSavesTabProps {
  derived: DerivedCharacterStatsDto;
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

function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

export function AbilitiesSavesTab({
  derived,
  disabled = false,
  onToggleSavingThrow,
}: AbilitiesSavesTabProps) {
  return (
    <div className="mh-tab-panel" role="tabpanel" aria-labelledby="rail-tab-1">
      <div className="mh-sheet-section-grid">
        <section className="mh-sheet-block" aria-label="Saving Throws">
          <h2 className="mh-sheet-block__title">Saving Throws</h2>
          <p className="mh-sheet-block__hint">Click a circle to toggle Saving Throw proficiency.</p>
          <ul className="mh-saves-list">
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
                    <span className="mh-save-toggle__name">
                      {ABILITY_NAMES[ability]} ({ability})
                    </span>
                    <span className="mh-save-toggle__bonus">{formatSigned(save.bonus)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="mh-sheet-block" aria-label="Passive Senses">
          <h2 className="mh-sheet-block__title">Passive Senses</h2>
          <div className="mh-senses-grid">
            <div className="mh-sense-card">
              <span className="mh-sense-card__value">{derived.passiveSenses.perception}</span>
              <span className="mh-sense-card__label">Passive Perception</span>
              <span className="mh-sense-card__sub">WIS</span>
            </div>
            <div className="mh-sense-card">
              <span className="mh-sense-card__value">{derived.passiveSenses.investigation}</span>
              <span className="mh-sense-card__label">Passive Investigation</span>
              <span className="mh-sense-card__sub">INT</span>
            </div>
            <div className="mh-sense-card">
              <span className="mh-sense-card__value">{derived.passiveSenses.insight}</span>
              <span className="mh-sense-card__label">Passive Insight</span>
              <span className="mh-sense-card__sub">WIS</span>
            </div>
          </div>
        </section>
      </div>

      <section className="mh-sheet-block mh-sheet-block--skills" aria-label="Skills">
        <div className="mh-sheet-block__header">
          <h2 className="mh-sheet-block__title">Skills (18)</h2>
          <span className="mh-sheet-block__hint">Add your physical d20 to the bonus shown</span>
        </div>

        <div className="mh-skills-scroll">
          <table className="mh-skills-table">
            <thead>
              <tr>
                <th>Prof</th>
                <th>Skill</th>
                <th>Mod</th>
                <th className="mh-skills-table__num">Bonus</th>
              </tr>
            </thead>
            <tbody>
              {SRD_SKILLS.map((skillDef) => {
                const derivedSkill = derived.skills[skillDef.id];
                const marker = derivedSkill.expertise ? '◆' : derivedSkill.proficient ? '●' : '○';
                return (
                  <tr key={skillDef.id}>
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
                    <td>{skillDef.name}</td>
                    <td className="mh-skill-ability">{skillDef.ability}</td>
                    <td className="mh-skills-table__num mh-skill-bonus">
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
