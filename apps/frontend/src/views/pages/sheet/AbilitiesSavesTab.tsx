import {
  ABILITY_KEYS,
  PROFICIENCY_LEVELS,
  SRD_SKILLS,
  resolveDerivedSavingThrowLevel,
  resolveDerivedSkillLevel,
  type AbilityKey,
  type BackgroundDto,
  type DerivedCharacterStatsDto,
  type ProficiencyLevel,
  type SkillKey,
  type SpeciesDto,
} from '@magpies-hoard/domain';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { GoldHoverTip } from '../../components/GoldHoverTip';
import { PROFICIENCY_LABELS, ProficiencyIcon } from '../../components/ProficiencyIcon';

export interface AbilitiesSavesTabProps {
  derived: DerivedCharacterStatsDto;
  species?: SpeciesDto | null;
  background?: BackgroundDto | null;
  disabled?: boolean;
  readOnly?: boolean;
  onSetSavingThrowProficiency?: (ability: AbilityKey, level: ProficiencyLevel) => void;
  onSetSkillProficiency?: (skill: SkillKey, level: ProficiencyLevel) => void;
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
  STR: 'Strength Save — Resisting shoves, grapples, and effects that try to knock you down.',
  DEX: 'Dexterity Save — Dodging fireballs, dragon breath, and sudden traps.',
  CON: 'Constitution Save — Shrugging off poison, cold, and keeping Concentration on spells.',
  INT: 'Intelligence Save — Seeing through illusions and resisting psychic assaults.',
  WIS: 'Wisdom Save — Resisting charm, fear, and mind-controlling magic.',
  CHA: 'Charisma Save — Resisting banishment, possession, and force of will effects.',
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

interface ProficiencyDropdownButtonProps {
  id: string;
  targetName: string;
  currentLevel: ProficiencyLevel;
  isOpen: boolean;
  disabled: boolean;
  onToggleOpen: (id: string) => void;
  onSelectLevel: (level: ProficiencyLevel) => void;
}

const MENU_WIDTH = 196;
const MENU_HEIGHT_ESTIMATE = 178;
const VIEWPORT_MARGIN = 10;

function ProficiencyDropdownButton({
  id,
  targetName,
  currentLevel,
  isOpen,
  disabled,
  onToggleOpen,
  onSelectLevel,
}: ProficiencyDropdownButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({});

  const updateMenuPosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn || typeof window === 'undefined') return;
    const rect = btn.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const left = Math.min(
      Math.max(VIEWPORT_MARGIN, rect.right - MENU_WIDTH),
      Math.max(VIEWPORT_MARGIN, vw - MENU_WIDTH - VIEWPORT_MARGIN),
    );
    const openUpwards =
      rect.bottom + MENU_HEIGHT_ESTIMATE + VIEWPORT_MARGIN > vh && rect.top > MENU_HEIGHT_ESTIMATE;

    if (openUpwards) {
      setMenuStyle({
        position: 'fixed',
        left: `${left}px`,
        bottom: `${Math.max(VIEWPORT_MARGIN, vh - rect.top + 6)}px`,
        width: `${MENU_WIDTH}px`,
      });
    } else {
      setMenuStyle({
        position: 'fixed',
        left: `${left}px`,
        top: `${rect.bottom + 6}px`,
        width: `${MENU_WIDTH}px`,
      });
    }
  }, []);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;
    updateMenuPosition();

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      onToggleOpen(id);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onToggleOpen(id);
        buttonRef.current?.focus();
      }
    };

    window.addEventListener('scroll', updateMenuPosition, true);
    window.addEventListener('resize', updateMenuPosition);
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('scroll', updateMenuPosition, true);
      window.removeEventListener('resize', updateMenuPosition);
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [id, isOpen, onToggleOpen, updateMenuPosition]);

  const menuPortal =
    isOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={`${targetName} proficiency options`}
            data-testid={`proficiency-menu-${id}`}
            className="mh-prof-dropdown__menu"
            style={menuStyle}
          >
            {PROFICIENCY_LEVELS.map((option) => {
              const selected = option === currentLevel;
              return (
                <button
                  key={option}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  data-testid={`proficiency-option-${id}-${option}`}
                  className={
                    selected
                      ? 'mh-prof-dropdown__option mh-prof-dropdown__option--selected'
                      : 'mh-prof-dropdown__option'
                  }
                  onClick={() => onSelectLevel(option)}
                >
                  <ProficiencyIcon level={option} size={15} />
                  <span className="mh-prof-dropdown__option-label">
                    {PROFICIENCY_LABELS[option]}
                  </span>
                </button>
              );
            })}
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="mh-prof-dropdown">
      <button
        ref={buttonRef}
        type="button"
        data-testid={`proficiency-btn-${id}`}
        aria-label={`Proficiency for ${targetName}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        disabled={disabled}
        className={isOpen ? 'mh-prof-btn mh-prof-btn--open' : 'mh-prof-btn'}
        onClick={() => onToggleOpen(id)}
      >
        <ProficiencyIcon level={currentLevel} size={13} />
        <span>Proficiency</span>
        <span className="mh-prof-btn__caret" aria-hidden="true">
          ▾
        </span>
      </button>
      {menuPortal}
    </div>
  );
}

export function AbilitiesSavesTab({
  derived,
  species = null,
  background = null,
  disabled = false,
  readOnly = false,
  onSetSavingThrowProficiency,
  onSetSkillProficiency,
}: AbilitiesSavesTabProps) {
  const [manageMode, setManageMode] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);

  useEffect(() => {
    if (readOnly && manageMode) {
      setManageMode(false);
      setOpenDropdownId(null);
    }
  }, [readOnly, manageMode]);

  const canManage = !readOnly && Boolean(onSetSavingThrowProficiency || onSetSkillProficiency);

  const handleToggleManageMode = () => {
    setManageMode((prev) => !prev);
    setOpenDropdownId(null);
  };

  const handleToggleDropdown = useCallback((id: string) => {
    setOpenDropdownId((prev) => (prev === id ? null : id));
  }, []);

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
      {/* Saving Throws (Figma V8 09 — 2-column pills with gold hover tips) */}
      <section className="mh-v8-section" aria-label="Saving Throws">
        <div className="mh-abilities-header">
          <h2 className="mh-v8-heading">Saving throws:</h2>
          {canManage && (
            <button
              type="button"
              data-testid="manage-proficiencies-btn"
              aria-pressed={manageMode}
              className={
                manageMode
                  ? 'mh-sheet-topbtn mh-manage-prof-btn mh-manage-prof-btn--active'
                  : 'mh-sheet-topbtn mh-manage-prof-btn'
              }
              onClick={handleToggleManageMode}
            >
              {manageMode ? 'Done' : 'Manage Proficiencies'}
            </button>
          )}
        </div>

        <ul className="mh-saves-list mh-saves-list--pills">
          {ABILITY_KEYS.map((ability) => {
            const save = derived.savingThrows[ability];
            const saveLevel = resolveDerivedSavingThrowLevel(save);
            const hasTraining = saveLevel !== 'none';
            const dropdownId = `save-${ability}`;

            const pillNode = (
              <div
                data-testid={`save-toggle-${ability}`}
                data-proficiency-level={saveLevel}
                aria-label={`${ability} Saving Throw (${PROFICIENCY_LABELS[saveLevel]})`}
                className={hasTraining ? 'mh-save-toggle mh-save-toggle--active' : 'mh-save-toggle'}
              >
                <span className="mh-save-toggle__dot" aria-hidden="true">
                  <ProficiencyIcon level={saveLevel} size={15} />
                </span>
                <span className="mh-save-toggle__name">{ABILITY_NAMES[ability]}</span>
                <span className="mh-save-toggle__bonus">{formatSigned(save.bonus)}</span>
                {manageMode && onSetSavingThrowProficiency && (
                  <ProficiencyDropdownButton
                    id={dropdownId}
                    targetName={`${ABILITY_NAMES[ability]} Saving Throw`}
                    currentLevel={saveLevel}
                    isOpen={openDropdownId === dropdownId}
                    disabled={disabled}
                    onToggleOpen={handleToggleDropdown}
                    onSelectLevel={(nextLevel) => {
                      setOpenDropdownId(null);
                      onSetSavingThrowProficiency(ability, nextLevel);
                    }}
                  />
                )}
              </div>
            );

            return (
              <li key={ability} className="mh-saves-list__row">
                {manageMode ? (
                  pillNode
                ) : (
                  <GoldHoverTip tip={SAVE_TOOLTIPS[ability]} placement="top" block>
                    {pillNode}
                  </GoldHoverTip>
                )}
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
                {manageMode && onSetSkillProficiency && (
                  <th className="mh-skills-table__manage">Manage</th>
                )}
              </tr>
            </thead>
            <tbody>
              {SRD_SKILLS.map((skillDef) => {
                const derivedSkill = derived.skills[skillDef.id];
                const skillLevel = resolveDerivedSkillLevel(derivedSkill);
                const hasTraining = skillLevel !== 'none';
                const dropdownId = `skill-${skillDef.id}`;

                return (
                  <tr
                    key={skillDef.id}
                    data-testid={`skill-row-${skillDef.id}`}
                    data-proficiency-level={skillLevel}
                    className={hasTraining ? 'mh-skill-row--proficient' : undefined}
                  >
                    <td
                      className={
                        hasTraining ? 'mh-skill-prof mh-skill-prof--active' : 'mh-skill-prof'
                      }
                      aria-label={PROFICIENCY_LABELS[skillLevel]}
                    >
                      <ProficiencyIcon level={skillLevel} size={15} />
                    </td>
                    <td className="mh-skill-ability">{ABILITY_SHORT_CASE[skillDef.ability]}</td>
                    <td className="mh-skill-name">
                      <GoldHoverTip tip={SKILL_TOOLTIPS[skillDef.id]} placement="right">
                        <span className="mh-skill-name__trigger">{skillDef.name}</span>
                      </GoldHoverTip>
                    </td>
                    <td
                      data-testid={`skill-bonus-${skillDef.id}`}
                      className={
                        hasTraining
                          ? 'mh-skills-table__num mh-skill-bonus mh-skill-bonus--gold'
                          : 'mh-skills-table__num mh-skill-bonus'
                      }
                    >
                      {formatSigned(derivedSkill.bonus)}
                    </td>
                    {manageMode && onSetSkillProficiency && (
                      <td className="mh-skills-table__manage">
                        <ProficiencyDropdownButton
                          id={dropdownId}
                          targetName={skillDef.name}
                          currentLevel={skillLevel}
                          isOpen={openDropdownId === dropdownId}
                          disabled={disabled}
                          onToggleOpen={handleToggleDropdown}
                          onSelectLevel={(nextLevel) => {
                            setOpenDropdownId(null);
                            onSetSkillProficiency(skillDef.id, nextLevel);
                          }}
                        />
                      </td>
                    )}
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
