import type {
  ClassDto,
  HpCalculationMode,
  HpRollsMap,
  RulesChoiceGroupDto,
  SpellDto,
  SubclassDto,
  UnlockedFeatureEntry,
} from '@magpies-hoard/domain';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BuilderStepBar } from '../../components/BuilderStepBar';
import { ChoiceDropdown } from '../../components/ChoiceDropdown';
import { SeamlessCollapsible } from '../../components/SeamlessCollapsible';
import { SmartScrollBody } from '../../components/SmartScrollBody';
import { BuilderHpModal } from '../../modals/BuilderHpModal';
import { BuilderSpellPickerModal } from '../../modals/BuilderSpellPickerModal';

const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);

const CLASS_ART: Record<string, string> = {
  paladin: '/assets/class-fighter.png',
  fighter: '/assets/class-fighter.png',
  wizard: '/assets/class-wizard.png',
  ranger: '/assets/class-ranger.png',
};
export interface ClassDetailViewProps {
  classList: ClassDto[];
  selectedClass: ClassDto | null;
  spellList: SpellDto[];
  maxSpellSlotLevel?: number;
  eligibleSpells?: SpellDto[];
  previewLevel: number;
  hpMode?: HpCalculationMode;
  hpRolls?: HpRollsMap;
  classChoices: Record<string, string>;
  /** Spec 004: subclass + level-gated features and choices from the ViewModel. */
  activeSubclass?: SubclassDto | null;
  subclassUnlockLevel?: number | null;
  unlockedClassFeatures?: UnlockedFeatureEntry[];
  visibleClassChoiceGroups?: RulesChoiceGroupDto[];
  missingClassChoiceLabels?: string[];
  selectedSpellIds: string[];
  characterName: string;
  editingCharacterId?: string | null;
  canContinue: boolean;
  isLoading: boolean;
  onLoadClasses: () => void;
  onLoadSpells: (classId: string) => void;
  onSelectClass: (classId: string) => void;
  onSetLevel: (level: number) => void;
  onSetHpMode?: (mode: HpCalculationMode) => void;
  onSetHpRoll?: (level: number, value: number) => void;
  onSetChoice: (groupId: string, optionId: string) => void;
  onSetSubclass?: (subclassId: string) => void;
  onToggleSpell: (spellId: string) => void;
  onSetCharacterName: (name: string) => void;
}

export function ClassDetailView({
  classList,
  selectedClass,
  spellList,
  maxSpellSlotLevel = 0,
  eligibleSpells: eligibleSpellsProp,
  previewLevel,
  hpMode = 'fixed',
  hpRolls = {},
  classChoices,
  activeSubclass = null,
  subclassUnlockLevel = null,
  unlockedClassFeatures = [],
  visibleClassChoiceGroups = [],
  missingClassChoiceLabels = [],
  selectedSpellIds,
  characterName,
  editingCharacterId = null,
  canContinue,
  isLoading,
  onLoadClasses,
  onLoadSpells,
  onSelectClass,
  onSetLevel,
  onSetHpMode,
  onSetHpRoll,
  onSetChoice,
  onSetSubclass,
  onToggleSpell,
  onSetCharacterName,
}: ClassDetailViewProps) {
  const { classId } = useParams<{ classId: string }>();
  const navigate = useNavigate();
  const [showMissing, setShowMissing] = useState(false);
  const [isSpellModalOpen, setIsSpellModalOpen] = useState(false);
  const [isHpModalOpen, setIsHpModalOpen] = useState(false);

  useEffect(() => {
    if (classList.length === 0) onLoadClasses();
  }, [classList.length, onLoadClasses]);

  useEffect(() => {
    if (classId && classList.length > 0 && selectedClass?.id !== classId) {
      onSelectClass(classId);
    }
  }, [classId, classList.length, selectedClass?.id, onSelectClass]);

  useEffect(() => {
    if (canContinue && showMissing) setShowMissing(false);
  }, [canContinue, showMissing]);

  const activeClass = selectedClass ?? classList.find((c) => c.id === classId) ?? null;
  const missingChoices = missingClassChoiceLabels;
  const loadedSpellsForRef = useRef<string | null>(null);

  useEffect(() => {
    if (activeClass?.spellcastingAbility && loadedSpellsForRef.current !== activeClass.id) {
      loadedSpellsForRef.current = activeClass.id;
      onLoadSpells(activeClass.id);
    }
  }, [activeClass?.id, activeClass?.spellcastingAbility, onLoadSpells]);

  const unlockedSubclasses =
    activeClass?.subclasses.filter((sc) => sc.unlockLevel <= previewLevel) ?? [];
  const subclassGroupIds = new Set((activeSubclass?.choices ?? []).map((g) => g.id));
  const groupLevel = (group: RulesChoiceGroupDto): number =>
    group.levelRequired ??
    (subclassGroupIds.has(group.id) ? (activeSubclass?.unlockLevel ?? 1) : 1);
  const artUrl = activeClass ? CLASS_ART[activeClass.id] : undefined;

  return (
    <div className="mh-builder">
      <BuilderStepBar
        activeStep="class"
        characterName={characterName}
        onCharacterNameChange={onSetCharacterName}
        editingCharacterId={editingCharacterId}
      />

      <main className="mh-builder__container">
        {isLoading && !activeClass && <p className="mh-builder__status">Loading class...</p>}

        {activeClass && (
          <>
            <header className="mh-detail-header">
              <div>
                <p className="mh-chapter-eyebrow">CHAPTER II &nbsp;—&nbsp; SELECTED CLASS</p>
                <div className="mh-class-title-row">
                  <h1 className="mh-builder__title">{activeClass.name}</h1>
                  {/* V8 UX Rule: Level selector sits right next to the class name */}
                  <select
                    aria-label="Character Level"
                    className="mh-level-select"
                    data-tour="class-level"
                    value={previewLevel}
                    onChange={(e) => onSetLevel(Number(e.target.value))}
                  >
                    {LEVELS.map((lv) => (
                      <option key={lv} value={lv}>
                        Level {lv}
                      </option>
                    ))}
                  </select>
                  {onSetHpMode && onSetHpRoll && (
                    <button
                      type="button"
                      className="mh-hp-trigger-btn"
                      onClick={() => setIsHpModalOpen(true)}
                    >
                      Manage HP
                    </button>
                  )}
                </div>
              </div>
              <Link to="/builder/class" className="mh-change-btn">
                ← Change Class
              </Link>
            </header>

            <div className="mh-detail-3col mh-detail-3col--equal mh-detail-3col--locked">
              {/* Column 1: Level-filtered Seamless Collapsible Class Features */}
              <section className="mh-panel" aria-label="Class features" data-tour="class-features">
                <div className="mh-panel__header">
                  <h2 className="mh-panel__heading">Class features</h2>
                  <p className="mh-panel__sub">Open a feature when you want the details.</p>
                </div>

                <SmartScrollBody>
                  <div className="mh-feature-list">
                    <SeamlessCollapsible
                      title="Hit Points"
                      summary={`1d${activeClass.hitDie} per level · ${activeClass.hitDie} + CON modifier at Lv 1`}
                    >
                      <p className="mh-feature-list__desc">
                        Your Hit Die is d{activeClass.hitDie}. At Level 1, your maximum Hit Points
                        equal {activeClass.hitDie} plus your Constitution modifier.
                      </p>
                    </SeamlessCollapsible>
                    <SeamlessCollapsible
                      title="Saving Throws"
                      summary={`Proficient in ${activeClass.savingThrowProficiencies.join(' and ')} saves`}
                    >
                      <p className="mh-feature-list__desc">
                        You add your Proficiency Bonus to{' '}
                        {activeClass.savingThrowProficiencies.join(' and ')} saving throws. Key
                        stats: {activeClass.keyStats.join(', ')}.
                      </p>
                    </SeamlessCollapsible>
                    {unlockedClassFeatures.map(({ feature, source, level }) => (
                      <SeamlessCollapsible
                        key={feature.id}
                        title={feature.name}
                        summary={feature.summary}
                        tag={
                          source === 'subclass' && activeSubclass
                            ? `Lv ${level} · ${activeSubclass.name}`
                            : `Lv ${level}`
                        }
                      >
                        <p className="mh-feature-list__desc">{feature.description}</p>
                      </SeamlessCollapsible>
                    ))}
                  </div>
                  {subclassUnlockLevel !== null && previewLevel < subclassUnlockLevel && (
                    <p className="mh-panel__muted mh-subclass-hint">
                      Subclass unlocks at level {subclassUnlockLevel}.
                    </p>
                  )}
                </SmartScrollBody>
              </section>

              {/* Column 2: Class Choices & Starting Spells */}
              <section
                className="mh-panel mh-panel--stretch"
                aria-label="Class choices and spells"
                data-tour="class-choices"
              >
                <div className="mh-panel__header">
                  <h2 className="mh-panel__heading">Your choices</h2>
                  <p className="mh-panel__sub">Proficiencies, masteries, and starting spells.</p>
                </div>

                <SmartScrollBody>
                  {activeSubclass && (
                    <div className="mh-choice-group mh-subclass-picker">
                      <label
                        htmlFor="class-subclass"
                        className="mh-field__label mh-field__label--gold"
                      >
                        Subclass
                      </label>
                      <select
                        id="class-subclass"
                        aria-label="Subclass"
                        className="mh-level-select mh-subclass-picker__select"
                        value={activeSubclass.id}
                        onChange={(e) => onSetSubclass?.(e.target.value)}
                      >
                        {unlockedSubclasses.map((sc) => (
                          <option key={sc.id} value={sc.id}>
                            {sc.name}
                          </option>
                        ))}
                      </select>
                      <p className="mh-choice-group__caption">{activeSubclass.summary}</p>
                    </div>
                  )}

                  {visibleClassChoiceGroups.length === 0 ? (
                    <p className="mh-panel__muted">
                      No required choices for {activeClass.name} at level {previewLevel}.
                    </p>
                  ) : (
                    <div className="mh-choice-list">
                      {visibleClassChoiceGroups.map((group) => {
                        const picked = classChoices[group.id] ?? '';
                        const value = group.options.some((o) => o.id === picked) ? picked : '';
                        return (
                          <ChoiceDropdown
                            key={group.id}
                            id={`class-choice-${group.id}`}
                            label={group.label}
                            caption={
                              group.sourceFeature
                                ? `${group.sourceFeature} · Level ${groupLevel(group)}`
                                : undefined
                            }
                            value={value}
                            options={group.options}
                            onChange={(optionId) => onSetChoice(group.id, optionId)}
                            highlightMissing={showMissing}
                          />
                        );
                      })}
                    </div>
                  )}

                  {activeClass.spellcastingAbility &&
                    spellList.length > 0 &&
                    (() => {
                      const eligibleSpells = eligibleSpellsProp ?? spellList;
                      const maxSlotLevel = maxSpellSlotLevel;
                      if (eligibleSpells.length === 0) return null;
                      const selectedSpells = eligibleSpells.filter((s) =>
                        selectedSpellIds.includes(s.id),
                      );
                      return (
                        <div className="mh-spell-launcher">
                          <div className="mh-spell-launcher__head">
                            <p className="mh-field__label mh-field__label--gold">
                              Starting Spells ({activeClass.spellcastingAbility})
                              {selectedSpells.length > 0
                                ? ` · ${selectedSpells.length} chosen`
                                : ''}
                            </p>
                            <button
                              type="button"
                              className="mh-spell-launcher__link"
                              onClick={() => setIsSpellModalOpen(true)}
                            >
                              {selectedSpells.length > 0 ? 'Edit Spells →' : 'Choose Spells →'}
                            </button>
                          </div>

                          {selectedSpells.length > 0 ? (
                            <ul
                              className="mh-spell-launcher__list"
                              aria-label="Selected starting spells"
                            >
                              {selectedSpells.map((spell) => (
                                <li key={spell.id} className="mh-spell-launcher__item">
                                  <span className="mh-spell-launcher__item-name">{spell.name}</span>
                                  <span className="mh-spell-launcher__item-right">
                                    <span className="mh-spell-launcher__item-meta">
                                      {spell.level === 0 ? 'Cantrip' : `Lv ${spell.level}`} ·{' '}
                                      {spell.castingTime}
                                    </span>
                                    <button
                                      type="button"
                                      className="mh-spell-launcher__remove"
                                      aria-label={`Remove ${spell.name}`}
                                      onClick={() => onToggleSpell(spell.id)}
                                    >
                                      ✕
                                    </button>
                                  </span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mh-spell-launcher__empty">
                              No spells chosen yet · Unlocks up to{' '}
                              {maxSlotLevel > 0 ? `Lv ${maxSlotLevel}` : 'Cantrips'}.
                            </p>
                          )}
                        </div>
                      );
                    })()}
                </SmartScrollBody>

                <div className="mh-panel__footer">
                  <p className="mh-panel__footnote">2024 5e Rules · Level 1–20 preview</p>
                </div>
              </section>

              {/* Column 3: Your calling */}
              <section className="mh-panel mh-panel--stretch" aria-label="Class lore">
                <div className="mh-panel__header">
                  <h2 className="mh-panel__heading">Your calling</h2>
                </div>

                <SmartScrollBody>
                  {artUrl && (
                    <div className="mh-lore-portrait">
                      <img src={artUrl} alt="" className="mh-lore-portrait__img" />
                    </div>
                  )}
                  <p className="mh-panel__lore">{activeClass.lore}</p>
                </SmartScrollBody>

                <div className="mh-panel__footer">
                  <div
                    className={
                      !canContinue
                        ? 'mh-continue-wrap mh-continue-wrap--blocked'
                        : 'mh-continue-wrap'
                    }
                    onClick={!canContinue ? () => setShowMissing(true) : undefined}
                  >
                    <button
                      type="button"
                      className="mh-btn-primary mh-detail-continue"
                      disabled={!canContinue}
                      onClick={() => navigate('/builder/background')}
                    >
                      Continue to Background &nbsp;→
                    </button>
                  </div>
                  {showMissing && missingChoices.length > 0 && (
                    <p className="mh-missing-hint" role="status">
                      Missing: {missingChoices.join(', ')}
                    </p>
                  )}
                  <p className="mh-lore-quote">
                    An oath sworn in steel and light — steady in the storm, unyielding at the table.
                  </p>
                </div>
              </section>
            </div>
            {activeClass.spellcastingAbility &&
              spellList.length > 0 &&
              (eligibleSpellsProp ?? spellList).length > 0 && (
                <BuilderSpellPickerModal
                  isOpen={isSpellModalOpen}
                  className={activeClass.name}
                  spellcastingAbility={activeClass.spellcastingAbility}
                  previewLevel={previewLevel}
                  maxSlotLevel={maxSpellSlotLevel}
                  eligibleSpells={eligibleSpellsProp ?? spellList}
                  selectedSpellIds={selectedSpellIds}
                  onToggleSpell={onToggleSpell}
                  onClose={() => setIsSpellModalOpen(false)}
                />
              )}
            {onSetHpMode && onSetHpRoll && (
              <BuilderHpModal
                isOpen={isHpModalOpen}
                className={activeClass.name}
                hitDie={activeClass.hitDie}
                level={previewLevel}
                hpMode={hpMode}
                hpRolls={hpRolls}
                onSetHpMode={onSetHpMode}
                onSetHpRoll={onSetHpRoll}
                onClose={() => setIsHpModalOpen(false)}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
