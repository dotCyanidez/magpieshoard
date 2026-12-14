import type { RailTabIndex } from '../../viewmodels/characterSheetViewModel';

export interface OctagonalRailProps {
  activeTab: RailTabIndex;
  onSelectTab: (tab: RailTabIndex) => void;
}

interface RailTabItem {
  index: RailTabIndex;
  label: string;
}

const RAIL_TABS: readonly RailTabItem[] = [
  { index: 1, label: 'Abilities, Senses & Saves' },
  { index: 2, label: 'Inventory' },
  { index: 3, label: 'Spells' },
  { index: 4, label: 'Actions' },
  { index: 5, label: 'Feats, Traits & Proficiencies' },
  { index: 6, label: 'Background' },
  { index: 7, label: 'Extra' },
];

/**
 * Figma V8 Far-Right 7-Tab Octagonal Rail:
 * Full-label chamfered medallions linked by a vertical spine, with double gold border on active tab.
 */
export function OctagonalRail({ activeTab, onSelectTab }: OctagonalRailProps) {
  return (
    <nav
      className="mh-oct-rail"
      role="tablist"
      aria-label="Character Sheet Sections"
      aria-orientation="vertical"
      data-testid="octagonal-rail"
    >
      {RAIL_TABS.map((tab) => {
        const isActive = activeTab === tab.index;
        return (
          <button
            key={tab.index}
            type="button"
            role="tab"
            id={`rail-tab-${tab.index}`}
            data-testid={`rail-tab-${tab.index}`}
            aria-selected={isActive}
            aria-label={tab.label}
            title={tab.label}
            className={isActive ? 'mh-oct-rail__btn mh-oct-rail__btn--active' : 'mh-oct-rail__btn'}
            onClick={() => onSelectTab(tab.index)}
          >
            <svg
              className="mh-oct-rail__svg"
              viewBox="0 0 144 68"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <polygon
                className="mh-oct-rail__outer"
                points="14,1 130,1 143,14 143,54 130,67 14,67 1,54 1,14"
                strokeWidth="1.5"
              />
              {isActive && (
                <polygon
                  className="mh-oct-rail__inner"
                  points="17,5 127,5 139,17 139,51 127,63 17,63 5,51 5,17"
                  strokeWidth="1.1"
                  fill="none"
                />
              )}
            </svg>
            <span className="mh-oct-rail__text">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
