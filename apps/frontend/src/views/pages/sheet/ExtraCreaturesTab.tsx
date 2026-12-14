import { useState } from 'react';
import type { CharacterCreatureDto } from '@magpies-hoard/domain';

export interface ExtraCreaturesTabProps {
  creatures?: readonly CharacterCreatureDto[];
  creatureFavorites?: Record<string, boolean>;
  disabled?: boolean;
  onToggleFavorite: (monsterId: string) => void;
}

/**
 * Tab 7 (09g — Extra): Your Creatures with inline-collapsible stat blocks
 * and Figma V8 gold-bordered favorite state.
 */
export function ExtraCreaturesTab({
  creatures = [],
  creatureFavorites = {},
  disabled = false,
  onToggleFavorite,
}: ExtraCreaturesTabProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpanded = (monsterId: string) => {
    setExpandedIds((prev) => ({ ...prev, [monsterId]: !prev[monsterId] }));
  };

  return (
    <div className="mh-tab-panel mh-tab-panel--v8" role="tabpanel" aria-labelledby="rail-tab-7">
      <div className="mh-v8-tab-header">
        <div>
          <p className="mh-v8-eyebrow">COMPANIONS &amp; FORMS</p>
          <h2 className="mh-v8-page-title">Your Creatures</h2>
        </div>
      </div>

      <section className="mh-v8-section" aria-label="Your Creatures">
        {creatures.length === 0 ? (
          <p className="mh-empty-note">
            No companions, familiars, or mounts are attached to this character yet.
          </p>
        ) : (
          <div className="mh-creatures-list">
            {creatures.map((creature) => {
              const isExpanded = Boolean(expandedIds[creature.monsterId]);
              const isFav = creatureFavorites[creature.monsterId] ?? creature.isFavorite;

              return (
                <div
                  key={creature.monsterId}
                  className={isFav ? 'mh-creature-card mh-creature-card--fav' : 'mh-creature-card'}
                  data-expanded={isExpanded ? 'true' : 'false'}
                >
                  <div className="mh-creature-row">
                    <button
                      type="button"
                      className="mh-collapsible__trigger mh-creature-row__trigger"
                      aria-expanded={isExpanded}
                      onClick={() => toggleExpanded(creature.monsterId)}
                    >
                      <span className="mh-creature-row__info">
                        <strong className="mh-creature-row__title">
                          {creature.name} ({creature.role})
                        </strong>
                        <span className="mh-creature-row__meta">
                          CR {creature.challengeRating} · {creature.size} {creature.creatureType} ·
                          AC {creature.armorClass} · HP {creature.hitPoints} · {creature.speed}
                        </span>
                      </span>
                      <span className="mh-creature-row__chev" aria-hidden="true">
                        {isExpanded ? '▴' : '▾'}
                      </span>
                    </button>

                    <button
                      type="button"
                      className={isFav ? 'mh-fav-btn mh-fav-btn--active' : 'mh-fav-btn'}
                      disabled={disabled}
                      onClick={() => onToggleFavorite(creature.monsterId)}
                    >
                      {isFav ? '★ Unmark' : '☆ Mark as fav'}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="mh-collapsible__body mh-creature-details">
                      <div className="mh-creature-stats">
                        <span>
                          <strong>AC</strong> {creature.armorClass}
                        </span>
                        <span>
                          <strong>HP</strong> {creature.hitPoints}
                        </span>
                        <span>
                          <strong>Speed</strong> {creature.speed}
                        </span>
                        <span>
                          <strong>Role</strong> {creature.role}
                        </span>
                      </div>
                      {creature.summary && <p>{creature.summary}</p>}
                      {creature.actions && creature.actions.length > 0 && (
                        <ul className="mh-creature-actions">
                          {creature.actions.map((action) => (
                            <li key={action.name}>
                              <strong>{action.name}:</strong> {action.description}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="mh-creature-tip">
          <p className="mh-v8-eyebrow">TIP: FAVORITE CREATURES</p>
          <p className="mh-creature-tip__body">
            Click &ldquo;Mark as fav&rdquo; to toggle between &ldquo;Mark as fav&rdquo; and
            &ldquo;Unmark&rdquo; and highlight your most-used forms, or click any creature row to
            expand its full stat block.
          </p>
        </div>
      </section>
    </div>
  );
}
