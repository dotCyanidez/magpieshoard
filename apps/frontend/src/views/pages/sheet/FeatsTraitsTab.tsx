import { useState } from 'react';
import {
  SRD_SKILLS,
  resolveDerivedSavingThrowLevel,
  resolveDerivedSkillLevel,
  type BackgroundDto,
  type ClassDto,
  type DerivedCharacterStatsDto,
  type RulesFeatureDto,
  type SpeciesDto,
} from '@magpies-hoard/domain';
import { SeamlessCollapsible } from '../../components/SeamlessCollapsible';

export interface FeatsTraitsTabProps {
  level: number;
  species: SpeciesDto | null;
  classRules: ClassDto | null;
  subclassFeatures: readonly RulesFeatureDto[];
  background: BackgroundDto | null;
  derived: DerivedCharacterStatsDto;
  knownLanguages: readonly string[];
  expendedFeatures?: Record<string, number>;
  disabled?: boolean;
  onToggleFeatureUse?: (featureId: string, useIndex: number) => void;
}

type FeatureFilter = 'all' | 'class' | 'species' | 'feats' | 'proficiencies';

export function FeatsTraitsTab({
  level,
  species,
  classRules,
  subclassFeatures,
  background,
  derived,
  knownLanguages,
  expendedFeatures = {},
  disabled = false,
  onToggleFeatureUse,
}: FeatsTraitsTabProps) {
  const [filter, setFilter] = useState<FeatureFilter>('all');

  const renderFeatureUses = (feat: RulesFeatureDto) => {
    const maxUses = feat.maxUses ?? 0;
    if (maxUses <= 0 || !onToggleFeatureUse) return null;
    const used = expendedFeatures[feat.id] ?? 0;
    return (
      <div className="mh-feature-resource mh-feature-resource--inline">
        <div className="mh-slot-pips" aria-label={`${feat.name} Uses`}>
          <span className="mh-slot-pips__label">
            Uses ({Math.max(0, maxUses - used)}/{maxUses})
          </span>
          {Array.from({ length: maxUses }, (_, idx) => {
            const useIndex = idx + 1;
            const expended = used >= useIndex;
            return (
              <button
                key={useIndex}
                type="button"
                data-testid={`trait-use-${feat.id}-${useIndex}`}
                aria-label={`${feat.name} Use ${useIndex}`}
                aria-pressed={expended}
                disabled={disabled}
                className={expended ? 'mh-slot-pip mh-slot-pip--used' : 'mh-slot-pip'}
                onClick={() => onToggleFeatureUse(feat.id, useIndex)}
              >
                {expended ? '◆' : '◇'}
              </button>
            );
          })}
        </div>
        {feat.recharge && (
          <span className="mh-action-pill mh-action-pill--muted">
            {feat.recharge === 'short_rest' ? 'Short Rest' : 'Long Rest'}
          </span>
        )}
      </div>
    );
  };

  const speciesFeatures = species?.features ?? [];
  const classFeatures = (classRules?.features ?? []).filter((f) => (f.levelRequired ?? 1) <= level);
  const backgroundFeatures = background?.features ?? [];

  const proficientSkills = SRD_SKILLS.filter(
    (s) => resolveDerivedSkillLevel(derived.skills[s.id]) !== 'none',
  ).map((s) => {
    const lv = resolveDerivedSkillLevel(derived.skills[s.id]);
    if (lv === 'expertise') return `${s.name} (Expertise)`;
    if (lv === 'half') return `${s.name} (Half)`;
    return s.name;
  });
  const proficientSaves = Object.entries(derived.savingThrows)
    .filter(([, val]) => resolveDerivedSavingThrowLevel(val) !== 'none')
    .map(([key, val]) => {
      const lv = resolveDerivedSavingThrowLevel(val);
      if (lv === 'expertise') return `${key} (Expertise)`;
      if (lv === 'half') return `${key} (Half)`;
      return key;
    });

  const showFeatures = filter !== 'proficiencies';
  const showProficiencies = filter === 'all' || filter === 'proficiencies';

  const hasAnyFeature =
    speciesFeatures.length > 0 ||
    classFeatures.length > 0 ||
    subclassFeatures.length > 0 ||
    backgroundFeatures.length > 0;

  return (
    <div className="mh-tab-panel mh-tab-panel--v8" role="tabpanel" aria-labelledby="rail-tab-5">
      <div>
        <p className="mh-v8-eyebrow">FEATURES &amp; TRAINING</p>
        <h2 className="mh-v8-page-title">Feats, Traits &amp; Proficiencies</h2>
      </div>

      <div className="mh-spell-filters" role="group" aria-label="Filter features">
        {(
          [
            ['all', 'All'],
            ['class', 'Class'],
            ['species', 'Species'],
            ['feats', 'Feats'],
            ['proficiencies', 'Proficiencies'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={filter === id ? 'mh-filter-pill mh-filter-pill--active' : 'mh-filter-pill'}
            onClick={() => setFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {showFeatures && (
        <section className="mh-v8-section" aria-label="Feats and Traits">
          {!hasAnyFeature ? (
            <SeamlessCollapsible title="Character Traits">
              <p>Species, class, and background features for Level {level}.</p>
            </SeamlessCollapsible>
          ) : (
            <div className="mh-features-list mh-features-list--v8">
              {(filter === 'all' || filter === 'feats') &&
                backgroundFeatures.map((feat) => (
                  <SeamlessCollapsible
                    key={feat.id}
                    title={feat.name}
                    summary={`Origin Feat · ${background?.name ?? 'Background'}`}
                  >
                    <p>{feat.description}</p>
                  </SeamlessCollapsible>
                ))}

              {(filter === 'all' || filter === 'species') &&
                speciesFeatures.map((feat) => (
                  <SeamlessCollapsible
                    key={feat.id}
                    title={feat.name}
                    summary={`${species?.name ?? 'Species'} Trait`}
                  >
                    <p>{feat.description}</p>
                  </SeamlessCollapsible>
                ))}

              {(filter === 'all' || filter === 'class') &&
                classFeatures.map((feat) => (
                  <SeamlessCollapsible
                    key={feat.id}
                    title={feat.name}
                    summary={`${classRules?.name ?? 'Class'} · Lv ${feat.levelRequired ?? 1}`}
                  >
                    <p>{feat.description}</p>
                    {renderFeatureUses(feat)}
                  </SeamlessCollapsible>
                ))}

              {(filter === 'all' || filter === 'class') &&
                subclassFeatures.map((feat) => (
                  <SeamlessCollapsible
                    key={feat.id}
                    title={feat.name}
                    summary={`Subclass · Lv ${feat.levelRequired ?? 3}`}
                  >
                    <p>{feat.description}</p>
                    {renderFeatureUses(feat)}
                  </SeamlessCollapsible>
                ))}
            </div>
          )}
        </section>
      )}

      {showProficiencies && (
        <section className="mh-v8-section" aria-label="Proficiencies and Languages">
          <p className="mh-v8-eyebrow" style={{ marginBottom: '12px' }}>
            PROFICIENCIES &amp; LANGUAGES
          </p>
          <div className="mh-prof-grid">
            <div className="mh-prof-card mh-prof-card--v8">
              <span className="mh-prof-card__label">SAVING THROWS</span>
              <p className="mh-prof-card__value">
                {proficientSaves.length > 0 ? proficientSaves.join(', ') : 'None'}
              </p>
            </div>
            <div className="mh-prof-card mh-prof-card--v8">
              <span className="mh-prof-card__label">SKILLS</span>
              <p className="mh-prof-card__value">
                {proficientSkills.length > 0 ? proficientSkills.join(', ') : 'None'}
              </p>
            </div>
            <div className="mh-prof-card mh-prof-card--v8">
              <span className="mh-prof-card__label">ORIGIN FEAT</span>
              <p className="mh-prof-card__value">{background?.originFeatName ?? '—'}</p>
            </div>
            <div className="mh-prof-card mh-prof-card--v8">
              <span className="mh-prof-card__label">LANGUAGES</span>
              <p className="mh-prof-card__value">
                {knownLanguages.length > 0 ? knownLanguages.join(', ') : 'Common'}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
