import type { BackgroundDto, ClassDto, InventoryEntry, ItemDto } from '@magpies-hoard/domain';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { EquipmentOption } from '../../../viewmodels/builderViewModel';
import { BuilderStepBar } from '../../components/BuilderStepBar';

const CLASS_OPTION_A_LABELS: Record<string, string> = {
  paladin: "Chain Mail, Shield, Longsword, Javelins (5), Holy Symbol, Priest's Pack + 9 GP",
  fighter: "Chain Mail, Longsword, Shield, Javelins (5), Explorer's Pack + 9 GP",
  wizard: "Quarterstaff, Dagger, Explorer's Pack + 9 GP",
  rogue: "Leather Armor, Shortsword, Daggers (2), Thieves' Tools + 9 GP",
  ranger: "Studded Leather, Longbow, Shortsword, Explorer's Pack + 9 GP",
  cleric: "Chain Mail, Shield, Quarterstaff, Priest's Pack + 9 GP",
  barbarian: "Greataxe, Javelins (4), Explorer's Pack + 9 GP",
};

const BG_OPTION_A_LABELS: Record<string, string> = {
  criminal: "Thieves' Tools, Crowbar, Traveler's Clothes + 14 GP",
  soldier: "Healer's Kit, Gaming Set, Traveler's Clothes + 14 GP",
  acolyte: "Holy Symbol, Calligrapher's Supplies, Parchment + 14 GP",
  sage: "Quarterstaff, Calligrapher's Supplies, Book + 14 GP",
};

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
  const pickerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [gearMenuOpen, setGearMenuOpen] = useState(false);
  const [gearQuery, setGearQuery] = useState('');

  useEffect(() => {
    if (itemList.length === 0 && !loadedRef.current) {
      loadedRef.current = true;
      onLoadItems();
    }
  }, [itemList.length, onLoadItems]);

  useEffect(() => {
    if (!gearMenuOpen) return;
    searchInputRef.current?.focus();
    const handleOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setGearMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setGearMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [gearMenuOpen]);

  const normalizedQuery = gearQuery.trim().toLowerCase();
  const filteredItems = normalizedQuery
    ? itemList.filter(
        (item) =>
          item.name.toLowerCase().includes(normalizedQuery) ||
          item.category.toLowerCase().includes(normalizedQuery) ||
          (item.summary ?? item.properties?.tooltip ?? '').toLowerCase().includes(normalizedQuery),
      )
    : itemList;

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

        {/* Class Starting Equipment */}
        <section
          className="mh-equip-section"
          aria-label={`${classLabel} starting equipment`}
          data-tour="equipment-options"
        >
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
                Option A —{' '}
                {CLASS_OPTION_A_LABELS[selectedClass?.id ?? 'paladin'] ??
                  "Chain Mail, Shield, Longsword, Javelins (5), Holy Symbol, Priest's Pack + 9 GP"}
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
              <span>
                Option A —{' '}
                {BG_OPTION_A_LABELS[selectedBackground?.id ?? 'soldier'] ??
                  "Healer's Kit, Gaming Set, Traveler's Clothes + 14 GP"}
              </span>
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

        {/* Current Inventory & Searchable Gear Picker */}
        <div data-tour="equipment-inventory">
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

          {/* Footer: Searchable Add Adventuring Gear Dropdown + Coin Purse */}
          <div className="mh-equip-footer">
            <div className="mh-gear-picker" ref={pickerRef}>
              <button
                type="button"
                className={
                  gearMenuOpen
                    ? 'mh-gear-picker__trigger mh-gear-picker__trigger--open'
                    : 'mh-gear-picker__trigger'
                }
                aria-label="Add Adventuring Gear"
                aria-haspopup="listbox"
                aria-expanded={gearMenuOpen}
                onClick={() => setGearMenuOpen((prev) => !prev)}
              >
                <span>+ Add Adventuring Gear...</span>
                <span aria-hidden="true">{gearMenuOpen ? '▴' : '▾'}</span>
              </button>

              {gearMenuOpen && (
                <div className="mh-gear-picker__menu">
                  <input
                    ref={searchInputRef}
                    type="search"
                    className="mh-gear-picker__search"
                    aria-label="Search adventuring gear"
                    placeholder="Search gear, weapons, armor..."
                    value={gearQuery}
                    onChange={(e) => setGearQuery(e.target.value)}
                  />
                  <div className="mh-gear-picker__list" role="listbox" aria-label="Available items">
                    {filteredItems.length === 0 ? (
                      <div className="mh-gear-picker__empty">
                        No items match &ldquo;{gearQuery}&rdquo;
                      </div>
                    ) : (
                      filteredItems.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          role="option"
                          aria-selected={false}
                          className="mh-gear-picker__opt"
                          onClick={() => {
                            onAddCustomItem(item.id);
                            setGearQuery('');
                            setGearMenuOpen(false);
                          }}
                        >
                          <span className="mh-gear-picker__opt-name">{item.name}</span>
                          <span className="mh-gear-picker__opt-meta">
                            {item.summary} · {item.weightLb} lb · {item.costGp} GP
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="mh-coin-purse" aria-label="Starting coin purse">
              <span>PP [ 0 ]</span>
              <span className="mh-coin-purse__gp">GP [ {goldPieces} ]</span>
              <span>EP [ 0 ]</span>
              <span>SP [ 0 ]</span>
              <span>CP [ 0 ]</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
