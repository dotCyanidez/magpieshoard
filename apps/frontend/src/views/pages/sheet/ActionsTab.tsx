import type { BackgroundDto, DerivedWeaponActionDto, RulesFeatureDto } from '@magpies-hoard/domain';

export interface ActionsTabProps {
  level: number;
  weaponActions: readonly DerivedWeaponActionDto[];
  actionFeatures: readonly RulesFeatureDto[];
  bonusActionFeatures: readonly RulesFeatureDto[];
  background: BackgroundDto | null;
  expendedFeatures?: Record<string, number>;
  disabled?: boolean;
  onToggleFeatureUse?: (featureId: string, useIndex: number) => void;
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
  expendedFeatures = {},
  disabled = false,
  onToggleFeatureUse,
}: ActionsTabProps) {
  const renderFeatureResource = (feat: RulesFeatureDto) => {
    const maxUses = feat.maxUses ?? 0;
    const used = expendedFeatures[feat.id] ?? 0;
    return (
      <div className="mh-feature-resource">
        {maxUses > 0 && onToggleFeatureUse && (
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
                  data-testid={`feature-use-${feat.id}-${useIndex}`}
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
        )}
        {feat.recharge && (
          <span className="mh-action-pill mh-action-pill--muted">
            {feat.recharge === 'short_rest' ? 'Short Rest' : 'Long Rest'}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="mh-tab-panel mh-tab-panel--v8" role="tabpanel" aria-labelledby="rail-tab-4">
      <div>
        <p className="mh-v8-eyebrow">COMBAT ACTIONS (ROLL PHYSICAL DICE)</p>
        <h2 className="mh-v8-page-title">Attacks &amp; Actions</h2>
      </div>

      <section className="mh-v8-section" aria-label="Actions">
        <h3 className="mh-v8-subhead">Actions:</h3>
        <p className="mh-v8-subnote">1 Action per round</p>

        {weaponActions.length > 0 && (
          <ul className="mh-action-list">
            {weaponActions.map((weapon) => (
              <li key={weapon.itemId} className="mh-action-row mh-action-row--v8">
                <div>
                  <strong className="mh-action-row__name">{weapon.name}</strong>
                  <p className="mh-action-row__desc">{weapon.tooltip}</p>
                </div>
                <div className="mh-action-row__numbers">
                  <span className="mh-action-hit">{formatSigned(weapon.attackBonus)} to hit</span>
                  <span className="mh-action-dmg">{weapon.damageDisplay}</span>
                </div>
              </li>
            ))}
          </ul>
        )}

        {actionFeatures.length > 0 && (
          <ul className="mh-action-list">
            {actionFeatures.map((feat) => (
              <li key={feat.id} className="mh-action-row mh-action-row--v8">
                <div>
                  <strong className="mh-action-row__name">{feat.name}</strong>
                  <p className="mh-action-row__desc">{feat.summary}</p>
                </div>
                {renderFeatureResource(feat)}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mh-v8-section" aria-label="Bonus Actions">
        <h3 className="mh-v8-subhead">Bonus Actions:</h3>
        <p className="mh-v8-subnote">1 Bonus Action per round</p>

        {bonusActionFeatures.length === 0 ? (
          <p className="mh-empty-note">
            No dedicated class Bonus Actions unlocked at Level {level}.
          </p>
        ) : (
          <ul className="mh-action-list">
            {bonusActionFeatures.map((feat) => (
              <li key={feat.id} className="mh-action-row mh-action-row--v8">
                <div>
                  <strong className="mh-action-row__name">{feat.name}</strong>
                  <p className="mh-action-row__desc">{feat.description}</p>
                </div>
                {renderFeatureResource(feat)}
              </li>
            ))}
          </ul>
        )}
      </section>

      {background && (
        <>
          <div className="mh-v8-divider" />
          <section className="mh-v8-section" aria-label="Origin Feat">
            <p className="mh-v8-muted-heading">Once per Turn (Origin Feat):</p>
            <div className="mh-action-row mh-action-row--v8">
              <div>
                <strong className="mh-action-row__name">{background.originFeatName}</strong>
                <p className="mh-action-row__desc">
                  {background.features[0]?.description ?? background.originLore}
                </p>
              </div>
              <span className="mh-action-hit">1 / Turn</span>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
