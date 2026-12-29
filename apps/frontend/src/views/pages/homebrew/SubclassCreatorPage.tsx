import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { ClassFeatureDraft } from '../../../viewmodels/classCreatorViewModel';
import {
  SRD_BASE_CLASS_NAMES,
  SRD_SUBCLASS_TEMPLATES,
  type SubclassCreatorDraft,
  type SubclassIdentityUpdate,
} from '../../../viewmodels/subclassCreatorViewModel';
import { HoardDropdown } from '../../components/HoardDropdown';
import { HomebrewStepBar } from '../../components/HomebrewStepBar';
import { SmartScrollBody } from '../../components/SmartScrollBody';

export interface SubclassCreatorPageProps {
  draft: SubclassCreatorDraft;
  levelGaps: readonly number[];
  canContinueToOverview: boolean;
  onUpdateIdentity: (partial: SubclassIdentityUpdate) => void;
  onCopyFromTemplate: (templateName: string) => void;
  onStartNewFeature: (defaultLevel?: number) => void;
  onStartEditFeature: (featureId: string) => void;
  onRemoveFeature: (featureId: string) => void;
}

const SPELLCASTING_ABILITIES = [
  'Intelligence',
  'Wisdom',
  'Charisma',
  'Strength',
  'Dexterity',
  'Constitution',
];

function formatLevelGapList(levels: readonly number[]): string {
  if (levels.length === 0) {
    return '';
  }
  if (levels.length === 1) {
    return String(levels[0]);
  }
  return `${levels.slice(0, -1).join(', ')}, and ${levels[levels.length - 1]}`;
}

function summarizeFeatureAttachments(feature: ClassFeatureDraft): string {
  const parts: string[] = [];
  if (feature.attachments.spells.length > 0) {
    parts.push(
      feature.attachments.spells.length === 1
        ? '1 Spell'
        : `${feature.attachments.spells.length} Spells`,
    );
  }
  if (feature.attachments.actions.length > 0) {
    parts.push(
      feature.attachments.actions.length === 1
        ? '1 Action'
        : `${feature.attachments.actions.length} Actions`,
    );
  }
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
  if (feature.attachments.creatures.length > 0) {
    parts.push(
      feature.attachments.creatures.length === 1
        ? '1 Creature'
        : `${feature.attachments.creatures.length} Creatures`,
    );
  }
  if (feature.attachments.prerequisites.length > 0 && parts.length === 0) {
    parts.push('Prerequisite');
  }
  return parts.length > 0 ? parts.slice(0, 2).join(' + ') : 'Feature';
}

export function SubclassCreatorPage({
  draft,
  levelGaps,
  canContinueToOverview,
  onUpdateIdentity,
  onCopyFromTemplate,
  onStartNewFeature,
  onStartEditFeature,
  onRemoveFeature,
}: SubclassCreatorPageProps) {
  const navigate = useNavigate();
  const [expandedFeatureId, setExpandedFeatureId] = useState<string | null>(null);

  const templateOptions = (
    draft.baseClass
      ? SRD_SUBCLASS_TEMPLATES.filter((item) => item.baseClass === draft.baseClass)
      : SRD_SUBCLASS_TEMPLATES
  ).map((item) => ({
    value: item.name,
    label: `${item.name} (SRD 5.2)`,
  }));

  const handleAddFeature = (defaultLevel?: number) => {
    onStartNewFeature(defaultLevel);
    navigate('/homebrew/new/subclass/features/new');
  };

  const handleEditFeature = (featureId: string) => {
    onStartEditFeature(featureId);
    navigate(`/homebrew/new/subclass/features/${featureId}`);
  };

  const filledLevels = new Set(draft.features.map((feature) => feature.level));
  const chronologicalRows = [
    ...draft.features.map((feature, index) => ({
      kind: 'feature' as const,
      level: feature.level,
      order: index,
      feature,
    })),
    ...levelGaps
      .filter((lv) => !filledLevels.has(lv))
      .map((lv, index) => ({
        kind: 'gap' as const,
        level: lv,
        order: 1000 + index,
      })),
  ].sort((a, b) => a.level - b.level || a.order - b.order);

  const rightHeading = draft.baseClass
    ? `${draft.baseClass.toUpperCase()} SUBCLASS LEVEL GAPS (2024 RULES)`
    : 'SUBCLASS LEVEL GAPS (2024 RULES)';

  const rightSubtitle = draft.baseClass
    ? `Auto-aligned to ${draft.baseClass} subclass levels: ${formatLevelGapList(levelGaps)}.`
    : 'Select a Base Class to auto-populate its 2024 subclass level gaps.';

  return (
    <div className="mh-hb-page">
      <HomebrewStepBar activeStep={1} stepOneLabel="I. Base Class & Info" />

      <main className="mh-hb-editor">
        <header className="mh-hb-editor__bar">
          <div className="mh-hb-editor__bar-left">
            <Link to="/homebrew/new" className="mh-hb-back-btn">
              ← Back
            </Link>
            <h1 className="mh-hb-editor__title">Create Homebrew Subclass</h1>
          </div>

          <button
            type="button"
            className="mh-hb-primary-btn"
            disabled={!canContinueToOverview}
            onClick={() => navigate('/homebrew/new/subclass/overview')}
          >
            Continue to Overview →
          </button>
        </header>

        <div className="mh-hb-editor__grid">
          <section className="mh-hb-card" aria-label="Subclass Identity and Base Class">
            <p className="mh-hb-card__eyebrow">SUBCLASS IDENTITY &amp; BASE CLASS</p>
            <p className="mh-hb-card__subtitle">
              Attach to any SRD 5.2 class — subclass level gaps auto-populate.
            </p>

            <div className="mh-hb-field">
              <label
                id="subclass-base-class-label"
                htmlFor="subclass-base-class"
                className="mh-hb-field__label"
              >
                Base Class
                <span className="mh-required-star" aria-hidden="true">
                  *
                </span>
              </label>
              <HoardDropdown
                id="subclass-base-class"
                labelId="subclass-base-class-label"
                value={draft.baseClass}
                options={SRD_BASE_CLASS_NAMES}
                placeholder="Choose option"
                onChange={(value) => onUpdateIdentity({ baseClass: value })}
              />
            </div>

            <div className="mh-hb-field">
              <label
                id="subclass-copy-label"
                htmlFor="subclass-copy"
                className="mh-hb-field__label"
              >
                Use Preexisting Template (Optional)
              </label>
              <HoardDropdown
                id="subclass-copy"
                labelId="subclass-copy-label"
                value={draft.copyFromSubclass}
                options={templateOptions}
                placeholder="Choose option"
                onChange={onCopyFromTemplate}
              />
            </div>

            <div className="mh-hb-field">
              <label htmlFor="subclass-name" className="mh-hb-field__label">
                Subclass Name
                <span className="mh-required-star" aria-hidden="true">
                  *
                </span>
              </label>
              <input
                id="subclass-name"
                type="text"
                className="mh-input"
                value={draft.name}
                onChange={(event) => onUpdateIdentity({ name: event.target.value })}
                placeholder="e.g. Oath of the Gilded Wing"
              />
            </div>

            <div className="mh-hb-form__row mh-hb-field--row-gap">
              <div className="mh-hb-field mh-hb-field--nested">
                <span id="subclass-spellcasting-label" className="mh-hb-field__label">
                  Grants Additional Spellcasting?
                </span>
                <div
                  className="mh-hb-toggle-group"
                  role="group"
                  aria-labelledby="subclass-spellcasting-label"
                >
                  <button
                    type="button"
                    className={
                      draft.grantsAdditionalSpellcasting
                        ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                        : 'mh-hb-toggle-btn'
                    }
                    aria-pressed={draft.grantsAdditionalSpellcasting}
                    onClick={() => onUpdateIdentity({ grantsAdditionalSpellcasting: true })}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    className={
                      !draft.grantsAdditionalSpellcasting
                        ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                        : 'mh-hb-toggle-btn'
                    }
                    aria-pressed={!draft.grantsAdditionalSpellcasting}
                    onClick={() => onUpdateIdentity({ grantsAdditionalSpellcasting: false })}
                  >
                    No
                  </button>
                </div>
              </div>

              <div className="mh-hb-field mh-hb-field--nested">
                <label
                  id="subclass-spell-ability-label"
                  htmlFor="subclass-spell-ability"
                  className="mh-hb-field__label"
                >
                  Spellcasting Ability
                </label>
                <HoardDropdown
                  id="subclass-spell-ability"
                  labelId="subclass-spell-ability-label"
                  value={draft.spellcastingAbility}
                  options={SPELLCASTING_ABILITIES}
                  placeholder="Choose option"
                  onChange={(value) => onUpdateIdentity({ spellcastingAbility: value })}
                />
              </div>
            </div>

            <div className="mh-hb-field">
              <label htmlFor="subclass-short-desc" className="mh-hb-field__label">
                Short Description
              </label>
              <input
                id="subclass-short-desc"
                type="text"
                className="mh-input"
                value={draft.shortDescription}
                onChange={(event) => onUpdateIdentity({ shortDescription: event.target.value })}
                placeholder="Sworn guardians of forgotten hoards and ancient oaths."
              />
            </div>

            <div className="mh-hb-field">
              <label htmlFor="subclass-lore" className="mh-hb-field__label">
                Full Lore &amp; Tenets
                <span className="mh-required-star" aria-hidden="true">
                  *
                </span>
              </label>
              <textarea
                id="subclass-lore"
                className="mh-input mh-hb-textarea"
                rows={5}
                value={draft.lore}
                onChange={(event) => onUpdateIdentity({ lore: event.target.value })}
                placeholder="Paladins of the Gilded Wing swear to protect relics from falling into reckless hands..."
              />
            </div>
          </section>

          <section className="mh-hb-card mh-hb-card--fill" aria-label="Subclass Level Gaps">
            <div className="mh-hb-card__inner">
              <div className="mh-panel__header">
                <div className="mh-hb-card__head">
                  <div>
                    <p className="mh-hb-card__eyebrow">{rightHeading}</p>
                    <p className="mh-hb-card__subtitle">{rightSubtitle}</p>
                  </div>
                  <button
                    type="button"
                    className="mh-hb-add-btn"
                    onClick={() => handleAddFeature()}
                  >
                    + Add Feature
                  </button>
                </div>
              </div>

              <SmartScrollBody>
                {chronologicalRows.length === 0 ? (
                  <div className="mh-hb-traits-empty">
                    <p>No subclass features added yet.</p>
                    <p className="mh-hb-traits-empty__hint">
                      Pick a Base Class on the left or click &ldquo;+ Add Feature&rdquo; to begin.
                    </p>
                  </div>
                ) : (
                  <div className="mh-class-prog__list">
                    {chronologicalRows.map((row) => {
                      if (row.kind === 'gap') {
                        return (
                          <div
                            key={`gap-${row.level}`}
                            className="mh-class-prog__item mh-class-prog__item--milestone"
                          >
                            <button
                              type="button"
                              className="mh-class-prog__row"
                              onClick={() => handleAddFeature(row.level)}
                            >
                              <span className="mh-class-prog__lv-badge">Lv {row.level}</span>
                              <span className="mh-class-prog__info">
                                <span className="mh-class-prog__name">
                                  Open Level {row.level} Subclass Feature
                                </span>
                                <span className="mh-class-prog__desc">
                                  Click to add a Level {row.level} feature for {draft.baseClass}
                                </span>
                              </span>
                              <span className="mh-class-prog__tag">+ Add</span>
                            </button>
                          </div>
                        );
                      }

                      const { feature } = row;
                      const isExpanded = expandedFeatureId === feature.id;
                      const badge = summarizeFeatureAttachments(feature);

                      return (
                        <div key={feature.id} className="mh-class-prog__item">
                          <button
                            type="button"
                            className="mh-class-prog__row"
                            aria-expanded={isExpanded}
                            onClick={() => setExpandedFeatureId(isExpanded ? null : feature.id)}
                          >
                            <span className="mh-class-prog__lv-badge">Lv {feature.level}</span>
                            <span className="mh-class-prog__info">
                              <span className="mh-class-prog__name">{feature.name}</span>
                              <span className="mh-class-prog__desc">
                                {feature.description || 'Custom subclass feature'}
                              </span>
                            </span>
                            <span className="mh-class-prog__tag">{badge}</span>
                            <span className="mh-class-prog__chevron" aria-hidden="true">
                              {isExpanded ? '▴' : '▾'}
                            </span>
                          </button>

                          {isExpanded && (
                            <div className="mh-class-prog__details">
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
                  </div>
                )}
              </SmartScrollBody>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
