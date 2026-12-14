import type { HomebrewEntryDto } from '@magpies-hoard/domain';
import { Link, useNavigate } from 'react-router-dom';
import type {
  SpeciesCreatorDraft,
  SpeciesTraitDraft,
} from '../../../viewmodels/speciesCreatorViewModel';
import { HomebrewStepBar } from '../../components/HomebrewStepBar';

function formatTraitOverviewText(trait: SpeciesTraitDraft): string {
  const parts: string[] = [];

  if (trait.attachments.modifiers.length > 0) {
    parts.push(`Modifiers: ${trait.attachments.modifiers.map((m) => m.label).join(', ')}`);
  }
  if (trait.attachments.options.length > 0) {
    parts.push(
      `${trait.attachments.options.length} Options: ${trait.attachments.options.map((o) => o.label).join(', ')}`,
    );
  }
  if (trait.attachments.spells.length > 0) {
    parts.push(
      `Spells: ${trait.attachments.spells.map((s) => (s.levelRequired ? `${s.label} (L${s.levelRequired})` : s.label)).join(', ')}`,
    );
  }
  if (trait.attachments.actions.length > 0) {
    parts.push(`Actions: ${trait.attachments.actions.map((a) => a.label).join(', ')}`);
  }
  if (trait.attachments.prerequisites.length > 0) {
    parts.push(`Prerequisites: ${trait.attachments.prerequisites.map((p) => p.label).join(', ')}`);
  }
  if (trait.attachments.creatures.length > 0) {
    parts.push(`Creatures: ${trait.attachments.creatures.map((c) => c.label).join(', ')}`);
  }

  if (parts.length > 0) {
    return parts.join(' · ');
  }

  return trait.description || 'Custom species trait ready for tabletop play.';
}

export interface SpeciesOverviewPageProps {
  draft: SpeciesCreatorDraft;
  isSaving: boolean;
  error: string | null;
  onSaveSpecies: () => Promise<HomebrewEntryDto | null>;
  onResetDraft: () => void;
}

export function SpeciesOverviewPage({
  draft,
  isSaving,
  error,
  onSaveSpecies,
  onResetDraft,
}: SpeciesOverviewPageProps) {
  const navigate = useNavigate();

  const handleSave = async () => {
    const created = await onSaveSpecies();
    if (created) {
      onResetDraft();
      navigate('/homebrew');
    }
  };

  return (
    <div className="mh-hb-page">
      <HomebrewStepBar activeStep={2} stepOneLabel="I. Species & Traits" />

      <main className="mh-hb-editor">
        <header className="mh-hb-editor__bar">
          <div className="mh-hb-editor__bar-left">
            <Link to="/homebrew/new/species" className="mh-hb-back-btn mh-hb-back-btn--wide">
              ← Edit Species
            </Link>
            <h1 className="mh-hb-editor__title">Species Overview</h1>
          </div>

          <button
            type="button"
            className="mh-hb-primary-btn mh-hb-primary-btn--wide"
            disabled={isSaving || draft.name.trim().length === 0}
            onClick={() => void handleSave()}
          >
            {isSaving ? 'Saving…' : 'Save Species to Hoard →'}
          </button>
        </header>

        {error ? (
          <div className="mh-hb-error" role="alert">
            {error}
          </div>
        ) : null}

        <section className="mh-hb-overview-card" aria-label="Homebrew Species Summary">
          <p className="mh-hb-card__eyebrow">HOMEBREW SPECIES &nbsp;·&nbsp; READY TO SAVE</p>
          <h2 className="mh-hb-overview__name">{draft.name || 'Unnamed Species'}</h2>
          <p className="mh-hb-overview__lead">
            {draft.shortDescription
              ? `${draft.shortDescription} Ready to appear in Step I of the Character Creator.`
              : 'Ready to appear in Step I of the Character Creator.'}
          </p>

          <div className="mh-hb-overview__grid">
            <div className="mh-hb-overview-tile">
              <p className="mh-hb-overview-tile__title">CORE STATS</p>
              <p className="mh-hb-overview-tile__body">
                Size: {draft.size} &nbsp;·&nbsp; Speed: {draft.speedFt} ft
                {draft.climbingSpeedFt ? ` · Climb: ${draft.climbingSpeedFt} ft` : ''}
                {draft.swimmingSpeedFt ? ` · Swim: ${draft.swimmingSpeedFt} ft` : ''}
                {' '}· Creature Type: {draft.creatureType}
              </p>
            </div>

            <div className="mh-hb-overview-tile">
              <p className="mh-hb-overview-tile__title">TEMPLATE &amp; SOURCE</p>
              <p className="mh-hb-overview-tile__body">
                Created from Scratch &nbsp;·&nbsp; Tag: homebrew (Private Vault)
              </p>
            </div>

            {draft.traits.map((trait) => (
              <div key={trait.id} className="mh-hb-overview-tile">
                <p className="mh-hb-overview-tile__title">{trait.name.toUpperCase()}</p>
                <p className="mh-hb-overview-tile__body">{formatTraitOverviewText(trait)}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
