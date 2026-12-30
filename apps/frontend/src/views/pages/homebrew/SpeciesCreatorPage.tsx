import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type {
  SpeciesCreatorDraft,
  SpeciesIdentityUpdate,
  SpeciesTraitDraft,
} from '../../../viewmodels/speciesCreatorViewModel';
import { HomebrewStepBar } from '../../components/HomebrewStepBar';
import { SmartScrollBody } from '../../components/SmartScrollBody';

const SPECIES_SIZES = ['Medium or Small', 'Medium', 'Small', 'Large'] as const;

const CREATURE_TYPES = [
  'Humanoid',
  'Fey',
  'Construct',
  'Celestial',
  'Dragon',
  'Elemental',
  'Fiend',
  'Giant',
  'Monstrosity',
  'Undead',
] as const;

function summarizeTrait(trait: SpeciesTraitDraft): { subtitle: string; badge: string } {
  const counts: Array<{ count: number; singular: string; plural: string }> = [
    { count: trait.attachments.modifiers.length, singular: 'Modifier', plural: 'Modifiers' },
    { count: trait.attachments.options.length, singular: 'Option', plural: 'Options' },
    { count: trait.attachments.spells.length, singular: 'Spell', plural: 'Spells' },
    { count: trait.attachments.actions.length, singular: 'Action', plural: 'Actions' },
    {
      count: trait.attachments.prerequisites.length,
      singular: 'Prerequisite',
      plural: 'Prerequisites',
    },
    { count: trait.attachments.creatures.length, singular: 'Creature', plural: 'Creatures' },
  ];

  const primary = counts.find((item) => item.count > 0);
  const badge = primary
    ? `${primary.count} ${primary.count === 1 ? primary.singular : primary.plural}`
    : 'Trait';

  const firstAttachments = [
    ...trait.attachments.modifiers,
    ...trait.attachments.options,
    ...trait.attachments.spells,
    ...trait.attachments.actions,
    ...trait.attachments.prerequisites,
    ...trait.attachments.creatures,
  ];

  const subtitle =
    firstAttachments.length > 0
      ? firstAttachments.map((item) => item.label).join(', ')
      : trait.description || 'Custom species trait';

  return { subtitle, badge };
}

export interface SpeciesCreatorPageProps {
  draft: SpeciesCreatorDraft;
  canContinueToOverview: boolean;
  onUpdateIdentity: (partial: SpeciesIdentityUpdate) => void;
  onStartNewTrait: () => void;
  onStartEditTrait: (traitId: string) => void;
  onRemoveTrait: (traitId: string) => void;
}

export function SpeciesCreatorPage({
  draft,
  canContinueToOverview,
  onUpdateIdentity,
  onStartNewTrait,
  onStartEditTrait,
  onRemoveTrait,
}: SpeciesCreatorPageProps) {
  const navigate = useNavigate();
  const [expandedTraitIds, setExpandedTraitIds] = useState<Record<string, boolean>>({});

  const toggleTrait = (traitId: string) => {
    setExpandedTraitIds((prev) => ({ ...prev, [traitId]: !prev[traitId] }));
  };

  const handleAddTrait = () => {
    onStartNewTrait();
    navigate('/homebrew/new/species/traits/new');
  };

  const handleEditTrait = (traitId: string) => {
    onStartEditTrait(traitId);
    navigate(`/homebrew/new/species/traits/${encodeURIComponent(traitId)}`);
  };

  const handleContinue = () => {
    if (!canContinueToOverview) {
      return;
    }
    navigate('/homebrew/new/species/overview');
  };

  return (
    <div className="mh-hb-page">
      <HomebrewStepBar activeStep={1} stepOneLabel="I. Species & Traits" />

      <main className="mh-hb-editor">
        <header className="mh-hb-editor__bar">
          <div className="mh-hb-editor__bar-left">
            <Link to="/homebrew/new" className="mh-hb-back-btn">
              ← Back
            </Link>
            <h1 className="mh-hb-editor__title">Create Homebrew Species</h1>
          </div>

          <button
            type="button"
            className="mh-hb-primary-btn"
            disabled={!canContinueToOverview}
            onClick={handleContinue}
          >
            Continue to Overview →
          </button>
        </header>

        <div className="mh-hb-editor__grid">
          <section className="mh-hb-card" aria-label="Species Identity and Basics">
            <p className="mh-hb-card__eyebrow">SPECIES IDENTITY &amp; BASICS</p>
            <p className="mh-hb-card__subtitle">
              Configure core species attributes and tabletop lore.
            </p>

            <div className="mh-hb-form">
              <label className="mh-field" htmlFor="species-name">
                <span className="mh-field__label">
                  Species Name
                  <span className="mh-required-star" aria-hidden="true">
                    *
                  </span>
                </span>
                <input
                  id="species-name"
                  type="text"
                  className="mh-input"
                  value={draft.name}
                  onChange={(event) => onUpdateIdentity({ name: event.target.value })}
                  placeholder="Vesperian"
                  maxLength={80}
                />
              </label>

              <label className="mh-field" htmlFor="species-short-desc">
                <span className="mh-field__label">Short Description (Grid Card)</span>
                <input
                  id="species-short-desc"
                  type="text"
                  className="mh-input"
                  value={draft.shortDescription}
                  onChange={(event) => onUpdateIdentity({ shortDescription: event.target.value })}
                  placeholder="Twilight-born wanderers with keen senses and silvered wings."
                  maxLength={240}
                />
              </label>

              <div className="mh-hb-form__row">
                <div className="mh-field">
                  <label className="mh-field__label" htmlFor="species-size">
                    Size
                  </label>
                  <select
                    id="species-size"
                    className="mh-input"
                    value={draft.size}
                    onChange={(event) => onUpdateIdentity({ size: event.target.value })}
                  >
                    {SPECIES_SIZES.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="mh-field" htmlFor="species-speed">
                  <span className="mh-field__label">Walking Speed (ft)</span>
                  <input
                    id="species-speed"
                    type="text"
                    inputMode="numeric"
                    className="mh-input"
                    value={draft.speedFt === 0 ? '' : String(draft.speedFt)}
                    placeholder="30"
                    onChange={(event) => {
                      const digits = event.target.value.replace(/[^0-9]/g, '');
                      onUpdateIdentity({ speedFt: digits ? Number(digits) : 0 });
                    }}
                  />
                </label>
              </div>

              <div className="mh-hb-form__row">
                <label className="mh-field" htmlFor="species-climbing-speed">
                  <span className="mh-field__label">Climbing Speed (ft)</span>
                  <input
                    id="species-climbing-speed"
                    type="text"
                    inputMode="numeric"
                    className="mh-input"
                    value={draft.climbingSpeedFt != null ? String(draft.climbingSpeedFt) : ''}
                    placeholder="e.g. 30"
                    onChange={(event) => {
                      const digits = event.target.value.replace(/[^0-9]/g, '');
                      onUpdateIdentity({
                        climbingSpeedFt: digits ? Number(digits) : null,
                      });
                    }}
                  />
                </label>

                <label className="mh-field" htmlFor="species-swimming-speed">
                  <span className="mh-field__label">Swimming Speed (ft)</span>
                  <input
                    id="species-swimming-speed"
                    type="text"
                    inputMode="numeric"
                    className="mh-input"
                    value={draft.swimmingSpeedFt != null ? String(draft.swimmingSpeedFt) : ''}
                    placeholder="e.g. 30"
                    onChange={(event) => {
                      const digits = event.target.value.replace(/[^0-9]/g, '');
                      onUpdateIdentity({
                        swimmingSpeedFt: digits ? Number(digits) : null,
                      });
                    }}
                  />
                </label>
              </div>

              <div className="mh-hb-form__row">
                <label className="mh-field" htmlFor="species-creature-type">
                  <span className="mh-field__label">Creature Type</span>
                  <select
                    id="species-creature-type"
                    className="mh-input"
                    value={draft.creatureType}
                    onChange={(event) => onUpdateIdentity({ creatureType: event.target.value })}
                  >
                    {CREATURE_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="mh-field">
                  <span className="mh-field__label">Has Subspecies / Lineages?</span>
                  <div className="mh-hb-toggle-group" role="group" aria-label="Has Subspecies">
                    <button
                      type="button"
                      className={
                        draft.hasSubspecies
                          ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                          : 'mh-hb-toggle-btn'
                      }
                      aria-pressed={draft.hasSubspecies}
                      onClick={() => onUpdateIdentity({ hasSubspecies: true })}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      className={
                        !draft.hasSubspecies
                          ? 'mh-hb-toggle-btn mh-hb-toggle-btn--active'
                          : 'mh-hb-toggle-btn'
                      }
                      aria-pressed={!draft.hasSubspecies}
                      onClick={() => onUpdateIdentity({ hasSubspecies: false })}
                    >
                      No
                    </button>
                  </div>
                </div>
              </div>

              <label className="mh-field" htmlFor="species-lore">
                <span className="mh-field__label">Lore &amp; Appearance</span>
                <textarea
                  id="species-lore"
                  className="mh-input mh-textarea mh-hb-lore-textarea"
                  rows={7}
                  value={draft.lore}
                  onChange={(event) => onUpdateIdentity({ lore: event.target.value })}
                  placeholder="Describe the species' heritage, culture, and roleplaying flavor..."
                  maxLength={5000}
                />
              </label>
            </div>
          </section>

          <section
            className="mh-hb-card mh-hb-card--fill"
            aria-label="Species Traits and Mechanics"
          >
            <div className="mh-hb-card__inner">
              <div className="mh-panel__header">
                <div className="mh-hb-card__header-row">
                  <div>
                    <p className="mh-hb-card__eyebrow">SPECIES TRAITS &amp; MECHANICS</p>
                    <p className="mh-hb-card__subtitle">
                      Seamless inline traits with modular Modifiers, Options, Actions &amp; Spells.
                    </p>
                  </div>

                  <button type="button" className="mh-hb-gold-outline-btn" onClick={handleAddTrait}>
                    + Add Trait
                  </button>
                </div>
              </div>

              <SmartScrollBody>
                {draft.traits.length === 0 ? (
                  <div className="mh-hb-traits-empty">
                    <p>No species traits added yet.</p>
                    <p className="mh-hb-traits-empty__hint">
                      Click <strong>+ Add Trait</strong> to attach senses, choices, innate spells,
                      or actions.
                    </p>
                  </div>
                ) : (
                  <div className="mh-hb-traits-list">
                    {draft.traits.map((trait) => {
                      const isOpen = Boolean(expandedTraitIds[trait.id]);
                      const { subtitle, badge } = summarizeTrait(trait);

                      return (
                        <div key={trait.id} className="mh-hb-trait-row">
                          <button
                            type="button"
                            className="mh-hb-trait-row__trigger"
                            aria-expanded={isOpen}
                            onClick={() => toggleTrait(trait.id)}
                          >
                            <div className="mh-hb-trait-row__info">
                              <span className="mh-hb-trait-row__name">{trait.name}</span>
                              <span className="mh-hb-trait-row__sub">{subtitle}</span>
                            </div>
                            <div className="mh-hb-trait-row__meta">
                              <span className="mh-hb-trait-row__badge">{badge}</span>
                              <span className="mh-hb-trait-row__chevron" aria-hidden="true">
                                {isOpen ? '▴' : '▾'}
                              </span>
                            </div>
                          </button>

                          {isOpen ? (
                            <div className="mh-hb-trait-row__body">
                              {trait.description ? (
                                <p className="mh-hb-trait-row__desc">{trait.description}</p>
                              ) : null}
                              <div className="mh-hb-trait-row__actions">
                                <button
                                  type="button"
                                  className="mh-hb-link-btn"
                                  onClick={() => handleEditTrait(trait.id)}
                                >
                                  Edit trait
                                </button>
                                <button
                                  type="button"
                                  className="mh-hb-link-btn mh-hb-link-btn--muted"
                                  onClick={() => onRemoveTrait(trait.id)}
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          ) : null}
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
