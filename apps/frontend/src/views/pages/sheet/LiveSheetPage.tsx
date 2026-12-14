import { useEffect, useState } from 'react';
import { ABILITY_KEYS, type UserDto } from '@magpies-hoard/domain';
import { Link, useParams } from 'react-router-dom';
import type {
  CharacterSheetSnapshot,
  CharacterSheetViewModel,
} from '../../../viewmodels/characterSheetViewModel';
import { CompactAbilityCard } from '../../components/CompactAbilityCard';
import { HpDeathSavesBar } from '../../components/HpDeathSavesBar';
import { LevelSelector } from '../../components/LevelSelector';
import { OctagonalRail } from '../../components/OctagonalRail';
import { RestModal } from '../../modals/RestModal';
import { AbilitiesSavesTab } from './AbilitiesSavesTab';
import { ActionsTab } from './ActionsTab';
import { BackgroundBioTab } from './BackgroundBioTab';
import { ExtraCreaturesTab } from './ExtraCreaturesTab';
import { FeatsTraitsTab } from './FeatsTraitsTab';
import { InventoryTab } from './InventoryTab';
import { SpellsTab } from './SpellsTab';

export interface LiveSheetPageProps {
  user: UserDto | null;
  authLoading: boolean;
  vm: CharacterSheetViewModel;
  state: CharacterSheetSnapshot;
  onOpenSignIn: () => void;
}

function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

export function LiveSheetPage({ user, authLoading, vm, state, onOpenSignIn }: LiveSheetPageProps) {
  const { characterId } = useParams<{ characterId: string }>();
  const [requestedId, setRequestedId] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      vm.reset();
      setRequestedId(null);
      return;
    }
    if (characterId) {
      setRequestedId(characterId);
      void vm.loadCharacter(characterId);
    }
  }, [characterId, user, authLoading, vm]);

  if (!authLoading && !user) {
    return (
      <main className="mh-roster-page">
        <section className="mh-roster-empty">
          <div className="mh-roster-emblem" aria-hidden="true">
            d20
          </div>
          <h1 className="mh-roster-empty__title">Sign in to open your character sheet</h1>
          <p className="mh-roster-empty__copy">
            Live character sheets are private to the player who owns them.
          </p>
          <button type="button" className="mh-btn mh-btn--gold" onClick={onOpenSignIn}>
            Sign in to Continue
          </button>
        </section>
      </main>
    );
  }

  const hasRequestedCharacter =
    state.character !== null && (!characterId || state.character.id === characterId);
  const awaitingInitialLoad =
    authLoading || (Boolean(characterId) && requestedId !== characterId && !state.error);

  if ((state.isLoading || awaitingInitialLoad) && !hasRequestedCharacter) {
    return (
      <main className="mh-sheet-shell">
        <p className="mh-sheet-loading">Loading your character sheet…</p>
      </main>
    );
  }

  if (!hasRequestedCharacter || !state.character) {
    return (
      <main className="mh-sheet-shell">
        <div className="mh-sheet-error-card">
          <h1>Character Sheet Unavailable</h1>
          <p>{state.error ?? 'Could not find this character in your hoard.'}</p>
          <Link to="/characters" className="mh-btn mh-btn--primary">
            ← Back to My Characters
          </Link>
        </div>
      </main>
    );
  }

  const {
    character,
    species,
    classRules,
    background,
    spellsCatalog,
    itemsCatalog,
    weaponActions,
    actionFeatures,
    bonusActionFeatures,
    subclassFeatures,
    knownLanguages,
    activeRailTab,
  } = state;
  const { derived, liveState } = character;

  return (
    <main className="mh-sheet-shell">
      {state.error && !state.isRestModalOpen && (
        <div className="mh-sheet-banner-error" role="alert">
          <span>{state.error}</span>
          <button
            type="button"
            className="mh-btn mh-btn--ghost"
            onClick={() => {
              if (state.hasFailedPatch) {
                void vm.retryLastPatch();
              } else if (characterId) {
                void vm.loadCharacter(characterId);
              }
            }}
          >
            Retry
          </button>
        </div>
      )}

      <div className="mh-sheet-layout">
        {/* Permanent Left Panel */}
        <aside className="mh-sheet-left" aria-label="Character Overview">
          <div className="mh-sheet-identity">
            <div className="mh-sheet-portrait" aria-hidden="true">
              {character.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="mh-sheet-identity__text">
              <h1 className="mh-sheet-identity__name">{character.name}</h1>
              <p className="mh-sheet-identity__meta">
                {species?.name ?? character.speciesId} · {classRules?.name ?? character.classId}
              </p>
              <div className="mh-sheet-identity__actions">
                <LevelSelector
                  level={character.level}
                  disabled={state.isSaving}
                  onChange={(lv) => void vm.setLevel(lv)}
                />
                <button
                  type="button"
                  className="mh-btn mh-btn--gold-outline"
                  disabled={state.isSaving}
                  onClick={() => vm.openRestModal()}
                >
                  Rest
                </button>
              </div>
            </div>
          </div>

          <HpDeathSavesBar
            currentHp={liveState.currentHp}
            maxHp={derived.maxHp}
            tempHp={liveState.tempHp}
            deathSaves={liveState.deathSaves}
            disabled={state.isSaving}
            onSetCurrentHp={(hp) => void vm.setCurrentHp(hp)}
            onAdjustHp={(delta) => void vm.adjustHp(delta)}
            onApplyDamage={(amount) => void vm.applyDamage(amount)}
            onApplyHealing={(amount) => void vm.applyHealing(amount)}
            onSetTempHp={(tempHp) => void vm.setTempHp(tempHp)}
            onToggleDeathSaveSuccess={(idx) => void vm.toggleDeathSaveSuccess(idx)}
            onToggleDeathSaveFailure={(idx) => void vm.toggleDeathSaveFailure(idx)}
          />

          <section className="mh-combat-strip" aria-label="Combat Summary">
            <div className="mh-combat-stat" data-testid="combat-stat-ac">
              <span className="mh-combat-stat__label">AC</span>
              <span className="mh-combat-stat__value">{derived.armorClass}</span>
            </div>
            <div className="mh-combat-stat" data-testid="combat-stat-init">
              <span className="mh-combat-stat__label">Init</span>
              <span className="mh-combat-stat__value">{formatSigned(derived.initiative)}</span>
            </div>
            <div className="mh-combat-stat" data-testid="combat-stat-speed">
              <span className="mh-combat-stat__label">Speed</span>
              <span className="mh-combat-stat__value">{derived.speedFt} ft</span>
            </div>
            <div className="mh-combat-stat" data-testid="combat-stat-prof">
              <span className="mh-combat-stat__label">Prof</span>
              <span className="mh-combat-stat__value">
                {formatSigned(derived.proficiencyBonus)}
              </span>
            </div>
          </section>

          <section className="mh-compact-abilities-grid" aria-label="Ability Scores">
            {ABILITY_KEYS.map((key) => (
              <CompactAbilityCard
                key={key}
                ability={key}
                totalScore={derived.abilities[key].totalScore}
                modifier={derived.abilities[key].modifier}
              />
            ))}
          </section>
        </aside>

        {/* Center Active Tab Panel */}
        <section className="mh-sheet-center" aria-label="Active Sheet Tab">
          {activeRailTab === 1 && (
            <AbilitiesSavesTab
              derived={derived}
              disabled={state.isSaving}
              onToggleSavingThrow={(ability) => void vm.toggleSavingThrowProficiency(ability)}
            />
          )}

          {activeRailTab === 2 && (
            <InventoryTab
              equipment={character.equipment}
              itemsCatalog={itemsCatalog}
              currency={liveState.currency}
              totalWeightLb={derived.totalWeightLb}
              disabled={state.isSaving}
              onToggleEquipped={(itemId) => void vm.toggleItemEquipped(itemId)}
              onAdjustQuantity={(itemId, delta) => void vm.adjustItemQuantity(itemId, delta)}
              onAddItem={(item) => void vm.addItemToBackpack(item)}
              onUpdateCurrency={(currency) => void vm.updateCurrency(currency)}
            />
          )}

          {activeRailTab === 3 && (
            <SpellsTab
              level={character.level}
              classRules={classRules}
              derived={derived}
              characterSpells={character.spells}
              spellsCatalog={spellsCatalog}
              expendedSpellSlots={liveState.expendedSpellSlots}
              spellLevelFilter={state.spellLevelFilter}
              disabled={state.isSaving}
              onSetFilter={(filter) => vm.setSpellLevelFilter(filter)}
              onToggleSpellSlot={(lv, idx) => void vm.toggleSpellSlot(lv, idx)}
              onCastSpell={(spellLv, slotLv) => void vm.castSpell(spellLv, slotLv)}
              onTogglePreparedSpell={(spellId) => void vm.togglePreparedSpell(spellId)}
              onToggleKnownSpell={(spellId) => void vm.toggleKnownSpell(spellId)}
            />
          )}

          {activeRailTab === 4 && (
            <ActionsTab
              level={character.level}
              weaponActions={weaponActions}
              actionFeatures={actionFeatures}
              bonusActionFeatures={bonusActionFeatures}
              background={background}
              expendedFeatures={liveState.expendedFeatures}
              disabled={state.isSaving}
              onToggleFeatureUse={(featureId, idx) => void vm.toggleFeatureUse(featureId, idx)}
            />
          )}

          {activeRailTab === 5 && (
            <FeatsTraitsTab
              level={character.level}
              species={species}
              classRules={classRules}
              subclassFeatures={subclassFeatures}
              background={background}
              derived={derived}
              knownLanguages={knownLanguages}
              expendedFeatures={liveState.expendedFeatures}
              disabled={state.isSaving}
              onToggleFeatureUse={(featureId, idx) => void vm.toggleFeatureUse(featureId, idx)}
            />
          )}

          {activeRailTab === 6 && (
            <BackgroundBioTab story={character.story} species={species} background={background} />
          )}

          {activeRailTab === 7 && (
            <ExtraCreaturesTab
              creatures={character.creatures}
              creatureFavorites={liveState.creatureFavorites}
              disabled={state.isSaving}
              onToggleFavorite={(monsterId) => void vm.toggleCreatureFavorite(monsterId)}
            />
          )}
        </section>

        {/* Far-Right 7-Tab Octagonal Rail */}
        <OctagonalRail activeTab={activeRailTab} onSelectTab={(tab) => vm.setActiveRailTab(tab)} />
      </div>

      <RestModal
        isOpen={state.isRestModalOpen}
        characterName={character.name}
        level={character.level}
        expendedHitDice={liveState.expendedHitDice}
        hitDie={classRules?.hitDie ?? 10}
        currentHp={liveState.currentHp}
        maxHp={derived.maxHp}
        isSaving={state.isSaving}
        error={state.error}
        onClose={() => vm.closeRestModal()}
        onShortRest={(spent, healed) => void vm.takeShortRest(spent, healed)}
        onLongRest={() => void vm.takeLongRest()}
      />
    </main>
  );
}
