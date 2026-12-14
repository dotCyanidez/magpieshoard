import type { BackgroundDto, ClassDto, InventoryEntry, ItemDto } from '@magpies-hoard/domain';
import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import type { EquipmentOption } from '../../../viewmodels/builderViewModel';
import { BuilderStepBar } from '../../components/BuilderStepBar';

export interface EquipmentViewProps {
  selectedClass: ClassDto | null;
  selectedBackground: BackgroundDto | null;
  itemList: ItemDto[];
  inventory: InventoryEntry[];
  classEquipmentOption: EquipmentOption;
  backgroundEquipmentOption: EquipmentOption;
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
  itemList,
  inventory,
  classEquipmentOption,
  backgroundEquipmentOption,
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

  useEffect(() => {
    if (itemList.length === 0 && !loadedRef.current) {
      loadedRef.current = true;
      onLoadItems();
    }
  }, [itemList.length, onLoadItems]);

  const classLabel = (selectedClass?.name ?? 'Paladin').toUpperCase();
  const bgLabel = (selectedBackground?.name ?? 'Soldier').toUpperCase();
  const customSet = new Set(customInventoryItemIds);

  return (
    <div className="mh-builder">
      <BuilderStepBar activeStep="equipment" />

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

        {/* Class Starting Equipment */}
        <section className="mh-equip-section" aria-label={`${classLabel} starting equipment`}>
          <h2 className="mh-equip-section__eyebrow">{classLabel} STARTING EQUIPMENT</h2>
          <div className="mh-equip-options" role="radiogroup" aria-label="Class starting equipment">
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
              <span>
                Option A — Chain Mail, Shield, Longsword, Javelins (5), Holy Symbol, Priest&apos;s
                Pack + 9 GP
              </span>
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

        {/* Background Equipment */}
        <section className="mh-equip-section" aria-label={`${bgLabel} background equipment`}>
          <h2 className="mh-equip-section__eyebrow">{bgLabel} BACKGROUND EQUIPMENT</h2>
          <div
            className="mh-equip-options mh-equip-options--inline"
            role="radiogroup"
            aria-label="Background starting equipment"
          >
            <label
              className={
                backgroundEquipmentOption === 'A'
                  ? 'mh-equip-radio mh-equip-radio--inline mh-equip-radio--active'
                  : 'mh-equip-radio mh-equip-radio--inline'
              }
            >
              <input
                type="radio"
                name="background-equipment"
                checked={backgroundEquipmentOption === 'A'}
                onChange={() => onSelectBackgroundOption('A')}
              />
              <span>Option A — Healer&apos;s Kit, Gaming Set, Traveler&apos;s Clothes + 14 GP</span>
            </label>

            <label
              className={
                backgroundEquipmentOption === 'B'
                  ? 'mh-equip-radio mh-equip-radio--inline mh-equip-radio--active'
                  : 'mh-equip-radio mh-equip-radio--inline'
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

        {/* Current Inventory */}
        <section className="mh-equip-section" aria-label="Current inventory">
          <div className="mh-equip-inv-head">
            <h2 className="mh-equip-section__eyebrow">
              CURRENT INVENTORY ({inventory.length} ITEMS)
            </h2>
            <span className="mh-equip-weight">
              Weight: {totalWeightLb} / {carryCapacityLb} lb capacity
            </span>
          </div>

          {isLoading && inventory.length === 0 && (
            <p className="mh-builder__status">Loading SRD 5.2 equipment...</p>
          )}

          <div className="mh-equip-list">
            {inventory.length === 0 && !isLoading ? (
              <p className="mh-panel__muted" style={{ padding: '16px 0' }}>
                No starting items equipped — add custom gear below or choose Option A above.
              </p>
            ) : (
              inventory.map((entry) => (
                <div key={entry.item.id} className="mh-equip-row">
                  <span className="mh-equip-row__name">
                    {entry.item.name}
                    {entry.quantity > 1 ? ` (×${entry.quantity})` : ''}
                  </span>
                  <span className="mh-equip-row__summary">{entry.item.summary}</span>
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
        </section>

        {/* Footer: Add Adventuring Gear + Coin Purse */}
        <div className="mh-equip-footer">
          <select
            aria-label="Add Adventuring Gear"
            className="mh-equip-add-select"
            defaultValue=""
            onChange={(e) => {
              const id = e.target.value;
              if (id) {
                onAddCustomItem(id);
                e.target.value = '';
              }
            }}
          >
            <option value="">+ Add Adventuring Gear...</option>
            {itemList.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} ({item.weightLb} lb · {item.costGp} GP)
              </option>
            ))}
          </select>

          <div className="mh-coin-purse" aria-label="Starting coin purse">
            <span>PP [ 0 ]</span>
            <span className="mh-coin-purse__gp">GP [ {goldPieces} ]</span>
            <span>EP [ 0 ]</span>
            <span>SP [ 0 ]</span>
            <span>CP [ 0 ]</span>
          </div>
        </div>
      </main>
    </div>
  );
}
