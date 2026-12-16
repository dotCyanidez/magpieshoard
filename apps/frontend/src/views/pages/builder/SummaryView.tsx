import {
  ABILITY_KEYS,
  formatModifier,
  type BackgroundDto,
  type ClassDto,
  type DerivedCharacterSummary,
  type InventoryEntry,
  type SpeciesDto,
  type SpellDto,
  type StoryDto,
} from '@magpies-hoard/domain';
import { useNavigate } from 'react-router-dom';
import { BuilderStepBar } from '../../components/BuilderStepBar';

export interface SummaryViewProps {
  characterName: string;
  editingCharacterId?: string | null;
  onSetCharacterName?: (name: string) => void;
  selectedSpecies: SpeciesDto | null;
  selectedClass: ClassDto | null;
  selectedBackground: BackgroundDto | null;
  story: StoryDto;
  spellList: SpellDto[];
  selectedSpellIds: string[];
  inventory: InventoryEntry[];
  goldPieces: number;
  summary: DerivedCharacterSummary;
  isSaving?: boolean;
  error?: string | null;
  onFinishAndOpenSheet?: () => void;
}

export function SummaryView({
  characterName,
  editingCharacterId = null,
  onSetCharacterName,
  selectedSpecies,
  selectedClass,
  selectedBackground,
  story,
  spellList,
  selectedSpellIds,
  inventory,
  goldPieces,
  summary,
  isSaving = false,
  error = null,
  onFinishAndOpenSheet,
}: SummaryViewProps) {
  const navigate = useNavigate();

  const displayName = characterName.trim() || 'Unnamed Adventurer';
  const speciesName = selectedSpecies?.name ?? 'Human';
  const className = selectedClass?.name ?? 'Paladin';
  const bgName = selectedBackground?.name ?? 'Soldier';
  const alignmentPart = story.useAlignment && story.alignment ? ` · ${story.alignment}` : '';

  const proficientSaves = ABILITY_KEYS.filter((k) => summary.savingThrows[k].proficient).map(
    (k) => `${k} (${summary.savingThrows[k].formattedModifier})`,
  );
  const proficientSkills = summary.skills
    .filter((s) => s.proficient)
    .map((s) => `${s.label} (${s.formattedModifier})`);

  const preparedSpells = spellList
    .filter((s) => selectedSpellIds.includes(s.id))
    .map((s) => s.name);

  const armorItems = inventory
    .filter((e) => e.item.category === 'armor' || e.item.category === 'shield')
    .map((e) => e.item.name);
  const weaponItems = inventory
    .filter((e) => e.item.category === 'weapon')
    .map((e) => (e.quantity > 1 ? `${e.item.name} (×${e.quantity})` : e.item.name));
  const gearItems = inventory
    .filter(
      (e) => e.item.category === 'gear' || e.item.category === 'pack' || e.item.category === 'tool',
    )
    .map((e) => (e.quantity > 1 ? `${e.item.name} (×${e.quantity})` : e.item.name));

  return (
    <div className="mh-builder">
      <BuilderStepBar
        activeStep="summary"
        characterName={characterName}
        onCharacterNameChange={onSetCharacterName}
        editingCharacterId={editingCharacterId}
      />

      <main className="mh-builder__container mh-summary-page">
        <header className="mh-detail-header">
          <div>
            <p className="mh-chapter-eyebrow">CHAPTER VI &nbsp;—&nbsp; FINAL REVIEW</p>
            <h1 className="mh-builder__title">Character Summary</h1>
          </div>
          <button
            type="button"
            className="mh-btn-primary"
            data-tour="summary-finish"
            disabled={isSaving}
            onClick={() => {
              if (onFinishAndOpenSheet) {
                onFinishAndOpenSheet();
              } else {
                navigate('/characters');
              }
            }}
          >
            {isSaving
              ? 'Saving Character...'
              : editingCharacterId
                ? 'Save Character Changes →'
                : 'Finish & Open Character Sheet →'}
          </button>
        </header>

        {error && (
          <p className="mh-modal__error" role="alert" style={{ marginBottom: '16px' }}>
            {error}
          </p>
        )}

        <section className="mh-summary-card" aria-label="Character summary review">
          {/* Top Identity & Combat Stats Banner */}
          <div className="mh-summary-top">
            <div>
              <h2 className="mh-summary-name">{displayName}</h2>
              <p className="mh-summary-sub">
                Level {summary.level} {speciesName} {className} · {bgName} Background
                {alignmentPart}
              </p>
            </div>

            <div
              className="mh-summary-combat"
              aria-label="Derived combat statistics"
              data-tour="summary-combat"
            >
              <div className="mh-summary-stat">
                <span className="mh-summary-stat__label">AC</span>
                <span className="mh-summary-stat__val mh-summary-stat__val--gold">
                  {summary.armorClass}
                </span>
              </div>
              <div className="mh-summary-stat">
                <span className="mh-summary-stat__label">MAX HP</span>
                <span className="mh-summary-stat__val mh-summary-stat__val--gold">
                  {summary.maxHp}
                </span>
              </div>
              <div className="mh-summary-stat">
                <span className="mh-summary-stat__label">INIT</span>
                <span className="mh-summary-stat__val">{formatModifier(summary.initiative)}</span>
              </div>
              <div className="mh-summary-stat">
                <span className="mh-summary-stat__label">SPEED</span>
                <span className="mh-summary-stat__val">{summary.speedFt} ft</span>
              </div>
              <div className="mh-summary-stat">
                <span className="mh-summary-stat__label">PROF</span>
                <span className="mh-summary-stat__val">
                  {formatModifier(summary.proficiencyBonus)}
                </span>
              </div>
            </div>
          </div>

          {/* 6 Ability Score Boxes */}
          <div className="mh-summary-abilities" aria-label="Derived ability scores">
            {ABILITY_KEYS.map((key) => {
              const ab = summary.abilities[key];
              return (
                <div key={key} className="mh-summary-ab-box">
                  <span className="mh-summary-ab-box__key">{key}</span>
                  <span className="mh-summary-ab-box__val">
                    {ab.formattedModifier} ({ab.totalScore})
                  </span>
                </div>
              );
            })}
          </div>

          {/* 3-Column Breakdown */}
          <div className="mh-summary-3col">
            <div className="mh-summary-col">
              <h3 className="mh-summary-col__title">SPECIES &amp; BACKGROUND</h3>
              <p>
                Species: {speciesName} ({selectedSpecies?.size ?? 'Medium'}, {summary.speedFt} ft)
              </p>
              <p>
                Traits:{' '}
                {selectedSpecies?.features.map((f) => f.name).join(', ') || 'Standard SRD traits'}
              </p>
              <p>Background: {bgName}</p>
              <p>Origin Feat: {selectedBackground?.originFeatName ?? '—'}</p>
              <p>
                Passive Senses: Perception {summary.passiveSenses.perception} · Investigation{' '}
                {summary.passiveSenses.investigation} · Insight {summary.passiveSenses.insight}
              </p>
            </div>

            <div className="mh-summary-col">
              <h3 className="mh-summary-col__title">CLASS, SKILLS &amp; SPELLS</h3>
              <p>
                Class: {className} (Level {summary.level} · d{selectedClass?.hitDie ?? 10})
              </p>
              <p>Saving Throws: {proficientSaves.join(', ') || 'None'}</p>
              <p>Skills: {proficientSkills.join(', ') || 'None selected'}</p>
              <p>Prepared Spells: {preparedSpells.join(', ') || 'None selected'}</p>
              <p>
                Features:{' '}
                {selectedClass?.features
                  .filter((f) => (f.levelRequired ?? 1) <= summary.level)
                  .map((f) => f.name)
                  .join(', ') || 'Core class features'}
              </p>
            </div>

            <div className="mh-summary-col">
              <h3 className="mh-summary-col__title">EQUIPMENT &amp; READINESS</h3>
              <p>Armor: {armorItems.join(' + ') || 'Unarmored'}</p>
              <p>Weapons: {weaponItems.join(', ') || 'None'}</p>
              <p>Gear: {gearItems.join(', ') || 'None'}</p>
              <p>
                Coin Purse: {goldPieces} GP · {summary.totalWeightLb} / {summary.carryCapacityLb} lb
              </p>
              <p className="mh-summary-check">✓ All required choices complete</p>
              <p className="mh-summary-check">✓ Ready for tabletop play (real dice)</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
