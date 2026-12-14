import { useEffect, useRef, useState } from 'react';
import type { CurrencyDto, EquipmentEntry, ItemDto } from '@magpies-hoard/domain';

export interface InventoryTabProps {
  equipment: readonly EquipmentEntry[];
  itemsCatalog?: readonly ItemDto[];
  currency: CurrencyDto;
  totalWeightLb: number;
  disabled?: boolean;
  onToggleEquipped: (itemId: string) => void;
  onAdjustQuantity?: (itemId: string, delta: number) => void;
  onAddItem?: (item: ItemDto) => void;
  onUpdateCurrency: (currency: CurrencyDto) => void;
}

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
  const [gp, setGp] = useState(String(currency.gp));
  const [sp, setSp] = useState(String(currency.sp));
  const [cp, setCp] = useState(String(currency.cp));
  const [manageMode, setManageMode] = useState(false);
  const [gearMenuOpen, setGearMenuOpen] = useState(false);
  const [gearQuery, setGearQuery] = useState('');
  const pickerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setGp(String(currency.gp));
    setSp(String(currency.sp));
    setCp(String(currency.cp));
  }, [currency.gp, currency.sp, currency.cp]);

  useEffect(() => {
    if (!gearMenuOpen) return;
    searchInputRef.current?.focus();
    const handleClickOutside = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setGearMenuOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setGearMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [gearMenuOpen]);

  const normalizedQuery = gearQuery.trim().toLowerCase();
  const filteredCatalog = normalizedQuery
    ? itemsCatalog.filter(
        (item) =>
          item.name.toLowerCase().includes(normalizedQuery) ||
          item.category.toLowerCase().includes(normalizedQuery) ||
          (item.summary ?? item.properties?.tooltip ?? '').toLowerCase().includes(normalizedQuery),
      )
    : itemsCatalog;

  const equippedItems = equipment.filter((item) => item.equipped);
  const backpackItems = equipment.filter((item) => !item.equipped);

  const commitCurrency = () => {
    const parseCoin = (draft: string, fallback: number): number => {
      const trimmed = draft.trim();
      if (trimmed === '') return fallback;
      const parsed = Number(trimmed);
      if (!Number.isFinite(parsed)) return fallback;
      return Math.max(0, Math.floor(parsed));
    };

    const nextGp = parseCoin(gp, currency.gp);
    const nextSp = parseCoin(sp, currency.sp);
    const nextCp = parseCoin(cp, currency.cp);

    setGp(String(nextGp));
    setSp(String(nextSp));
    setCp(String(nextCp));

    if (nextGp !== currency.gp || nextSp !== currency.sp || nextCp !== currency.cp) {
      onUpdateCurrency({ gp: nextGp, sp: nextSp, cp: nextCp });
    }
  };

  const formatRowWeight = (weightLb: number, quantity: number): number =>
    Math.round(weightLb * quantity * 100) / 100;

  const formatItemStat = (item: EquipmentEntry): string => {
    if (item.category === 'shield') return `+${item.acBase ?? 2} AC`;
    if (item.category === 'armor' && item.acBase != null) return `AC ${item.acBase}`;
    if (item.damage) return item.damage;
    return `${formatRowWeight(item.weightLb, item.quantity)} lb`;
  };

  return (
    <div className="mh-tab-panel mh-tab-panel--v8" role="tabpanel" aria-labelledby="rail-tab-2">
      <div className="mh-v8-tab-header">
        <div>
          <p className="mh-v8-eyebrow">INVENTORY &amp; EQUIPMENT</p>
          <h2 className="mh-v8-page-title">Inventory</h2>
        </div>

        <div className="mh-coin-purse mh-coin-purse--v8" aria-label="Coin Purse">
          <label className="mh-coin-field">
            <input
              type="number"
              min={0}
              aria-label="Gold Pieces (GP)"
              value={gp}
              disabled={disabled}
              onChange={(e) => setGp(e.target.value)}
              onBlur={commitCurrency}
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
              aria-label="Silver Pieces (SP)"
              value={sp}
              disabled={disabled}
              onChange={(e) => setSp(e.target.value)}
              onBlur={commitCurrency}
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
              aria-label="Copper Pieces (CP)"
              value={cp}
              disabled={disabled}
              onChange={(e) => setCp(e.target.value)}
              onBlur={commitCurrency}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitCurrency();
              }}
            />
            <span>CP</span>
          </label>
        </div>
      </div>

      {itemsCatalog.length > 0 && onAddItem && (
        <div className="mh-gear-picker mh-gear-picker--down mh-sheet-gear-picker" ref={pickerRef}>
          <button
            type="button"
            className={
              gearMenuOpen
                ? 'mh-gear-picker__trigger mh-gear-picker__trigger--open'
                : 'mh-gear-picker__trigger'
            }
            aria-label="Search and add inventory item"
            aria-haspopup="listbox"
            aria-expanded={gearMenuOpen}
            disabled={disabled}
            onClick={() => setGearMenuOpen((prev) => !prev)}
          >
            <span>+ Search &amp; Add Gear, Weapons, or Armor...</span>
            <span aria-hidden="true">{gearMenuOpen ? '▴' : '▾'}</span>
          </button>

          {gearMenuOpen && (
            <div className="mh-gear-picker__menu">
              <input
                ref={searchInputRef}
                type="search"
                className="mh-gear-picker__search"
                aria-label="Search inventory items"
                placeholder="Search gear, weapons, armor..."
                value={gearQuery}
                onChange={(e) => setGearQuery(e.target.value)}
              />
              <div className="mh-gear-picker__list" role="listbox" aria-label="Available SRD items">
                {filteredCatalog.length === 0 ? (
                  <div className="mh-gear-picker__empty">
                    No items match &ldquo;{gearQuery}&rdquo;
                  </div>
                ) : (
                  filteredCatalog.map((catalogItem) => (
                    <button
                      key={catalogItem.id}
                      type="button"
                      role="option"
                      aria-selected={false}
                      className="mh-gear-picker__opt"
                      disabled={disabled}
                      onClick={() => {
                        onAddItem(catalogItem);
                        setGearQuery('');
                        setGearMenuOpen(false);
                      }}
                    >
                      <span className="mh-gear-picker__opt-name">{catalogItem.name}</span>
                      <span className="mh-gear-picker__opt-meta">
                        {catalogItem.summary ??
                          catalogItem.properties?.tooltip ??
                          catalogItem.category}{' '}
                        · {catalogItem.weightLb} lb
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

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

        {manageMode && (
          <div className="mh-manage-drawer">
            <p className="mh-sheet-block__hint">
              Check any backpack item to equip it immediately, adjust quantities, or add SRD 5.2
              gear below.
            </p>
            {itemsCatalog.length > 0 && onAddItem && (
              <ul className="mh-gear-list mh-manage-catalog">
                {itemsCatalog.map((catalogItem) => (
                  <li key={catalogItem.id} className="mh-gear-row mh-gear-row--v8">
                    <div>
                      <span className="mh-gear-row__name">{catalogItem.name}</span>
                      <span className="mh-gear-row__meta">
                        {' '}
                        · {catalogItem.category} · {catalogItem.weightLb} lb
                      </span>
                    </div>
                    <button
                      type="button"
                      className="mh-btn mh-btn--ghost mh-btn--compact"
                      disabled={disabled}
                      onClick={() => onAddItem(catalogItem)}
                    >
                      + Add
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
