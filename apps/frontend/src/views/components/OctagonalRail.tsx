import type { RailTabIndex } from '../../viewmodels/characterSheetViewModel';

export interface OctagonalRailProps {
  activeTab: RailTabIndex;
  onSelectTab: (tab: RailTabIndex) => void;
}

interface RailTabItem {
  index: RailTabIndex;
  shortLabel: string;
  label: string;
  glyph: string;
}

const RAIL_TABS: readonly RailTabItem[] = [
  { index: 1, shortLabel: 'Stats', label: 'Abilities, Senses & Saves', glyph: 'I' },
  { index: 2, shortLabel: 'Gear', label: 'Inventory', glyph: 'II' },
  { index: 3, shortLabel: 'Spells', label: 'Spells', glyph: 'III' },
  { index: 4, shortLabel: 'Actions', label: 'Actions', glyph: 'IV' },
  { index: 5, shortLabel: 'Feats', label: 'Feats, Traits & Proficiencies', glyph: 'V' },
  { index: 6, shortLabel: 'Bio', label: 'Background', glyph: 'VI' },
  { index: 7, shortLabel: 'Extra', label: 'Extra Creatures', glyph: 'VII' },
];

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
            <span className="mh-oct-rail__glyph" aria-hidden="true">
              {tab.glyph}
            </span>
            <span className="mh-oct-rail__text">{tab.shortLabel}</span>
          </button>
        );
      })}
    </nav>
  );
}
