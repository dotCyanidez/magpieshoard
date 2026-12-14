import { useCallback, useEffect, useRef } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useAuthViewModel } from './viewmodels/authViewModel';
import { useBuilderViewModel } from './viewmodels/builderViewModel';
import { useCharacterSheetViewModel } from './viewmodels/characterSheetViewModel';
import {
  COOKIE_CONSENT_LOCAL_KEY,
  useCookieConsentViewModel,
} from './viewmodels/cookieConsentViewModel';
import { useGuidedTourViewModel } from './viewmodels/guidedTourViewModel';
import { useRosterViewModel } from './viewmodels/rosterViewModel';
import { useRulesViewModel } from './viewmodels/rulesViewModel';
import { Footer } from './views/components/Footer';
import { GlobalNav } from './views/components/GlobalNav';
import { GuidedTourOverlay } from './views/components/GuidedTourOverlay';
import { AuthModal } from './views/modals/AuthModal';
import { CookieConsentModal } from './views/modals/CookieConsentModal';
import { ResumeDraftModal } from './views/modals/ResumeDraftModal';
import { HomePage } from './views/pages/HomePage';
import { MyCharactersPage } from './views/pages/MyCharactersPage';
import { RulesPage } from './views/pages/RulesPage';
import { AbilitiesView } from './views/pages/builder/AbilitiesView';
import { BackgroundView } from './views/pages/builder/BackgroundView';
import { ClassDetailView } from './views/pages/builder/ClassDetailView';
import { ClassGridView } from './views/pages/builder/ClassGridView';
import { EquipmentView } from './views/pages/builder/EquipmentView';
import { SpeciesDetailView } from './views/pages/builder/SpeciesDetailView';
import { SpeciesGridView } from './views/pages/builder/SpeciesGridView';
import { SummaryView } from './views/pages/builder/SummaryView';
import { LiveSheetPage } from './views/pages/sheet/LiveSheetPage';

function PlaceholderRoute({ title }: { title: string }) {
  return (
    <main className="mh-home">
      <h1 className="mh-home__title" style={{ fontSize: '32px' }}>
        {title}
      </h1>
      <p className="mh-home__subtitle">Coming in the next vertical slice.</p>
    </main>
  );
}

function AppRoutes() {
  const navigate = useNavigate();
  const location = useLocation();
  const { vm: cookieVm, state: cookieState } = useCookieConsentViewModel();
  const { vm: authVm, state: authState } = useAuthViewModel();
  const { vm: builderVm, state: builderState } = useBuilderViewModel();
  const { vm: rosterVm, state: rosterState } = useRosterViewModel();
  const { vm: rulesVm, state: rulesState } = useRulesViewModel();
  const { vm: sheetVm, state: sheetState } = useCharacterSheetViewModel();
  const isEditMode =
    Boolean(builderState.editingCharacterId) || new URLSearchParams(location.search).has('edit');
  const { vm: tourVm, state: tourState } = useGuidedTourViewModel(
    location.pathname,
    isEditMode || builderState.showResumeDraftModal || cookieState.isModalOpen,
  );
  const autoSaveInFlightRef = useRef(false);

  useEffect(() => {
    builderVm.onBuilderRouteChange(location.pathname, isEditMode);
  }, [builderVm, location.pathname, isEditMode]);

  const handleLoadCharacterForEdit = useCallback(
    (id: string) => {
      void builderVm.loadCharacterForEdit(id);
    },
    [builderVm],
  );

  const handleClearEditingCharacter = useCallback(() => {
    builderVm.clearEditingCharacter();
  }, [builderVm]);

  const handleLoadClasses = useCallback(() => {
    void builderVm.loadClasses();
  }, [builderVm]);

  const handleLoadSpells = useCallback(
    (id: string) => {
      void builderVm.loadSpells(id);
    },
    [builderVm],
  );

  const handleLoadBackgrounds = useCallback(() => {
    void builderVm.loadBackgrounds();
  }, [builderVm]);

  const handleLoadItems = useCallback(() => {
    void builderVm.loadItems();
  }, [builderVm]);

  const handleSignOut = useCallback(() => {
    void authVm.logout().finally(() => {
      rosterVm.reset();
      sheetVm.reset();
      builderVm.clearEditingCharacter();
    });
  }, [authVm, rosterVm, sheetVm, builderVm]);

  const handleAcceptCookies = useCallback(() => {
    cookieVm.accept();
    if (!authVm.isModalOpen) {
      void authVm.initialize();
    }
  }, [cookieVm, authVm]);

  const handleDeclineCookies = useCallback(() => {
    cookieVm.decline();
    rosterVm.reset();
    sheetVm.reset();
    builderVm.clearEditingCharacter();
    builderVm.clearPendingAutoSave();
    void authVm.revokeSessionForDeclinedCookies();
  }, [cookieVm, authVm, rosterVm, sheetVm, builderVm]);

  const handleCloseCookieSettings = useCallback(() => {
    cookieVm.closeSettings();
  }, [cookieVm]);

  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key !== null && event.key !== COOKIE_CONSENT_LOCAL_KEY) {
        return;
      }
      const nextStatus = cookieVm.syncFromStorage();
      if (nextStatus === 'accepted') {
        void authVm.initialize();
      } else {
        authVm.closeModal();
        authVm.clearLocalSession();
        rosterVm.reset();
        sheetVm.reset();
        builderVm.clearEditingCharacter();
        builderVm.clearPendingAutoSave();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [cookieVm, authVm, rosterVm, sheetVm, builderVm]);

  useEffect(() => {
    const handleOpenGuide = () => {
      tourVm.openForCurrentStep(location.pathname);
    };
    window.addEventListener('mh:open-guide', handleOpenGuide);
    return () => window.removeEventListener('mh:open-guide', handleOpenGuide);
  }, [tourVm, location.pathname]);

  // MH-202: Complete any pending builder draft save immediately once the user is authenticated
  useEffect(() => {
    if (!authState.user || autoSaveInFlightRef.current) return;
    autoSaveInFlightRef.current = true;
    void builderVm
      .completePendingAutoSave()
      .then((created) => {
        if (created) {
          navigate(`/characters/${created.id}`);
        }
      })
      .finally(() => {
        autoSaveInFlightRef.current = false;
      });
  }, [authState.user, builderVm, navigate]);

  const handleFinishAndOpenSheet = () => {
    void builderVm.finishAndOpenSheet(Boolean(authState.user)).then((result) => {
      if (result.status === 'requires_auth') {
        authVm.openModal('login');
      } else if (result.status === 'saved') {
        navigate(`/characters/${result.character.id}`);
      }
    });
  };

  const handleTourContinueToNextStep = () => {
    const routeKey = tourState.currentStop?.routeKey;
    switch (routeKey) {
      case 'species-grid': {
        const speciesId =
          builderState.selectedSpeciesId ?? builderState.speciesList[0]?.id ?? 'human';
        navigate(`/builder/species/${speciesId}`);
        break;
      }
      case 'species-detail':
        navigate('/builder/class');
        break;
      case 'class-grid': {
        const classId = builderState.selectedClassId ?? builderState.classList[0]?.id ?? 'paladin';
        navigate(`/builder/class/${classId}`);
        break;
      }
      case 'class-detail':
        navigate('/builder/background');
        break;
      case 'background':
        navigate('/builder/abilities');
        break;
      case 'abilities':
        navigate('/builder/equipment');
        break;
      case 'equipment':
        navigate('/builder/summary');
        break;
      default:
        break;
    }
  };

  return (
    <>
      <div
        className="mh-app-shell"
        aria-hidden={cookieState.isModalOpen || undefined}
        inert={cookieState.isModalOpen}
      >
        <GlobalNav
          user={authState.user}
          onOpenSignIn={() => authVm.openModal('login')}
          onSignOut={handleSignOut}
        />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/builder/species"
            element={
              <SpeciesGridView
                speciesList={builderState.speciesList}
                selectedSpeciesId={builderState.selectedSpeciesId}
                editingCharacterId={builderState.editingCharacterId}
                characterName={builderState.characterName}
                isLoading={builderState.isLoading}
                error={builderState.error}
                onSelectSpecies={(id) => builderVm.selectSpecies(id)}
                onSetCharacterName={(name) => builderVm.setCharacterName(name)}
                onLoadCharacterForEdit={handleLoadCharacterForEdit}
                onClearEditingCharacter={handleClearEditingCharacter}
              />
            }
          />
          <Route
            path="/builder/species/:speciesId"
            element={
              <SpeciesDetailView
                speciesList={builderState.speciesList}
                selectedSpecies={builderState.selectedSpecies}
                speciesChoices={builderState.speciesChoices}
                characterName={builderState.characterName}
                editingCharacterId={builderState.editingCharacterId}
                canContinue={builderState.canContinueFromSpecies}
                isLoading={builderState.isLoading}
                onSelectSpecies={(id) => builderVm.selectSpecies(id)}
                onSetChoice={(groupId, optionId) => builderVm.setSpeciesChoice(groupId, optionId)}
                onSetCharacterName={(name) => builderVm.setCharacterName(name)}
              />
            }
          />
          <Route
            path="/builder/class"
            element={
              <ClassGridView
                classList={builderState.classList}
                selectedClassId={builderState.selectedClassId}
                characterName={builderState.characterName}
                editingCharacterId={builderState.editingCharacterId}
                isLoading={builderState.isLoading}
                error={builderState.error}
                onLoadClasses={handleLoadClasses}
                onSelectClass={(id) => builderVm.selectClass(id)}
                onSetCharacterName={(name) => builderVm.setCharacterName(name)}
              />
            }
          />
          <Route
            path="/builder/class/:classId"
            element={
              <ClassDetailView
                classList={builderState.classList}
                selectedClass={builderState.selectedClass}
                spellList={builderState.spellList}
                previewLevel={builderState.previewLevel}
                classChoices={builderState.classChoices}
                selectedSpellIds={builderState.selectedSpellIds}
                characterName={builderState.characterName}
                editingCharacterId={builderState.editingCharacterId}
                canContinue={builderState.canContinueFromClass}
                isLoading={builderState.isLoading}
                onLoadClasses={handleLoadClasses}
                onLoadSpells={handleLoadSpells}
                onSelectClass={(id) => builderVm.selectClass(id)}
                onSetLevel={(lv) => builderVm.setPreviewLevel(lv)}
                onSetChoice={(groupId, optionId) => builderVm.setClassChoice(groupId, optionId)}
                onToggleSpell={(spellId) => builderVm.toggleSpell(spellId)}
                onSetCharacterName={(name) => builderVm.setCharacterName(name)}
              />
            }
          />
          <Route
            path="/builder/background"
            element={
              <BackgroundView
                backgroundList={builderState.backgroundList}
                selectedBackground={builderState.selectedBackground}
                backgroundChoices={builderState.backgroundChoices}
                characterName={builderState.characterName}
                editingCharacterId={builderState.editingCharacterId}
                story={builderState.story}
                canContinue={builderState.canContinueFromBackground}
                isLoading={builderState.isLoading}
                onLoadBackgrounds={handleLoadBackgrounds}
                onSelectBackground={(id) => builderVm.selectBackground(id)}
                onSetChoice={(groupId, optionId) =>
                  builderVm.setBackgroundChoice(groupId, optionId)
                }
                onSetCharacterName={(name) => builderVm.setCharacterName(name)}
                onSetUseAlignment={(use) => builderVm.setUseAlignment(use)}
                onSetAlignment={(alignment) => builderVm.setAlignment(alignment)}
                onUpdateAppearance={(fields) => builderVm.updateAppearance(fields)}
                onSetBackstory={(backstory) => builderVm.setBackstory(backstory)}
              />
            }
          />
          <Route
            path="/builder/abilities"
            element={
              <AbilitiesView
                abilityMode={builderState.abilityMode}
                derivedAbilities={builderState.derivedAbilities}
                pointsRemaining={builderState.pointsRemaining}
                canContinue={builderState.canContinueFromAbilities}
                selectedClass={builderState.selectedClass}
                selectedBackground={builderState.selectedBackground}
                characterName={builderState.characterName}
                editingCharacterId={builderState.editingCharacterId}
                onSetCharacterName={(name) => builderVm.setCharacterName(name)}
                onSetAbilityMode={(mode) => builderVm.setAbilityMode(mode)}
                onIncrement={(ability) => builderVm.incrementAbility(ability)}
                onDecrement={(ability) => builderVm.decrementAbility(ability)}
                onSetOtherModifier={(ability, val) =>
                  builderVm.setAbilityOtherModifier(ability, val)
                }
                onSetOverrideScore={(ability, val) =>
                  builderVm.setAbilityOverrideScore(ability, val)
                }
              />
            }
          />
          <Route
            path="/builder/equipment"
            element={
              <EquipmentView
                selectedClass={builderState.selectedClass}
                selectedBackground={builderState.selectedBackground}
                characterName={builderState.characterName}
                editingCharacterId={builderState.editingCharacterId}
                onSetCharacterName={(name) => builderVm.setCharacterName(name)}
                itemList={builderState.itemList}
                inventory={builderState.inventory}
                classEquipmentOption={builderState.classEquipmentOption}
                backgroundEquipmentOption={builderState.backgroundEquipmentOption}
                customInventoryItemIds={builderState.customInventoryItemIds}
                goldPieces={builderState.goldPieces}
                totalWeightLb={builderState.characterSummary.totalWeightLb}
                carryCapacityLb={builderState.characterSummary.carryCapacityLb}
                isLoading={builderState.isLoading}
                onLoadItems={handleLoadItems}
                onSelectClassOption={(opt) => builderVm.setClassEquipmentOption(opt)}
                onSelectBackgroundOption={(opt) => builderVm.setBackgroundEquipmentOption(opt)}
                onAddCustomItem={(id) => builderVm.addCustomItem(id)}
                onRemoveCustomItem={(id) => builderVm.removeCustomItem(id)}
              />
            }
          />
          <Route
            path="/builder/summary"
            element={
              <SummaryView
                characterName={builderState.characterName}
                editingCharacterId={builderState.editingCharacterId}
                onSetCharacterName={(name) => builderVm.setCharacterName(name)}
                selectedSpecies={builderState.selectedSpecies}
                selectedClass={builderState.selectedClass}
                selectedBackground={builderState.selectedBackground}
                story={builderState.story}
                spellList={builderState.spellList}
                selectedSpellIds={builderState.selectedSpellIds}
                inventory={builderState.inventory}
                goldPieces={builderState.goldPieces}
                summary={builderState.characterSummary}
                isSaving={builderState.isSaving}
                error={builderState.error}
                onFinishAndOpenSheet={handleFinishAndOpenSheet}
              />
            }
          />
          <Route path="/builder/*" element={<PlaceholderRoute title="Character Creator" />} />
          <Route
            path="/characters"
            element={
              <MyCharactersPage
                user={authState.user}
                authLoading={authState.isLoading}
                vm={rosterVm}
                state={rosterState}
                onOpenSignIn={() => authVm.openModal('login')}
              />
            }
          />
          <Route
            path="/characters/:characterId"
            element={
              <LiveSheetPage
                user={authState.user}
                authLoading={authState.isLoading}
                vm={sheetVm}
                state={sheetState}
                onOpenSignIn={() => authVm.openModal('login')}
              />
            }
          />
          <Route path="/homebrew/*" element={<PlaceholderRoute title="Homebrew Forge" />} />
          <Route path="/rules" element={<RulesPage vm={rulesVm} state={rulesState} />} />
        </Routes>
        <Footer onOpenCookieSettings={() => cookieVm.openSettings()} />
      </div>
      {!cookieState.isModalOpen && (
        <AuthModal
          state={authState}
          googleOAuthUrl={authVm.getGoogleOAuthUrl('/characters')}
          cookiesAccepted={cookieState.hasAcceptedCookies}
          onAcceptCookies={handleAcceptCookies}
          onClose={() => {
            builderVm.clearPendingAutoSave();
            authVm.closeModal();
          }}
          onModeChange={(mode) => authVm.setMode(mode)}
          onLogin={(email, password) => authVm.login(email, password)}
          onRegister={(email, password, displayName) =>
            authVm.register(email, password, displayName)
          }
        />
      )}
      <ResumeDraftModal
        isOpen={builderState.showResumeDraftModal && !cookieState.isModalOpen}
        summary={builderState.resumeDraftSummary}
        onContinue={() => builderVm.continueSavedDraft()}
        onStartOver={() => builderVm.startOverFresh()}
      />
      {!cookieState.isModalOpen && (
        <GuidedTourOverlay
          state={tourState}
          onStartTour={() => tourVm.startTour(location.pathname)}
          onDismissWelcome={() => tourVm.dismissWelcome()}
          onNext={() => tourVm.nextStop()}
          onPrev={() => tourVm.prevStop()}
          onSkip={() => tourVm.skipTour()}
          onContinueToNextStep={handleTourContinueToNextStep}
        />
      )}
      <CookieConsentModal
        state={cookieState}
        onAccept={handleAcceptCookies}
        onDecline={handleDeclineCookies}
        onClose={handleCloseCookieSettings}
      />
    </>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
