import type { BackgroundDto, ClassDto, InventoryEntry, ItemDto } from '@magpies-hoard/domain';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { EquipmentOption } from '../../../viewmodels/builderViewModel';
import { BuilderStepBar } from '../../components/BuilderStepBar';

const BG_OPTION_A_LABELS: Record<string, string> = {
  criminal: "Thieves' Tools, Crowbar, Traveler's Clothes + 14 GP",
  soldier: "Healer's Kit, Gaming Set, Traveler's Clothes + 14 GP",
  acolyte: "Holy Symbol, Calligrapher's Supplies, Parchment + 14 GP",
  sage: "Quarterstaff, Calligrapher's Supplies, Book + 14 GP",
};

type CatalogFilter = 'all' | 'weapon' | 'armor' | 'shield' | 'gear' | 'pack_tool';

const CATALOG_FILTERS: ReadonlyArray<{ id: CatalogFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'weapon', label: 'Weapons' },
  { id: 'armor', label: 'Armor' },
  { id: 'shield', label: 'Shields' },
  { id: 'gear', label: 'Gear' },
  { id: 'pack_tool', label: 'Packs & Tools' },
];

function formatCatalogStat(item: ItemDto): string {
  const ac = item.properties?.acBase ?? item.armorClassBase;
  if (item.category === 'shield') return `+${ac ?? 2} AC`;
  if (item.category === 'armor' && ac != null) return `AC ${ac}`;
  if (item.properties?.damage) return item.properties.damage;
  return `${item.weightLb} lb`;
}

export interface EquipmentViewProps {
  selectedClass: ClassDto | null;
  selectedBackground: BackgroundDto | null;
  characterName?: string;
  editingCharacterId?: string | null;
  onSetCharacterName?: (name: string) => void;
  itemList: ItemDto[];
  inventory: InventoryEntry[];
  classEquipmentOption: EquipmentOption;
  backgroundEquipmentOption: EquipmentOption;
  classOptionALabel?: string;
  customInventoryItemIds: string[];
  goldPieces: number;
  totalWeightLb: number;
  carryCapacityLb: number;
  isLoading: boolean;
  onLoadItems: () => void;
  onSelectClassOption: (option: EquipmentOption) => void;
  onSelectBackgroundOption: (option: EquipmentOption) => void;
  onAddCustomItem: (itemId: string) => void;
  onRemoveCustomItem: (itemId: string) => void;
}

export function EquipmentView({
  selectedClass,
  selectedBackground,
  characterName = '',
  editingCharacterId = null,
  onSetCharacterName,
  itemList,
  inventory,
  classEquipmentOption,
  backgroundEquipmentOption,
  classOptionALabel = "Quarterstaff, Dagger, Explorer's Pack + 9 GP",
  customInventoryItemIds,
  goldPieces,
  totalWeightLb,
  carryCapacityLb,
  isLoading,
  onLoadItems,
  onSelectClassOption,
  onSelectBackgroundOption,
  onAddCustomItem,
  onRemoveCustomItem,
}: EquipmentViewProps) {
  const navigate = useNavigate();
  const loadedRef = useRef(false);
  const [gearQuery, setGearQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CatalogFilter>('all');

  useEffect(() => {
    if (itemList.length === 0 && !loadedRef.current) {
      loadedRef.current = true;
      onLoadItems();
    }
  }, [itemList.length, onLoadItems]);

  const normalizedQuery = gearQuery.trim().toLowerCase();
  const filteredItems = itemList.filter((item) => {
    const matchesCategory =
      categoryFilter === 'all'
        ? true
        : categoryFilter === 'pack_tool'
          ? item.category === 'pack' || item.category === 'tool'
          : item.category === categoryFilter;
    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;
    const desc = (item.summary ?? item.properties?.tooltip ?? '').toLowerCase();
    return (
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.category.toLowerCase().includes(normalizedQuery) ||
      desc.includes(normalizedQuery)
    );
  });

  const classLabel = (selectedClass?.name ?? 'Paladin').toUpperCase();
  const bgLabel = (selectedBackground?.name ?? 'Soldier').toUpperCase();
  const customSet = new Set(customInventoryItemIds);

  return (
    <div className="mh-builder">
      <BuilderStepBar
        activeStep="equipment"
        characterName={characterName}
        onCharacterNameChange={onSetCharacterName}
        editingCharacterId={editingCharacterId}
      />

      <main className="mh-builder__container mh-equipment-page">
        <header className="mh-detail-header">
          <div>
            <p className="mh-chapter-eyebrow">CHAPTER V &nbsp;—&nbsp; PROVISIONS</p>
            <h1 className="mh-builder__title">Starting Equipment &amp; Inventory</h1>
          </div>
          <button
            type="button"
            className="mh-btn-primary"
            onClick={() => navigate('/builder/summary')}
          >
            Continue to Summary →
          </button>
        </header>

        {/* Class & Background Starting Equipment */}
        <div className="mh-equip-options-grid" data-tour="equipment-options">
          <section className="mh-equip-card" aria-label={`${classLabel} starting equipment`}>
            <h2 className="mh-equip-section__eyebrow">{classLabel} STARTING EQUIPMENT</h2>
            <div
              className="mh-equip-options"
              role="radiogroup"
              aria-label="Class starting equipment"
            >
              <label
                className={
                  classEquipmentOption === 'A'
                    ? 'mh-equip-radio mh-equip-radio--active'
                    : 'mh-equip-radio'
                }
              >
                <input
                  type="radio"
                  name="class-equipment"
                  checked={classEquipmentOption === 'A'}
                  onChange={() => onSelectClassOption('A')}
                />
                <span>Option A — {classOptionALabel}</span>
              </label>

              <label
                className={
                  classEquipmentOption === 'B'
                    ? 'mh-equip-radio mh-equip-radio--active'
                    : 'mh-equip-radio'
                }
              >
                <input
                  type="radio"
                  name="class-equipment"
                  checked={classEquipmentOption === 'B'}
                  onChange={() => onSelectClassOption('B')}
                />
                <span>Option B — 150 GP starting coin (custom outfitting)</span>
              </label>
            </div>
          </section>

          <section className="mh-equip-card" aria-label={`${bgLabel} background equipment`}>
            <h2 className="mh-equip-section__eyebrow">{bgLabel} BACKGROUND EQUIPMENT</h2>
            <div
              className="mh-equip-options"
              role="radiogroup"
              aria-label="Background starting equipment"
            >
              <label
                className={
                  backgroundEquipmentOption === 'A'
                    ? 'mh-equip-radio mh-equip-radio--active'
                    : 'mh-equip-radio'
                }
              >
                <input
                  type="radio"
                  name="background-equipment"
                  checked={backgroundEquipmentOption === 'A'}
                  onChange={() => onSelectBackgroundOption('A')}
                />
                <span>
                  Option A —{' '}
                  {BG_OPTION_A_LABELS[selectedBackground?.id ?? 'soldier'] ??
                    "Healer's Kit, Gaming Set, Traveler's Clothes + 14 GP"}
                </span>
              </label>

              <label
                className={
                  backgroundEquipmentOption === 'B'
                    ? 'mh-equip-radio mh-equip-radio--active'
                    : 'mh-equip-radio'
                }
              >
                <input
                  type="radio"
                  name="background-equipment"
                  checked={backgroundEquipmentOption === 'B'}
                  onChange={() => onSelectBackgroundOption('B')}
                />
                <span>Option B — 50 GP</span>
              </label>
            </div>
          </section>
        </div>

        {/* Side-by-Side Workspace: Current Inventory (Left) + Gear Catalog (Right) */}
        <div className="mh-equip-workspace" data-tour="equipment-inventory">
          <section className="mh-equip-card mh-equip-card--tall" aria-label="Current inventory">
            <div className="mh-equip-inv-head">
              <h2 className="mh-equip-section__eyebrow" style={{ margin: 0 }}>
                CURRENT INVENTORY ({inventory.length} ITEMS)
              </h2>
              <span className="mh-equip-weight">
                Weight: {totalWeightLb} / {carryCapacityLb} lb capacity
              </span>
            </div>

            {isLoading && inventory.length === 0 && (
              <p className="mh-builder__status">Loading SRD 5.2 equipment...</p>
            )}

            <div className="mh-equip-list mh-equip-list--boxed">
              {inventory.length === 0 && !isLoading ? (
                <p className="mh-panel__muted" style={{ padding: '16px 0' }}>
                  No starting items equipped — add custom gear on the right or choose Option A
                  above.
                </p>
              ) : (
                inventory.map((entry) => (
                  <div key={entry.item.id} className="mh-equip-row mh-equip-row--compact">
                    <div className="mh-gear-row__info">
                      <span className="mh-equip-row__name">
                        {entry.item.name}
                        {entry.quantity > 1 ? ` (×${entry.quantity})` : ''}
                      </span>
                      <span className="mh-equip-row__summary">{entry.item.summary}</span>
                    </div>
                    <span className="mh-equip-row__weight">
                      {Math.round(entry.item.weightLb * entry.quantity * 100) / 100} lb
                      {customSet.has(entry.item.id) && (
                        <button
                          type="button"
                          className="mh-equip-remove-btn"
                          aria-label={`Remove ${entry.item.name}`}
                          onClick={() => onRemoveCustomItem(entry.item.id)}
                        >
                          ×
                        </button>
                      )}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="mh-equip-card__footer">
              <span className="mh-equip-section__eyebrow" style={{ margin: 0 }}>
                STARTING COIN PURSE
              </span>
              <div className="mh-coin-purse" aria-label="Starting coin purse">
                <span>PP [ 0 ]</span>
                <span className="mh-coin-purse__gp">GP [ {goldPieces} ]</span>
                <span>EP [ 0 ]</span>
                <span>SP [ 0 ]</span>
                <span>CP [ 0 ]</span>
              </div>
            </div>
          </section>

          <section className="mh-equip-card mh-equip-card--tall" aria-label="Add adventuring gear">
            <div className="mh-equip-inv-head">
              <h2 className="mh-equip-section__eyebrow" style={{ margin: 0 }}>
                ADD ADVENTURING GEAR
              </h2>
              <span className="mh-equip-weight">SRD 5.2 Catalog</span>
            </div>

            {itemList.length > 0 && (
              <div className="mh-manage-drawer mh-manage-drawer--v8 mh-equip-catalog-drawer">
                <input
                  type="search"
                  className="mh-manage-search"
                  aria-label="Search adventuring gear"
                  placeholder="Search weapons, armor, shields, or adventuring gear..."
                  value={gearQuery}
                  onChange={(e) => setGearQuery(e.target.value)}
                />

                <div
                  className="mh-spell-filters"
                  role="group"
                  aria-label="Filter items by category"
                >
                  {CATALOG_FILTERS.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      className={
                        categoryFilter === cat.id
                          ? 'mh-filter-pill mh-filter-pill--active'
                          : 'mh-filter-pill'
                      }
                      onClick={() => setCategoryFilter(cat.id)}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="mh-manage-catalog-box">
                  <div className="mh-manage-catalog-head">
                    <span>
                      Showing {filteredItems.length} of {itemList.length} items
                    </span>
                    <span>Click + Add to put in Inventory</span>
                  </div>

                  {filteredItems.length === 0 ? (
                    <p className="mh-manage-catalog-empty">
                      {gearQuery.trim()
                        ? `No items match "${gearQuery.trim()}" in this category.`
                        : 'No items in this category.'}
                    </p>
                  ) : (
                    <ul className="mh-manage-catalog-list">
                      {filteredItems.map((catalogItem) => (
                        <li key={catalogItem.id} className="mh-manage-catalog-row">
                          <div className="mh-gear-row__info">
                            <span className="mh-gear-row__name">{catalogItem.name}</span>
                            <span className="mh-gear-row__sub">
                              {catalogItem.summary ??
                                catalogItem.properties?.tooltip ??
                                catalogItem.category}{' '}
                              · {catalogItem.weightLb} lb
                            </span>
                          </div>
                          <div className="mh-manage-catalog-actions">
                            <span className="mh-gear-row__stat mh-gear-row__stat--gold">
                              {formatCatalogStat(catalogItem)}
                            </span>
                            <button
                              type="button"
                              className="mh-btn mh-btn--ghost mh-btn--compact"
                              aria-label={`Add ${catalogItem.name}`}
                              onClick={() => onAddCustomItem(catalogItem.id)}
                            >
                              + Add
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
