import { useEffect, useState } from 'react';
import { ABILITY_KEYS, type UserDto } from '@magpies-hoard/domain';
import { Link, useParams } from 'react-router-dom';
import type {
  CharacterSheetSnapshot,
  CharacterSheetViewModel,
} from '../../../viewmodels/characterSheetViewModel';
import { CompactAbilityCard } from '../../components/CompactAbilityCard';
import { GoldHoverTip } from '../../components/GoldHoverTip';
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

const PORTRAIT_BY_SPECIES: Readonly<Record<string, string>> = {
  human: '/assets/species-human.png',
  elf: '/assets/species-elf.png',
  orc: '/assets/species-orc.png',
  dwarf: '/assets/species-dwarf.png',
  tiefling: '/assets/species-tiefling.png',
  dragonborn: '/assets/species-dragonborn.png',
};

const PORTRAIT_BY_CLASS: Readonly<Record<string, string>> = {
  paladin: '/assets/class-fighter.png',
  fighter: '/assets/class-fighter.png',
  wizard: '/assets/class-wizard.png',
  ranger: '/assets/class-ranger.png',
};

function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

export function LiveSheetPage({ user, authLoading, vm, state, onOpenSignIn }: LiveSheetPageProps) {
  const { characterId } = useParams<{ characterId: string }>();
  const [requestedId, setRequestedId] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      vm.setReadOnly(false);
      vm.reset();
      setRequestedId(null);
      return;
    }
    if (characterId) {
      setRequestedId(characterId);
      void vm.loadCharacter(characterId);
    }
  }, [characterId, user, authLoading, vm]);

  const isViewingOtherPlayer = Boolean(
    user && state.character && state.character.userId !== user.id,
  );

  useEffect(() => {
    vm.setReadOnly(isViewingOtherPlayer);
    return () => vm.setReadOnly(false);
  }, [isViewingOtherPlayer, vm]);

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
  const portraitSrc =
    PORTRAIT_BY_SPECIES[character.speciesId] ?? PORTRAIT_BY_CLASS[character.classId] ?? null;
  const playerLabel =
    character.ownerDisplayName ??
    (isViewingOtherPlayer ? 'Party Member' : (user?.displayName ?? user?.email)) ??
    'Adventurer';
  const hitDie = classRules?.hitDie ?? 10;
  const controlsDisabled = state.isSaving || isViewingOtherPlayer;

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
        {/* Permanent Left Panel (Figma V8 09 — Live Character Sheet) */}
        <aside className="mh-sheet-left" aria-label="Character Overview">
          <div className="mh-sheet-topbar">
            <Link
              to={
                isViewingOtherPlayer && character.campaignId
                  ? `/campaigns/${character.campaignId}`
                  : '/characters'
              }
              className="mh-sheet-back"
            >
              ‹ Back
            </Link>
            {!isViewingOtherPlayer && (
              <div className="mh-sheet-topbar__actions">
                <button
                  type="button"
                  className="mh-sheet-topbtn"
                  disabled={state.isSaving}
                  onClick={() => vm.openRestModal()}
                >
                  Rest
                </button>
                <Link
                  to={`/builder/species?edit=${encodeURIComponent(character.id)}`}
                  className="mh-sheet-topbtn"
                >
                  Edit
                </Link>
              </div>
            )}
          </div>

          <div className="mh-sheet-identity">
            <div className="mh-sheet-portrait">
              {portraitSrc ? (
                <img src={portraitSrc} alt="" className="mh-sheet-portrait__img" />
              ) : (
                <span className="mh-sheet-portrait__initials" aria-hidden="true">
                  {character.name.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div className="mh-sheet-identity__text">
              <p className="mh-sheet-identity__player">Player Name: {playerLabel}</p>
              <h1 className="mh-sheet-identity__name">{character.name}</h1>
              <p className="mh-sheet-identity__species">
                Species: {species?.name ?? character.speciesId}
              </p>
              <div className="mh-sheet-identity__level">
                <LevelSelector
                  level={character.level}
                  disabled={state.isSaving || isViewingOtherPlayer}
                  className="mh-sheet-level-inline"
                  onChange={(lv) => void vm.setLevel(lv)}
                />
              </div>
              <p className="mh-sheet-identity__classline">
                {classRules?.name ?? character.classId} ·{' '}
                {background?.name ?? character.backgroundId}
              </p>
            </div>
          </div>

          <div className="mh-sheet-section-eyebrow">
            <span>COMBAT VITALS</span>
          </div>

          <HpDeathSavesBar
            currentHp={liveState.currentHp}
            maxHp={derived.maxHp}
            tempHp={liveState.tempHp}
            hitDie={hitDie}
            level={character.level}
            deathSaves={liveState.deathSaves}
            disabled={controlsDisabled}
            onSetCurrentHp={(hp) => void vm.setCurrentHp(hp)}
            onAdjustHp={(delta) => void vm.adjustHp(delta)}
            onApplyDamage={(amount) => void vm.applyDamage(amount)}
            onApplyHealing={(amount) => void vm.applyHealing(amount)}
            onSetTempHp={(tempHp) => void vm.setTempHp(tempHp)}
            onToggleDeathSaveSuccess={(idx) => void vm.toggleDeathSaveSuccess(idx)}
            onToggleDeathSaveFailure={(idx) => void vm.toggleDeathSaveFailure(idx)}
          />

          <section className="mh-combat-strip" aria-label="Combat Summary">
            <GoldHoverTip
              tip="Armor Class (AC) — How hard you are to hit. Attackers must meet or beat your AC on a d20 attack roll."
              placement="top"
              block
            >
              <div className="mh-combat-stat mh-combat-stat--gold" data-testid="combat-stat-ac">
                <svg
                  className="mh-combat-stat__shield"
                  viewBox="0 0 16 18"
                  width="14"
                  height="16"
                  aria-hidden="true"
                >
                  <path
                    d="M8 1L14 3.5V8.5C14 12.5 11.4 15.6 8 17C4.6 15.6 2 12.5 2 8.5V3.5L8 1Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  />
                </svg>
                <span className="mh-combat-stat__value mh-combat-stat__value--gold">
                  {derived.armorClass}
                </span>
                <span className="mh-combat-stat__label">ARMOR CLASS</span>
              </div>
            </GoldHoverTip>
            <GoldHoverTip
              tip="Initiative — Add this bonus to a physical d20 roll at the start of combat to determine turn order."
              placement="top"
              block
            >
              <div className="mh-combat-stat" data-testid="combat-stat-init">
                <span className="mh-combat-stat__label">INITIATIVE</span>
                <span className="mh-combat-stat__value">{formatSigned(derived.initiative)}</span>
              </div>
            </GoldHoverTip>
            <GoldHoverTip
              tip="Walking Speed — How many feet you can move on your turn in combat (typically 5 ft per grid square)."
              placement="top"
              block
            >
              <div className="mh-combat-stat" data-testid="combat-stat-speed">
                <span className="mh-combat-stat__label">SPEED</span>
                <span className="mh-combat-stat__value">{derived.speedFt} ft.</span>
              </div>
            </GoldHoverTip>
            <GoldHoverTip
              tip="Proficiency Bonus — Added to attacks, saving throws, and skills you are trained in. Scales automatically with Level."
              placement="top"
              block
            >
              <div className="mh-combat-stat mh-combat-stat--gold" data-testid="combat-stat-prof">
                <span className="mh-combat-stat__label">PROFICIENCY</span>
                <span className="mh-combat-stat__value mh-combat-stat__value--gold">
                  {formatSigned(derived.proficiencyBonus)}
                </span>
              </div>
            </GoldHoverTip>
          </section>

          <div className="mh-sheet-section-eyebrow">
            <span>ABILITY SCORES</span>
          </div>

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
              species={species}
              background={background}
              disabled={controlsDisabled}
              readOnly={isViewingOtherPlayer}
              onSetSavingThrowProficiency={(ability, level) =>
                void vm.setSavingThrowProficiency(ability, level)
              }
              onSetSkillProficiency={(skill, level) => void vm.setSkillProficiency(skill, level)}
            />
          )}

          {activeRailTab === 2 && (
            <InventoryTab
              equipment={character.equipment}
              itemsCatalog={itemsCatalog}
              currency={liveState.currency}
              totalWeightLb={derived.totalWeightLb}
              disabled={controlsDisabled}
              onToggleEquipped={(itemId) => void vm.toggleItemEquipped(itemId)}
              onAdjustQuantity={(itemId, delta) => void vm.adjustItemQuantity(itemId, delta)}
              onAddItem={(item) => void vm.addItemToBackpack(item)}
              onUpdateCurrency={(currency) => vm.updateCurrency(currency)}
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
              disabled={controlsDisabled}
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
              disabled={controlsDisabled}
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
              disabled={controlsDisabled}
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
              disabled={controlsDisabled}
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
        hitDie={hitDie}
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
