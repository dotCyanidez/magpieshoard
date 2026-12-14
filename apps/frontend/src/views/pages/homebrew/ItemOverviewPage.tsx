import type { HomebrewEntryDto } from '@magpies-hoard/domain';
import { Link, useNavigate } from 'react-router-dom';
import type { ItemCreatorDraft } from '../../../viewmodels/itemCreatorViewModel';
import { HomebrewStepBar } from '../../components/HomebrewStepBar';

export interface ItemOverviewPageProps {
  draft: ItemCreatorDraft;
  isSaving: boolean;
  error: string | null;
  onSaveItem: () => Promise<HomebrewEntryDto | null>;
  onResetDraft: () => void;
}

export function ItemOverviewPage({
  draft,
  isSaving,
  error,
  onSaveItem,
  onResetDraft,
}: ItemOverviewPageProps) {
  const navigate = useNavigate();

  const handleSave = async () => {
    const created = await onSaveItem();
    if (created) {
      onResetDraft();
      navigate('/homebrew');
    }
  };

  const metaParts = [
    `${draft.rarity || 'Common'} ${draft.itemCategory || 'Item'}${draft.baseItem ? ` (Base: ${draft.baseItem})` : ''}`,
    draft.requiresAttunement
      ? draft.attunementPrerequisite.trim() || 'Requires Attunement'
      : 'No Attunement',
    draft.weightLb ? `${draft.weightLb} lb` : null,
    draft.costGp ? `${Number(draft.costGp).toLocaleString('en-US')} GP` : null,
    draft.isCursed ? 'Cursed' : null,
  ].filter(Boolean);

  const chargeParts = [
    draft.maxCharges ? `Max Charges: ${draft.maxCharges}` : null,
    draft.resetType ? `Resets at ${draft.resetType}` : null,
    draft.recoveryFormula.trim()
      ? `Recovery Formula: ${draft.recoveryFormula.trim()} (physical dice)`
      : null,
  ].filter(Boolean);

  const modifiers = draft.attachments.modifiers;
  const spells = draft.attachments.spells;
  const actions = draft.attachments.actions;

  return (
    <div className="mh-hb-page">
      <HomebrewStepBar activeStep={2} stepOneLabel="I. Item Basics" />

      <main className="mh-hb-editor">
        <header className="mh-hb-editor__bar">
          <div className="mh-hb-editor__bar-left">
            <Link to="/homebrew/new/item" className="mh-hb-back-btn mh-hb-back-btn--wide">
              ← Edit Item
            </Link>
            <h1 className="mh-hb-editor__title">Item Overview</h1>
          </div>

          <button
            type="button"
            className="mh-hb-primary-btn mh-hb-primary-btn--wide"
            disabled={isSaving || !draft.name.trim()}
            onClick={() => void handleSave()}
          >
            {isSaving ? 'Saving…' : 'Save Item to Hoard →'}
          </button>
        </header>

        {error && (
          <p className="mh-modal__error mh-hb-overview__error" role="alert">
            {error}
          </p>
        )}

        <section className="mh-hb-overview" aria-label="Homebrew Item Overview">
          <p className="mh-hb-card__eyebrow">
            HOMEBREW MAGIC ITEM &nbsp;·&nbsp; READY TO SAVE
          </p>
          <h2 className="mh-hb-overview__name">{draft.name.trim() || 'Untitled Item'}</h2>
          <p className="mh-class-overview__summary">{metaParts.join('  ·  ')}</p>

          <article className="mh-subclass-overview__card mh-item-overview__charges">
            <p className="mh-subclass-overview__card-head">LIMITED USE / CHARGES</p>
            <p className="mh-subclass-overview__card-body">
              {chargeParts.length > 0
                ? chargeParts.join('  ·  ')
                : 'No charge limits configured (passive or unlimited tabletop use).'}
            </p>
          </article>

          <div className="mh-bg-overview__grid">
            <article className="mh-subclass-overview__card">
              <p className="mh-subclass-overview__card-head">MODIFIERS ({modifiers.length})</p>
              {modifiers.length === 0 ? (
                <p className="mh-subclass-overview__card-body">No modifiers attached.</p>
              ) : (
                <div className="mh-bg-overview__feature-list">
                  {modifiers.map((item) => (
                    <p key={item.id} className="mh-subclass-overview__card-body">
                      • {item.label}
                      {item.detail ? ` (${item.detail})` : ''}
                    </p>
                  ))}
                </div>
              )}
            </article>

            <article className="mh-subclass-overview__card">
              <p className="mh-subclass-overview__card-head">SPELLS ({spells.length})</p>
              {spells.length === 0 ? (
                <p className="mh-subclass-overview__card-body">No spells attached.</p>
              ) : (
                <div className="mh-bg-overview__feature-list">
                  {spells.map((item) => (
                    <p key={item.id} className="mh-subclass-overview__card-body">
                      • {item.label}
                      {item.detail ? ` (${item.detail})` : ''}
                    </p>
                  ))}
                </div>
              )}
            </article>
          </div>

          <article className="mh-subclass-overview__card mh-bg-overview__feature-card">
            <p className="mh-subclass-overview__card-head">ACTIONS ({actions.length})</p>
            {actions.length === 0 ? (
              <p className="mh-subclass-overview__card-body">No custom actions attached.</p>
            ) : (
              <div className="mh-bg-overview__feature-list">
                {actions.map((item) => (
                  <p key={item.id} className="mh-subclass-overview__card-body">
                    <strong>{item.label}</strong>
                    {item.detail ? `: ${item.detail}` : ''}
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
