import { useEffect, useRef, useState } from 'react';
import {
  MAX_CURRENCY_AMOUNT,
  type CurrencyDto,
  type EquipmentEntry,
  type ItemDto,
} from '@magpies-hoard/domain';

export interface InventoryTabProps {
  equipment: readonly EquipmentEntry[];
  itemsCatalog?: readonly ItemDto[];
  currency: CurrencyDto;
  totalWeightLb: number;
  disabled?: boolean;
  onToggleEquipped: (itemId: string) => void;
  onAdjustQuantity?: (itemId: string, delta: number) => void;
  onAddItem?: (item: ItemDto) => void;
  onUpdateCurrency: (currency: CurrencyDto) => Promise<boolean> | void;
}

type CatalogFilter = 'all' | 'weapon' | 'armor' | 'shield' | 'gear' | 'pack_tool';

const CATALOG_FILTERS: ReadonlyArray<{ id: CatalogFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'weapon', label: 'Weapons' },
  { id: 'armor', label: 'Armor' },
  { id: 'shield', label: 'Shields' },
  { id: 'gear', label: 'Gear' },
  { id: 'pack_tool', label: 'Packs & Tools' },
];

export function InventoryTab({
  equipment,
  itemsCatalog = [],
  currency,
  totalWeightLb,
  disabled = false,
  onToggleEquipped,
  onAdjustQuantity,
  onAddItem,
  onUpdateCurrency,
}: InventoryTabProps) {
  const safePp = currency.pp ?? 0;
  const safeGp = currency.gp ?? 0;
  const safeSp = currency.sp ?? 0;
  const safeCp = currency.cp ?? 0;

  const [pp, setPp] = useState(String(safePp));
  const [gp, setGp] = useState(String(safeGp));
  const [sp, setSp] = useState(String(safeSp));
  const [cp, setCp] = useState(String(safeCp));
  const latestCurrencyRef = useRef<CurrencyDto>({
    pp: safePp,
    gp: safeGp,
    sp: safeSp,
    cp: safeCp,
  });
  latestCurrencyRef.current = { pp: safePp, gp: safeGp, sp: safeSp, cp: safeCp };
  const [manageMode, setManageMode] = useState(false);
  const [gearQuery, setGearQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CatalogFilter>('all');

  useEffect(() => {
    setPp(String(safePp));
  }, [safePp]);

  useEffect(() => {
    setGp(String(safeGp));
  }, [safeGp]);

  useEffect(() => {
    setSp(String(safeSp));
  }, [safeSp]);

  useEffect(() => {
    setCp(String(safeCp));
  }, [safeCp]);

  const normalizedQuery = gearQuery.trim().toLowerCase();
  const filteredCatalog = itemsCatalog.filter((item) => {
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

  const equippedItems = equipment.filter((item) => item.equipped);
  const backpackItems = equipment.filter((item) => !item.equipped);

  const commitCurrency = () => {
    if (disabled) return;
    const parseCoin = (draft: string, fallback: number): number => {
      const trimmed = draft.trim();
      if (trimmed === '') return fallback;
      const parsed = Number(trimmed);
      if (!Number.isFinite(parsed)) return fallback;
      return Math.min(MAX_CURRENCY_AMOUNT, Math.max(0, Math.floor(parsed)));
    };

    const nextPp = parseCoin(pp, safePp);
    const nextGp = parseCoin(gp, safeGp);
    const nextSp = parseCoin(sp, safeSp);
    const nextCp = parseCoin(cp, safeCp);

    setPp(String(nextPp));
    setGp(String(nextGp));
    setSp(String(nextSp));
    setCp(String(nextCp));

    if (nextPp !== safePp || nextGp !== safeGp || nextSp !== safeSp || nextCp !== safeCp) {
      const result = onUpdateCurrency({ pp: nextPp, gp: nextGp, sp: nextSp, cp: nextCp });
      if (result && typeof result.then === 'function') {
        void result.then((ok) => {
          if (ok === false) {
            const latest = latestCurrencyRef.current;
            setPp(String(latest.pp));
            setGp(String(latest.gp));
            setSp(String(latest.sp));
            setCp(String(latest.cp));
          }
        });
      }
    }
  };

  const coinInputWidth = (value: string): string => `${Math.max(2, value.length) + 1}ch`;

  const formatRowWeight = (weightLb: number, quantity: number): number =>
    Math.round(weightLb * quantity * 100) / 100;

  const formatItemStat = (item: EquipmentEntry): string => {
    if (item.category === 'shield') return `+${item.acBase ?? 2} AC`;
    if (item.category === 'armor' && item.acBase != null) return `AC ${item.acBase}`;
    if (item.damage) return item.damage;
    return `${formatRowWeight(item.weightLb, item.quantity)} lb`;
  };

  const formatCatalogStat = (item: ItemDto): string => {
    const ac = item.properties?.acBase ?? item.armorClassBase;
    if (item.category === 'shield') return `+${ac ?? 2} AC`;
    if (item.category === 'armor' && ac != null) return `AC ${ac}`;
    if (item.properties?.damage) return item.properties.damage;
    return `${item.weightLb} lb`;
  };

  return (
    <div className="mh-tab-panel mh-tab-panel--v8" role="tabpanel" aria-labelledby="rail-tab-2">
      <div className="mh-v8-tab-header">
        <div>
          <p className="mh-v8-eyebrow">INVENTORY &amp; EQUIPMENT</p>
          <h2 className="mh-v8-page-title">Inventory</h2>
        </div>

        <div
          className="mh-coin-purse mh-coin-purse--v8"
          aria-label="Coin Purse"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              commitCurrency();
            }
          }}
        >
          <label className="mh-coin-field">
            <input
              type="number"
              min={0}
              max={MAX_CURRENCY_AMOUNT}
              aria-label="Platinum Pieces (PP)"
              style={{ width: coinInputWidth(pp) }}
              value={pp}
              disabled={disabled}
              onChange={(e) => setPp(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitCurrency();
              }}
            />
            <span>PP</span>
          </label>
          <span className="mh-coin-sep" aria-hidden="true">
            ·
          </span>
          <label className="mh-coin-field">
            <input
              type="number"
              min={0}
              max={MAX_CURRENCY_AMOUNT}
              aria-label="Gold Pieces (GP)"
              style={{ width: coinInputWidth(gp) }}
              value={gp}
              disabled={disabled}
              onChange={(e) => setGp(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitCurrency();
              }}
            />
            <span>GP</span>
          </label>
          <span className="mh-coin-sep" aria-hidden="true">
            ·
          </span>
          <label className="mh-coin-field">
            <input
              type="number"
              min={0}
              max={MAX_CURRENCY_AMOUNT}
              aria-label="Silver Pieces (SP)"
              style={{ width: coinInputWidth(sp) }}
              value={sp}
              disabled={disabled}
              onChange={(e) => setSp(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitCurrency();
              }}
            />
            <span>SP</span>
          </label>
          <span className="mh-coin-sep" aria-hidden="true">
            ·
          </span>
          <label className="mh-coin-field">
            <input
              type="number"
              min={0}
              max={MAX_CURRENCY_AMOUNT}
              aria-label="Copper Pieces (CP)"
              style={{ width: coinInputWidth(cp) }}
              value={cp}
              disabled={disabled}
              onChange={(e) => setCp(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitCurrency();
              }}
            />
            <span>CP</span>
          </label>
        </div>
      </div>

      <section className="mh-v8-section" aria-label="Equipped Items">
        <div className="mh-v8-subrow">
          <h3 className="mh-v8-subhead mh-v8-subhead--gold">Equipped:</h3>
          <span className="mh-inventory-weight">Total Weight: {totalWeightLb} lb</span>
        </div>

        {equippedItems.length === 0 ? (
          <p className="mh-empty-note">No items currently equipped.</p>
        ) : (
          <ul className="mh-gear-list">
            {equippedItems.map((item) => (
              <li key={item.itemId} className="mh-gear-row mh-gear-row--v8">
                <label className="mh-gear-row__check">
                  <input
                    type="checkbox"
                    className="mh-v8-checkbox"
                    checked={item.equipped}
                    disabled={disabled}
                    onChange={() => onToggleEquipped(item.itemId)}
                  />
                  <span className="mh-gear-row__info">
                    <span className="mh-gear-row__name">
                      {item.name}
                      {item.quantity > 1 ? ` (×${item.quantity})` : ''}
                    </span>
                    <span className="mh-gear-row__sub">
                      {item.tooltip ??
                        `${item.category} · ${formatRowWeight(item.weightLb, item.quantity)} lb`}
                    </span>
                  </span>
                </label>
                <span className="mh-gear-row__stat mh-gear-row__stat--gold">
                  {formatItemStat(item)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mh-v8-divider" />

      <section className="mh-v8-section" aria-label="Backpack Items">
        <div className="mh-v8-subrow">
          <h3 className="mh-v8-subhead">Backpack:</h3>
          <button
            type="button"
            className="mh-sheet-topbtn"
            onClick={() => setManageMode((prev) => !prev)}
          >
            {manageMode ? 'Done managing' : 'Manage backpack'}
          </button>
        </div>

        {backpackItems.length === 0 ? (
          <p className="mh-empty-note">Your backpack is empty.</p>
        ) : (
          <ul className="mh-gear-list">
            {backpackItems.map((item) => (
              <li key={item.itemId} className="mh-gear-row mh-gear-row--v8">
                <label className="mh-gear-row__check">
                  <input
                    type="checkbox"
                    className="mh-v8-checkbox"
                    checked={item.equipped}
                    disabled={disabled}
                    onChange={() => onToggleEquipped(item.itemId)}
                  />
                  <span className="mh-gear-row__info">
                    <span className="mh-gear-row__name">
                      {item.name}
                      {item.quantity > 1 ? ` (×${item.quantity})` : ''}
                    </span>
                    <span className="mh-gear-row__sub">
                      {item.tooltip ??
                        `${item.category} · ${formatRowWeight(item.weightLb, item.quantity)} lb`}
                    </span>
                  </span>
                </label>
                <div className="mh-gear-row__right">
                  <span className="mh-gear-row__stat">{formatItemStat(item)}</span>
                  {manageMode && onAdjustQuantity && (
                    <div className="mh-qty-controls">
                      <button
                        type="button"
                        className="mh-btn mh-btn--ghost mh-btn--compact"
                        aria-label={`Remove one ${item.name}`}
                        disabled={disabled}
                        onClick={() => onAdjustQuantity(item.itemId, -1)}
                      >
                        −
                      </button>
                      <button
                        type="button"
                        className="mh-btn mh-btn--ghost mh-btn--compact"
                        aria-label={`Add one ${item.name}`}
                        disabled={disabled}
                        onClick={() => onAdjustQuantity(item.itemId, 1)}
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {manageMode && itemsCatalog.length === 0 && (
          <p className="mh-sheet-empty">Item catalog is currently unavailable.</p>
        )}

        {manageMode && itemsCatalog.length > 0 && onAddItem && (
          <div className="mh-manage-drawer mh-manage-drawer--v8">
            <input
              type="search"
              className="mh-manage-search"
              aria-label="Search inventory items"
              placeholder="Search weapons, armor, shields, or adventuring gear..."
              value={gearQuery}
              onChange={(e) => setGearQuery(e.target.value)}
            />

            <div className="mh-spell-filters" role="group" aria-label="Filter items by category">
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
                  Showing {filteredCatalog.length} of {itemsCatalog.length} items
                </span>
                <span>Click + Add to put in Backpack</span>
              </div>

              {filteredCatalog.length === 0 ? (
                <p className="mh-manage-catalog-empty">
                  {gearQuery.trim()
                    ? `No items match "${gearQuery.trim()}" in this category.`
                    : 'No items in this category.'}
                </p>
              ) : (
                <ul className="mh-manage-catalog-list">
                  {filteredCatalog.map((catalogItem) => (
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
                          disabled={disabled}
                          onClick={() => onAddItem(catalogItem)}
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
  );
}
