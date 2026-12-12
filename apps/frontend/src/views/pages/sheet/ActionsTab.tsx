import type { BackgroundDto, DerivedWeaponActionDto, RulesFeatureDto } from '@magpies-hoard/domain';

export interface ActionsTabProps {
  level: number;
  weaponActions: readonly DerivedWeaponActionDto[];
  actionFeatures: readonly RulesFeatureDto[];
  bonusActionFeatures: readonly RulesFeatureDto[];
  background: BackgroundDto | null;
}

function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

/**
 * Tab 4 (09d — Actions): Pure thin View rendering derived weapon & feature actions.
 * Strictly physical-tabletop reference numbers — ZERO rules math and ZERO dice roller buttons.
 */
export function ActionsTab({
  level,
  weaponActions,
  actionFeatures,
  bonusActionFeatures,
  background,
}: ActionsTabProps) {
  return (
    <div className="mh-tab-panel" role="tabpanel" aria-labelledby="rail-tab-4">
      <section className="mh-sheet-block" aria-label="Actions">
        <div className="mh-sheet-block__header">
          <h2 className="mh-sheet-block__title">Actions:</h2>
          <span className="mh-sheet-block__hint">1 Action per round · Physical dice reference</span>
        </div>

        {weaponActions.length > 0 && (
          <ul className="mh-action-list">
            {weaponActions.map((weapon) => (
              <li key={weapon.itemId} className="mh-action-row">
                <div>
                  <strong className="mh-action-row__name">{weapon.name}</strong>
                  <p className="mh-action-row__desc">{weapon.tooltip}</p>
                </div>
                <div className="mh-action-row__numbers">
                  <span className="mh-action-pill">Hit {formatSigned(weapon.attackBonus)}</span>
                  <span className="mh-action-pill mh-action-pill--muted">
                    {weapon.damageDisplay}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}

        {actionFeatures.length > 0 && (
          <ul className="mh-action-list">
            {actionFeatures.map((feat) => (
              <li key={feat.id} className="mh-action-row">
                <div>
                  <strong className="mh-action-row__name">{feat.name}</strong>
                  <p className="mh-action-row__desc">{feat.summary}</p>
                </div>
                {feat.recharge && (
                  <span className="mh-action-pill mh-action-pill--muted">
                    {feat.recharge === 'short_rest' ? 'Short Rest' : 'Long Rest'}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}

        <p className="mh-sheet-block__hint" style={{ marginTop: '10px' }}>
          Standard Combat Actions: Attack, Dash, Disengage, Dodge, Help, Hide, Influence, Magic,
          Ready, Search, Study, Utilize.
        </p>
      </section>

      <section className="mh-sheet-block" aria-label="Bonus Actions">
        <div className="mh-sheet-block__header">
          <h2 className="mh-sheet-block__title">Bonus Actions:</h2>
          <span className="mh-sheet-block__hint">1 Bonus Action per round</span>
        </div>

        {bonusActionFeatures.length === 0 ? (
          <p className="mh-empty-note">
            No dedicated class Bonus Actions unlocked at Level {level}.
          </p>
        ) : (
          <ul className="mh-action-list">
            {bonusActionFeatures.map((feat) => (
              <li key={feat.id} className="mh-action-row">
                <div>
                  <strong className="mh-action-row__name">{feat.name}</strong>
                  <p className="mh-action-row__desc">{feat.description}</p>
                </div>
                {feat.recharge && (
                  <span className="mh-action-pill mh-action-pill--muted">
                    {feat.recharge === 'short_rest' ? 'Short Rest' : 'Long Rest'}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {background && (
        <section className="mh-sheet-block" aria-label="Origin Feat">
          <h3 className="mh-sheet-subhead">Origin Feat — {background.originFeatName}</h3>
          <p className="mh-action-row__desc">
            {background.features[0]?.description ?? background.originLore}
          </p>
        </section>
      )}
    </div>
  );
}
