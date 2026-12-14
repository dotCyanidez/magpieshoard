import type { HomebrewEntryDto } from '@magpies-hoard/domain';
import { Link, useNavigate } from 'react-router-dom';
import {
  SRD_ORIGIN_FEATS,
  type BackgroundCreatorDraft,
} from '../../../viewmodels/backgroundCreatorViewModel';
import { HomebrewStepBar } from '../../components/HomebrewStepBar';

export interface BackgroundOverviewPageProps {
  draft: BackgroundCreatorDraft;
  isSaving: boolean;
  error: string | null;
  onSaveBackground: () => Promise<HomebrewEntryDto | null>;
  onResetDraft: () => void;
}

const ABILITY_SHORT: Record<string, string> = {
  Strength: 'STR',
  Dexterity: 'DEX',
  Constitution: 'CON',
  Intelligence: 'INT',
  Wisdom: 'WIS',
  Charisma: 'CHA',
};

export function BackgroundOverviewPage({
  draft,
  isSaving,
  error,
  onSaveBackground,
  onResetDraft,
}: BackgroundOverviewPageProps) {
  const navigate = useNavigate();

  const handleSave = async () => {
    const created = await onSaveBackground();
    if (created) {
      onResetDraft();
      navigate('/homebrew');
    }
  };

  const abilityCodes = draft.abilityBonuses.map((stat) => ABILITY_SHORT[stat] ?? stat).join(', ');
  const featMeta = SRD_ORIGIN_FEATS.find((feat) => feat.name === draft.originFeat);
  const profParts = [
    draft.skills.length > 0 ? `Skills: ${draft.skills.join(', ')}` : null,
    draft.toolProficiency ? `Tool: ${draft.toolProficiency}` : null,
  ].filter(Boolean);

  const equipA = draft.equipmentPackageA.trim() || 'Custom Starting Gear';
  const equipB = draft.equipmentPackageB.trim() || '50 GP';

  return (
    <div className="mh-hb-page">
      <HomebrewStepBar
        activeStep={3}
        stepOneLabel="I. Origin & Proficiencies"
        stepTwoLabel="II. Features & Gear"
        stepThreeLabel="III. Overview"
      />

      <main className="mh-hb-editor">
        <header className="mh-hb-editor__bar">
          <div className="mh-hb-editor__bar-left">
            <Link to="/homebrew/new/background" className="mh-hb-back-btn mh-hb-back-btn--wide">
              ← Edit Background
            </Link>
            <h1 className="mh-hb-editor__title">Background Overview</h1>
          </div>

          <button
            type="button"
            className="mh-hb-primary-btn mh-hb-primary-btn--wide"
            disabled={isSaving || !draft.name.trim()}
            onClick={() => void handleSave()}
          >
            {isSaving ? 'Saving…' : 'Save Background to Hoard →'}
          </button>
        </header>

        {error && (
          <p className="mh-modal__error mh-hb-overview__error" role="alert">
            {error}
          </p>
        )}

        <section className="mh-hb-overview" aria-label="Homebrew Background Overview">
          <p className="mh-hb-card__eyebrow">
            HOMEBREW BACKGROUND &nbsp;·&nbsp; 2024 ORIGIN READY
          </p>
          <h2 className="mh-hb-overview__name">{draft.name.trim() || 'Untitled Background'}</h2>
          <p className="mh-class-overview__summary">
            {draft.lore.trim() || 'Ready for Step III of the Character Creator.'}
          </p>

          <div className="mh-bg-overview__grid">
            <article className="mh-subclass-overview__card">
              <p className="mh-subclass-overview__card-head">ABILITY SCORE BONUSES (2024)</p>
              <p className="mh-subclass-overview__card-body">
                Allowed Stats: {abilityCodes || 'None selected'} &nbsp;(+2/+1 or +1/+1/+1)
              </p>
            </article>

            <article className="mh-subclass-overview__card">
              <p className="mh-subclass-overview__card-head">ORIGIN FEAT</p>
              <p className="mh-subclass-overview__card-body">
                {draft.originFeat
                  ? featMeta
                    ? `${featMeta.name} (SRD 5.2) — ${featMeta.summary}`
                    : draft.originFeat
                  : 'None selected'}
              </p>
            </article>

            <article className="mh-subclass-overview__card">
              <p className="mh-subclass-overview__card-head">PROFICIENCIES</p>
              <p className="mh-subclass-overview__card-body">
                {profParts.length > 0 ? profParts.join('  ·  ') : 'No proficiencies configured'}
              </p>
            </article>

            <article className="mh-subclass-overview__card">
              <p className="mh-subclass-overview__card-head">STARTING EQUIPMENT</p>
              <p className="mh-subclass-overview__card-body">
                Package A: {equipA} &nbsp;|&nbsp; Package B: {equipB}
              </p>
            </article>
          </div>

          <article className="mh-subclass-overview__card mh-bg-overview__feature-card">
            <p className="mh-subclass-overview__card-head">BACKGROUND FEATURE</p>
            {draft.features.length === 0 ? (
              <p className="mh-subclass-overview__card-body">
                No custom background features attached yet.
              </p>
            ) : (
              <div className="mh-bg-overview__feature-list">
                {draft.features.map((feature) => (
                  <p key={feature.id} className="mh-subclass-overview__card-body">
                    <strong>{feature.name}</strong>
                    {feature.description ? ` — ${feature.description}` : ''}
                  </p>
                ))}
              </div>
            )}
          </article>
        </section>
      </main>
    </div>
  );
}
