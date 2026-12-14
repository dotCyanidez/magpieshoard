import { useState } from 'react';
import type { CharacterCreatureDto } from '@magpies-hoard/domain';

export interface ExtraCreaturesTabProps {
  creatures?: readonly CharacterCreatureDto[];
  creatureFavorites?: Record<string, boolean>;
  disabled?: boolean;
  onToggleFavorite: (monsterId: string) => void;
}

/**
 * Tab 7 (09g-v2 — Extra): Your Creatures with inline-collapsible stat blocks
 * and interactive Mark as fav / Unmark toggle.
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
    <div className="mh-tab-panel" role="tabpanel" aria-labelledby="rail-tab-7">
      <section className="mh-sheet-block" aria-label="Your Creatures">
        <div className="mh-sheet-block__header">
          <h2 className="mh-sheet-block__title">Your Creatures</h2>
          <span className="mh-sheet-block__hint">Companions, Familiars &amp; Mounts</span>
        </div>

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
                  className="mh-collapsible"
                  data-expanded={isExpanded ? 'true' : 'false'}
                >
                  <div className="mh-creature-row">
                    <button
                      type="button"
                      className="mh-collapsible__trigger mh-creature-row__trigger"
                      aria-expanded={isExpanded}
                      onClick={() => toggleExpanded(creature.monsterId)}
                    >
                      <span>
                        <strong>{creature.name}</strong>{' '}
                        <span className="mh-creature-row__meta">
                          · {creature.size} {creature.creatureType} · CR {creature.challengeRating}
                        </span>
                      </span>
                      <span aria-hidden="true">{isExpanded ? '▴' : '▾'}</span>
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
      </section>
    </div>
  );
}
