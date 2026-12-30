import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ABILITY_SCORE_OPTIONS,
  SKILL_PROFICIENCY_OPTIONS,
  SRD_ORIGIN_FEATS,
  TOOL_PROFICIENCY_OPTIONS,
  type BackgroundCreatorDraft,
  type BackgroundFeatureDraft,
  type BackgroundIdentityUpdate,
} from '../../../viewmodels/backgroundCreatorViewModel';
import { HoardDropdown } from '../../components/HoardDropdown';
import { HomebrewStepBar } from '../../components/HomebrewStepBar';
import { SmartScrollBody } from '../../components/SmartScrollBody';

export interface BackgroundCreatorPageProps {
  draft: BackgroundCreatorDraft;
  canContinueToOverview: boolean;
  onUpdateIdentity: (partial: BackgroundIdentityUpdate) => void;
  onAddAbilityBonus: (ability: string) => boolean;
  onRemoveAbilityBonus: (ability: string) => void;
  onAddSkill: (skill: string) => boolean;
  onRemoveSkill: (skill: string) => void;
  onStartNewFeature: () => void;
  onStartEditFeature: (featureId: string) => void;
  onRemoveFeature: (featureId: string) => void;
}

function summarizeBackgroundFeature(feature: BackgroundFeatureDraft): string {
  const parts: string[] = [];
  if (feature.attachments.modifiers.length > 0) {
    parts.push(
      feature.attachments.modifiers.length === 1
        ? '1 Modifier'
        : `${feature.attachments.modifiers.length} Modifiers`,
    );
  }
  if (feature.attachments.options.length > 0) {
    parts.push(
      feature.attachments.options.length === 1
        ? '1 Option'
        : `${feature.attachments.options.length} Options`,
    );
  }
  if (feature.attachments.spells.length > 0) {
    parts.push(
      feature.attachments.spells.length === 1
        ? '1 Spell'
        : `${feature.attachments.spells.length} Spells`,
    );
  }
  return parts.length > 0 ? parts.slice(0, 2).join(' + ') : 'Narrative Trait';
}

export function BackgroundCreatorPage({
  draft,
  canContinueToOverview,
  onUpdateIdentity,
  onAddAbilityBonus,
  onRemoveAbilityBonus,
  onAddSkill,
  onRemoveSkill,
  onStartNewFeature,
  onStartEditFeature,
  onRemoveFeature,
}: BackgroundCreatorPageProps) {
  const navigate = useNavigate();
  const [expandedFeatureId, setExpandedFeatureId] = useState<string | null>(null);
  const [abilityError, setAbilityError] = useState(false);
  const [skillError, setSkillError] = useState(false);

  const originFeatOptions = SRD_ORIGIN_FEATS.map((feat) => ({
    value: feat.name,
    label: `${feat.name} (SRD 5.2)`,
  }));

  const availableAbilities = ABILITY_SCORE_OPTIONS.filter(
    (ability) => !draft.abilityBonuses.includes(ability),
  );
  const availableSkills = SKILL_PROFICIENCY_OPTIONS.filter(
    (skill) => !draft.skills.includes(skill),
  );

  const handleSelectAbility = (value: string) => {
    if (!value) {
      return;
    }
    const added = onAddAbilityBonus(value);
    setAbilityError(!added && draft.abilityBonuses.length >= 3);
  };

  const handleRemoveAbility = (ability: string) => {
    setAbilityError(false);
    onRemoveAbilityBonus(ability);
  };

  const handleSelectSkill = (value: string) => {
    if (!value) {
      return;
    }
    const added = onAddSkill(value);
    setSkillError(!added && draft.skills.length >= 2);
  };

  const handleRemoveSkill = (skill: string) => {
    setSkillError(false);
    onRemoveSkill(skill);
  };

  const handleAddFeature = () => {
    onStartNewFeature();
    navigate('/homebrew/new/background/features/new');
  };

  const handleEditFeature = (featureId: string) => {
    onStartEditFeature(featureId);
    navigate(`/homebrew/new/background/features/${featureId}`);
  };

  const selectedFeatMeta = SRD_ORIGIN_FEATS.find((feat) => feat.name === draft.originFeat);

  return (
    <div className="mh-hb-page">
      <HomebrewStepBar
        activeStep={1}
        stepOneLabel="I. Origin & Proficiencies"
        stepTwoLabel="II. Features & Gear"
        stepThreeLabel="III. Overview"
      />

      <main className="mh-hb-editor">
        <header className="mh-hb-editor__bar">
          <div className="mh-hb-editor__bar-left">
            <Link to="/homebrew/new" className="mh-hb-back-btn">
              ← Back
            </Link>
            <h1 className="mh-hb-editor__title">Create Homebrew Background</h1>
          </div>

          <button
            type="button"
            className="mh-hb-primary-btn"
            disabled={!canContinueToOverview}
            onClick={() => navigate('/homebrew/new/background/overview')}
          >
            Continue to Overview →
          </button>
        </header>

        <div className="mh-hb-editor__grid">
          <section
            className="mh-hb-card mh-hb-card--locked"
            aria-label="Background and 2024 Origin"
          >
            <div className="mh-panel__header">
              <p className="mh-hb-card__eyebrow">BACKGROUND &amp; 2024 ORIGIN</p>
              <p className="mh-hb-card__subtitle">
                Define ability bonuses (+2/+1 or +1/+1/+1), Origin Feat, and proficiencies.
              </p>
            </div>

            <SmartScrollBody>
              <div className="mh-hb-field">
                <label htmlFor="bg-name" className="mh-hb-field__label">
                  Background Name
                  <span className="mh-required-star" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  id="bg-name"
                  type="text"
                  className="mh-input"
                  value={draft.name}
                  onChange={(event) => onUpdateIdentity({ name: event.target.value })}
                  placeholder="e.g. Guild Archivist"
                />
              </div>

              <div className="mh-hb-field">
                <label
                  id="bg-origin-feat-label"
                  htmlFor="bg-origin-feat"
                  className="mh-hb-field__label"
                >
                  Origin Feat (SRD 5.2 or Homebrew)
                  <span className="mh-required-star" aria-hidden="true">
                    *
                  </span>
                </label>
                <HoardDropdown
                  id="bg-origin-feat"
                  labelId="bg-origin-feat-label"
                  value={draft.originFeat}
                  options={originFeatOptions}
                  placeholder="Choose option"
                  onChange={(value) => onUpdateIdentity({ originFeat: value })}
                />
              </div>

              <div className="mh-hb-field">
                <label
                  id="bg-abilities-label"
                  htmlFor="bg-abilities"
                  className="mh-hb-field__label"
                >
                  Allowed Ability Score Bonuses (Pick up to 3)
                  <span className="mh-required-star" aria-hidden="true">
                    *
                  </span>
                </label>
                {abilityError ? (
                  <p className="mh-field-error" role="alert">
                    You can only pick 3, please remove one before you add another
                  </p>
                ) : null}
                <HoardDropdown
                  id="bg-abilities"
                  labelId="bg-abilities-label"
                  value=""
                  options={availableAbilities}
                  placeholder="Choose option"
                  hasError={abilityError}
                  onChange={handleSelectAbility}
                />
                {draft.abilityBonuses.length > 0 ? (
                  <div className="mh-hb-spell-chips" aria-label="Selected ability score bonuses">
                    {draft.abilityBonuses.map((ability) => (
                      <button
                        key={ability}
                        type="button"
                        className="mh-hb-spell-chip"
                        onClick={() => handleRemoveAbility(ability)}
                        aria-label={`Remove ${ability}`}
                      >
                        <span>{ability}</span>
                        <span aria-hidden="true">×</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="mh-hb-field">
                <label id="bg-skills-label" htmlFor="bg-skills" className="mh-hb-field__label">
                  Skill Proficiencies (Pick up to 2)
                  <span className="mh-required-star" aria-hidden="true">
                    *
                  </span>
                </label>
                {skillError ? (
                  <p className="mh-field-error" role="alert">
                    You can only pick 2, please remove one before you add another
                  </p>
                ) : null}
                <HoardDropdown
                  id="bg-skills"
                  labelId="bg-skills-label"
                  value=""
                  options={availableSkills}
                  placeholder="Choose option"
                  hasError={skillError}
                  onChange={handleSelectSkill}
                />
                {draft.skills.length > 0 ? (
                  <div className="mh-hb-spell-chips" aria-label="Selected skill proficiencies">
                    {draft.skills.map((skill) => (
                      <button
                        key={skill}
                        type="button"
                        className="mh-hb-spell-chip"
                        onClick={() => handleRemoveSkill(skill)}
                        aria-label={`Remove ${skill}`}
                      >
                        <span>{skill}</span>
                        <span aria-hidden="true">×</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="mh-hb-field">
                <label id="bg-tool-label" htmlFor="bg-tool" className="mh-hb-field__label">
                  Tool / Gaming Set Proficiency
                </label>
                <HoardDropdown
                  id="bg-tool"
                  labelId="bg-tool-label"
                  value={draft.toolProficiency}
                  options={TOOL_PROFICIENCY_OPTIONS}
                  placeholder="Choose option"
                  onChange={(value) => onUpdateIdentity({ toolProficiency: value })}
                />
              </div>

              <div className="mh-hb-field">
                <label htmlFor="bg-lore" className="mh-hb-field__label">
                  Origin Lore &amp; Narrative Hook
                  <span className="mh-required-star" aria-hidden="true">
                    *
                  </span>
                </label>
                <textarea
                  id="bg-lore"
                  className="mh-input mh-hb-textarea"
                  rows={5}
                  value={draft.lore}
                  onChange={(event) => onUpdateIdentity({ lore: event.target.value })}
                  placeholder="You spent years cataloging ancient ledgers, forgotten maps, and sealed treaties for the Magpie Archive..."
                />
              </div>
            </SmartScrollBody>
          </section>

          <section
            className="mh-hb-card mh-hb-card--fill"
            aria-label="Starting Equipment and Features"
          >
            <div className="mh-hb-card__inner">
              <div className="mh-panel__header">
                <div className="mh-hb-card__head">
                  <div>
                    <p className="mh-hb-card__eyebrow">STARTING EQUIPMENT &amp; FEATURES</p>
                    <p className="mh-hb-card__subtitle">
                      Configure 2024 equipment packages (A: Gear + GP, B: 50 GP) &amp; traits.
                    </p>
                  </div>
                  <button type="button" className="mh-hb-add-btn" onClick={handleAddFeature}>
                    + Add Feature
                  </button>
                </div>

                <div className="mh-bg-equip-box">
                  <p className="mh-bg-equip-box__eyebrow">STARTING EQUIPMENT PACKAGES (2024)</p>
                  <div className="mh-bg-equip-box__grid">
                    <div className="mh-hb-field mh-hb-field--nested">
                      <label htmlFor="bg-equip-a" className="mh-hb-field__label">
                        Package A (Equipment + Gold)
                      </label>
                      <input
                        id="bg-equip-a"
                        type="text"
                        className="mh-input"
                        value={draft.equipmentPackageA}
                        onChange={(event) =>
                          onUpdateIdentity({ equipmentPackageA: event.target.value })
                        }
                        placeholder="Calligrapher's Supplies, Ledger, Lamp, 12 GP"
                      />
                    </div>

                    <div className="mh-hb-field mh-hb-field--nested">
                      <label htmlFor="bg-equip-b" className="mh-hb-field__label">
                        Package B (Gold Alternative)
                      </label>
                      <input
                        id="bg-equip-b"
                        type="text"
                        className="mh-input"
                        value={draft.equipmentPackageB}
                        onChange={(event) =>
                          onUpdateIdentity({ equipmentPackageB: event.target.value })
                        }
                        placeholder="50 GP"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <SmartScrollBody>
                <div className="mh-class-prog__list">
                  {selectedFeatMeta ? (
                    <div className="mh-class-prog__item mh-class-prog__item--milestone">
                      <div className="mh-class-prog__row mh-class-prog__row--static">
                        <span className="mh-class-prog__info">
                          <span className="mh-class-prog__name">
                            Origin Feat: {selectedFeatMeta.name}
                          </span>
                          <span className="mh-class-prog__desc">{selectedFeatMeta.summary}</span>
                        </span>
                        <span className="mh-class-prog__tag">SRD 5.2 Feat</span>
                      </div>
                    </div>
                  ) : null}

                  {draft.features.map((feature) => {
                    const isExpanded = expandedFeatureId === feature.id;
                    const badge = summarizeBackgroundFeature(feature);

                    return (
                      <div key={feature.id} className="mh-class-prog__item">
                        <button
                          type="button"
                          className="mh-class-prog__row"
                          aria-expanded={isExpanded}
                          onClick={() => setExpandedFeatureId(isExpanded ? null : feature.id)}
                        >
                          <span className="mh-class-prog__info">
                            <span className="mh-class-prog__name">{feature.name}</span>
                            <span className="mh-class-prog__desc">
                              {feature.description || 'Custom background feature'}
                            </span>
                          </span>
                          <span className="mh-class-prog__tag">{badge}</span>
                          <span className="mh-class-prog__chevron" aria-hidden="true">
                            {isExpanded ? '▴' : '▾'}
                          </span>
                        </button>

                        {isExpanded && (
                          <div className="mh-class-prog__details mh-class-prog__details--flush">
                            <p className="mh-class-prog__full-desc">
                              {feature.description || 'No description added yet.'}
                            </p>
                            <div className="mh-class-prog__row-actions">
                              <button
                                type="button"
                                className="mh-hb-inline-edit"
                                onClick={() => handleEditFeature(feature.id)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="mh-hb-inline-remove"
                                onClick={() => onRemoveFeature(feature.id)}
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {!selectedFeatMeta && draft.features.length === 0 ? (
                    <div className="mh-hb-traits-empty">
                      <p>No background features added yet.</p>
                      <p className="mh-hb-traits-empty__hint">
                        Pick an Origin Feat on the left or click &ldquo;+ Add Feature&rdquo; to
                        attach custom traits.
                      </p>
                    </div>
                  ) : null}
                </div>
              </SmartScrollBody>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
