import type { ClassDto, SpellDto } from '@magpies-hoard/domain';
import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BuilderStepBar } from '../../components/BuilderStepBar';
import { GoldHoverTip } from '../../components/GoldHoverTip';
import { SeamlessCollapsible } from '../../components/SeamlessCollapsible';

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
  previewLevel: number;
  classChoices: Record<string, string>;
  selectedSpellIds: string[];
  canContinue: boolean;
  isLoading: boolean;
  onLoadClasses: () => void;
  onLoadSpells: (classId: string) => void;
  onSelectClass: (classId: string) => void;
  onSetLevel: (level: number) => void;
  onSetChoice: (groupId: string, optionId: string) => void;
  onToggleSpell: (spellId: string) => void;
}

export function ClassDetailView({
  classList,
  selectedClass,
  spellList,
  previewLevel,
  classChoices,
  selectedSpellIds,
  canContinue,
  isLoading,
  onLoadClasses,
  onLoadSpells,
  onSelectClass,
  onSetLevel,
  onSetChoice,
  onToggleSpell,
}: ClassDetailViewProps) {
  const { classId } = useParams<{ classId: string }>();
  const navigate = useNavigate();

  useEffect(() => {
    if (classList.length === 0) onLoadClasses();
  }, [classList.length, onLoadClasses]);

  useEffect(() => {
    if (classId && classList.length > 0 && selectedClass?.id !== classId) {
      onSelectClass(classId);
    }
  }, [classId, classList.length, selectedClass?.id, onSelectClass]);

  const activeClass = selectedClass ?? classList.find((c) => c.id === classId) ?? null;

  useEffect(() => {
    if (activeClass?.spellcastingAbility) {
      onLoadSpells(activeClass.id);
    }
  }, [activeClass?.id, activeClass?.spellcastingAbility, onLoadSpells]);

  const visibleFeatures =
    activeClass?.features.filter((f) => (f.levelRequired ?? 1) <= previewLevel) ?? [];
  const artUrl = activeClass ? CLASS_ART[activeClass.id] : undefined;

  return (
    <div className="mh-builder">
      <BuilderStepBar activeStep="class" />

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
                    value={previewLevel}
                    onChange={(e) => onSetLevel(Number(e.target.value))}
                  >
                    {LEVELS.map((lv) => (
                      <option key={lv} value={lv}>
                        Level {lv}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <Link to="/builder/class" className="mh-change-btn">
                ← Change Class
              </Link>
            </header>

            <div className="mh-detail-3col mh-detail-3col--equal">
              {/* Column 1: Level-filtered Seamless Collapsible Class Features */}
              <section className="mh-panel" aria-label="Class features">
                <h2 className="mh-panel__heading">Class features (Lv {previewLevel})</h2>
                <p className="mh-panel__sub">Open a feature when you want the details.</p>

                <div className="mh-feature-list">
                  <SeamlessCollapsible
                    title="Hit Die & Key Stats"
                    summary={`d${activeClass.hitDie} · ★ ${activeClass.keyStats.join(' · ')}`}
                  >
                    <p className="mh-feature-list__desc">
                      Saving throw proficiencies: {activeClass.savingThrowProficiencies.join(' & ')}
                      .
                    </p>
                  </SeamlessCollapsible>
                  {visibleFeatures.map((feature) => (
                    <SeamlessCollapsible
                      key={feature.id}
                      title={feature.name}
                      summary={feature.summary}
                    >
                      <p className="mh-feature-list__desc">{feature.description}</p>
                    </SeamlessCollapsible>
                  ))}
                </div>
              </section>

              {/* Column 2: Class Choices & Starting Spells */}
              <section className="mh-panel mh-panel--stretch" aria-label="Class choices and spells">
                <div>
                  <h2 className="mh-panel__heading">Your choices</h2>
                  <p className="mh-panel__sub">Proficiencies, masteries, and starting spells.</p>

                  {activeClass.choices.length === 0 ? (
                    <p className="mh-panel__muted">No required choices for {activeClass.name}.</p>
                  ) : (
                    <div className="mh-choice-list">
                      {activeClass.choices.map((group) => {
                        const currentVal = classChoices[group.id] ?? '';
                        const selectedOpt = group.options.find((o) => o.id === currentVal);
                        const tipText =
                          selectedOpt?.tooltip ??
                          group.options.map((o) => `${o.label}: ${o.tooltip}`).join(' · ');

                        return (
                          <div key={group.id} className="mh-choice-group">
                            <div className="mh-choice-group__head">
                              <label
                                htmlFor={`class-choice-${group.id}`}
                                className="mh-field__label mh-field__label--gold"
                              >
                                {group.label}
                              </label>
                              <GoldHoverTip tip={tipText}>
                                <span
                                  className="mh-info-badge"
                                  tabIndex={0}
                                  aria-label={`Tip for ${group.label}`}
                                >
                                  ⓘ
                                </span>
                              </GoldHoverTip>
                            </div>

                            <select
                              id={`class-choice-${group.id}`}
                              className="mh-field__input mh-select-v8"
                              value={currentVal}
                              onChange={(e) => onSetChoice(group.id, e.target.value)}
                            >
                              <option value="">Select {group.label}...</option>
                              {group.options.map((option) => (
                                <option key={option.id} value={option.id}>
                                  {option.label}
                                </option>
                              ))}
                            </select>

                            {selectedOpt && (
                              <p className="mh-choice-group__tip">{selectedOpt.tooltip}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {activeClass.spellcastingAbility && spellList.length > 0 && (
                    <div className="mh-spell-picker">
                      <p
                        className="mh-field__label mh-field__label--gold"
                        style={{ marginTop: '20px', marginBottom: '8px' }}
                      >
                        Starting Spells ({activeClass.spellcastingAbility})
                      </p>
                      <div className="mh-spell-chips">
                        {spellList.map((spell) => {
                          const active = selectedSpellIds.includes(spell.id);
                          return (
                            <button
                              key={spell.id}
                              type="button"
                              className={
                                active ? 'mh-spell-chip mh-spell-chip--active' : 'mh-spell-chip'
                              }
                              aria-pressed={active}
                              onClick={() => onToggleSpell(spell.id)}
                            >
                              {spell.name} · {spell.level === 0 ? 'Cantrip' : `Lv ${spell.level}`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <p className="mh-panel__footnote">2024 5e Rules · Level 1–20 preview</p>
              </section>

              {/* Column 3: A Little Lore */}
              <section className="mh-panel mh-panel--stretch" aria-label="Class lore">
                <div>
                  <h2 className="mh-panel__heading">A little lore</h2>
                  {artUrl && (
                    <div className="mh-lore-portrait">
                      <img src={artUrl} alt="" className="mh-lore-portrait__img" />
                    </div>
                  )}
                  <p className="mh-panel__lore">{activeClass.lore}</p>
                </div>

                <div>
                  <button
                    type="button"
                    className="mh-btn-primary mh-detail-continue"
                    disabled={!canContinue}
                    onClick={() => navigate('/builder/background')}
                  >
                    Continue to Background &nbsp;→
                  </button>
                  <p className="mh-lore-quote">
                    Your calling shapes how you meet the dark — never who you are.
                  </p>
                </div>
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
