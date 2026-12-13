import { useEffect, useState } from 'react';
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

  useEffect(() => {
    setGp(String(currency.gp));
    setSp(String(currency.sp));
    setCp(String(currency.cp));
  }, [currency.gp, currency.sp, currency.cp]);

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

  return (
    <div className="mh-tab-panel" role="tabpanel" aria-labelledby="rail-tab-2">
      <div className="mh-inventory-header">
        <h2 className="mh-sheet-block__title">Inventory &amp; Gear</h2>
        <span className="mh-inventory-weight">Total Weight: {totalWeightLb} lb</span>
      </div>

      <section className="mh-sheet-block" aria-label="Equipped Items">
        <div className="mh-sheet-block__header">
          <h3 className="mh-sheet-subhead">Equipped:</h3>
          <div className="mh-coin-purse" aria-label="Coin Purse">
            <label className="mh-coin-field">
              <span>GP</span>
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
            </label>
            <label className="mh-coin-field">
              <span>SP</span>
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
            </label>
            <label className="mh-coin-field">
              <span>CP</span>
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
            </label>
          </div>
        </div>

        {equippedItems.length === 0 ? (
          <p className="mh-empty-note">No items currently equipped.</p>
        ) : (
          <ul className="mh-gear-list">
            {equippedItems.map((item) => (
              <li key={item.itemId} className="mh-gear-row">
                <label className="mh-gear-row__check">
                  <input
                    type="checkbox"
                    checked={item.equipped}
                    disabled={disabled}
                    onChange={() => onToggleEquipped(item.itemId)}
                  />
                  <span className="mh-gear-row__name">{item.name}</span>
                </label>
                <span className="mh-gear-row__meta">
                  {item.category} · Qty {item.quantity} ·{' '}
                  {formatRowWeight(item.weightLb, item.quantity)} lb
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mh-sheet-block" aria-label="Backpack Items">
        <div className="mh-sheet-block__header">
          <h3 className="mh-sheet-subhead">Backpack:</h3>
          <button
            type="button"
            className="mh-btn mh-btn--ghost"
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
              <li key={item.itemId} className="mh-gear-row">
                <label className="mh-gear-row__check">
                  <input
                    type="checkbox"
                    checked={item.equipped}
                    disabled={disabled}
                    onChange={() => onToggleEquipped(item.itemId)}
                  />
                  <span className="mh-gear-row__name">{item.name}</span>
                </label>
                <div className="mh-gear-row__right">
                  <span className="mh-gear-row__meta">
                    {item.category} · Qty {item.quantity} ·{' '}
                    {formatRowWeight(item.weightLb, item.quantity)} lb
                  </span>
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
                  <li key={catalogItem.id} className="mh-gear-row">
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
