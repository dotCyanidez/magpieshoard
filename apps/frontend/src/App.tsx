import { useCallback, useEffect, useRef } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useAuthViewModel } from './viewmodels/authViewModel';
import { useBackgroundCreatorViewModel } from './viewmodels/backgroundCreatorViewModel';
import { useBuilderViewModel } from './viewmodels/builderViewModel';
import { useCampaignViewModel } from './viewmodels/campaignViewModel';
import { useCharacterSheetViewModel } from './viewmodels/characterSheetViewModel';
import {
  COOKIE_CONSENT_LOCAL_KEY,
  useCookieConsentViewModel,
} from './viewmodels/cookieConsentViewModel';
import { useClassCreatorViewModel } from './viewmodels/classCreatorViewModel';
import { useFeatCreatorViewModel } from './viewmodels/featCreatorViewModel';
import { useGuidedTourViewModel } from './viewmodels/guidedTourViewModel';
import { useHomebrewViewModel } from './viewmodels/homebrewViewModel';
import { useItemCreatorViewModel } from './viewmodels/itemCreatorViewModel';
import { useRosterViewModel } from './viewmodels/rosterViewModel';
import { useRulesViewModel } from './viewmodels/rulesViewModel';
import { useSpeciesCreatorViewModel } from './viewmodels/speciesCreatorViewModel';
import { useSubclassCreatorViewModel } from './viewmodels/subclassCreatorViewModel';
import { Footer } from './views/components/Footer';
import { GlobalNav } from './views/components/GlobalNav';
import { GuidedTourOverlay } from './views/components/GuidedTourOverlay';
import { AuthModal } from './views/modals/AuthModal';
import { CookieConsentModal } from './views/modals/CookieConsentModal';
import { ResumeDraftModal } from './views/modals/ResumeDraftModal';
import { HomePage } from './views/pages/HomePage';
import { MyCharactersPage } from './views/pages/MyCharactersPage';
import { AbilitiesView } from './views/pages/builder/AbilitiesView';
import { BackgroundView } from './views/pages/builder/BackgroundView';
import { ClassDetailView } from './views/pages/builder/ClassDetailView';
import { ClassGridView } from './views/pages/builder/ClassGridView';
import { EquipmentView } from './views/pages/builder/EquipmentView';
import { SpeciesDetailView } from './views/pages/builder/SpeciesDetailView';
import { SpeciesGridView } from './views/pages/builder/SpeciesGridView';
import { SummaryView } from './views/pages/builder/SummaryView';
import { AddBackgroundFeaturePage } from './views/pages/homebrew/AddBackgroundFeaturePage';
import { AddClassFeaturePage } from './views/pages/homebrew/AddClassFeaturePage';
import { AddSpeciesTraitPage } from './views/pages/homebrew/AddSpeciesTraitPage';
import { AddSubclassFeaturePage } from './views/pages/homebrew/AddSubclassFeaturePage';
import { BackgroundCreatorPage } from './views/pages/homebrew/BackgroundCreatorPage';
import { BackgroundOverviewPage } from './views/pages/homebrew/BackgroundOverviewPage';
import { ClassCreatorPage } from './views/pages/homebrew/ClassCreatorPage';
import { ClassOverviewPage } from './views/pages/homebrew/ClassOverviewPage';
import { FeatCreatorPage } from './views/pages/homebrew/FeatCreatorPage';
import { FeatOverviewPage } from './views/pages/homebrew/FeatOverviewPage';
import { HomebrewDetailPage } from './views/pages/homebrew/HomebrewDetailPage';
import { HomebrewHubPage } from './views/pages/homebrew/HomebrewHubPage';
import { ItemCreatorPage } from './views/pages/homebrew/ItemCreatorPage';
import { ItemOverviewPage } from './views/pages/homebrew/ItemOverviewPage';
import { MyHomebrewPage } from './views/pages/homebrew/MyHomebrewPage';
import { SpeciesCreatorPage } from './views/pages/homebrew/SpeciesCreatorPage';
import { SpeciesOverviewPage } from './views/pages/homebrew/SpeciesOverviewPage';
import { SubclassCreatorPage } from './views/pages/homebrew/SubclassCreatorPage';
import { SubclassOverviewPage } from './views/pages/homebrew/SubclassOverviewPage';
import { RulesPage } from './views/pages/rules/RulesPage';
import { CampaignAttendancePage } from './views/pages/campaigns/CampaignAttendancePage';
import { CampaignDetailPage } from './views/pages/campaigns/CampaignDetailPage';
import { CampaignFormPage } from './views/pages/campaigns/CampaignFormPage';
import { CampaignInviteJoinPage } from './views/pages/campaigns/CampaignInviteJoinPage';
import { MyCampaignsPage } from './views/pages/campaigns/MyCampaignsPage';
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
  const { vm: campaignVm, state: campaignState } = useCampaignViewModel();
  const pendingCampaignIdRef = useRef<string | null>(null);
  const { vm: homebrewVm, state: homebrewState } = useHomebrewViewModel();
  const { vm: speciesCreatorVm, state: speciesCreatorState } = useSpeciesCreatorViewModel();
  const { vm: classCreatorVm, state: classCreatorState } = useClassCreatorViewModel();
  const { vm: subclassCreatorVm, state: subclassCreatorState } = useSubclassCreatorViewModel();
  const { vm: backgroundCreatorVm, state: backgroundCreatorState } =
    useBackgroundCreatorViewModel();
  const { vm: itemCreatorVm, state: itemCreatorState } = useItemCreatorViewModel();
  const { vm: featCreatorVm, state: featCreatorState } = useFeatCreatorViewModel();
  const handleLoadHomebrew = useCallback(() => {
    void homebrewVm.loadHomebrew();
  }, [homebrewVm]);
  const handleStartNewSpeciesTrait = useCallback(() => {
    speciesCreatorVm.startNewTrait();
  }, [speciesCreatorVm]);
  const handleStartEditSpeciesTrait = useCallback(
    (traitId: string) => {
      speciesCreatorVm.startEditTrait(traitId);
    },
    [speciesCreatorVm],
  );
  const handleStartNewClassFeature = useCallback(() => {
    classCreatorVm.startNewFeature();
  }, [classCreatorVm]);
  const handleStartEditClassFeature = useCallback(
    (featureId: string) => {
      classCreatorVm.startEditFeature(featureId);
    },
    [classCreatorVm],
  );
  const handleStartNewSubclassFeature = useCallback(
    (defaultLevel?: number) => {
      subclassCreatorVm.startNewFeature(defaultLevel);
    },
    [subclassCreatorVm],
  );
  const handleStartEditSubclassFeature = useCallback(
    (featureId: string) => {
      subclassCreatorVm.startEditFeature(featureId);
    },
    [subclassCreatorVm],
  );
  const handleStartNewBackgroundFeature = useCallback(() => {
    backgroundCreatorVm.startNewFeature();
  }, [backgroundCreatorVm]);
  const handleStartEditBackgroundFeature = useCallback(
    (featureId: string) => {
      backgroundCreatorVm.startEditFeature(featureId);
    },
    [backgroundCreatorVm],
  );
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

  const handleToggleHomebrewSpecies = useCallback(
    (enabled: boolean) => {
      void builderVm.setIncludeHomebrewSpecies(enabled);
    },
    [builderVm],
  );

  const handleToggleHomebrewClasses = useCallback(
    (enabled: boolean) => {
      void builderVm.setIncludeHomebrewClasses(enabled);
    },
    [builderVm],
  );

  const handleSignOut = useCallback(() => {
    void authVm.logout().finally(() => {
      rosterVm.reset();
      sheetVm.reset();
      builderVm.clearEditingCharacter();
      builderVm.clearHomebrewOptions();
      homebrewVm.reset();
      speciesCreatorVm.reset();
      classCreatorVm.reset();
      subclassCreatorVm.reset();
      backgroundCreatorVm.reset();
      itemCreatorVm.reset();
      featCreatorVm.reset();
    });
  }, [
    authVm,
    rosterVm,
    sheetVm,
    builderVm,
    homebrewVm,
    speciesCreatorVm,
    classCreatorVm,
    subclassCreatorVm,
    backgroundCreatorVm,
    itemCreatorVm,
    featCreatorVm,
  ]);

  const handleGetHomebrewById = useCallback((id: string) => homebrewVm.getById(id), [homebrewVm]);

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
    builderVm.clearHomebrewOptions();
    homebrewVm.reset();
    speciesCreatorVm.reset();
    classCreatorVm.reset();
    subclassCreatorVm.reset();
    backgroundCreatorVm.reset();
    itemCreatorVm.reset();
    featCreatorVm.reset();
    void authVm.revokeSessionForDeclinedCookies();
  }, [
    cookieVm,
    authVm,
    rosterVm,
    sheetVm,
    builderVm,
    homebrewVm,
    speciesCreatorVm,
    classCreatorVm,
    subclassCreatorVm,
    backgroundCreatorVm,
    itemCreatorVm,
    featCreatorVm,
  ]);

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
        homebrewVm.reset();
        speciesCreatorVm.reset();
        classCreatorVm.reset();
        subclassCreatorVm.reset();
        backgroundCreatorVm.reset();
        itemCreatorVm.reset();
        featCreatorVm.reset();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [
    cookieVm,
    authVm,
    rosterVm,
    sheetVm,
    builderVm,
    homebrewVm,
    speciesCreatorVm,
    classCreatorVm,
    subclassCreatorVm,
    backgroundCreatorVm,
    itemCreatorVm,
    featCreatorVm,
  ]);

  // Reload Homebrew Vault automatically once the user signs in (clears any logged-out notice)
  useEffect(() => {
    if (authState.user && location.pathname === '/homebrew') {
      void homebrewVm.loadHomebrew();
    }
  }, [authState.user, location.pathname, homebrewVm]);

  // Refresh private homebrew species/classes when navigating back to builder steps with toggle enabled
  useEffect(() => {
    if (!authState.user) return;
    if (location.pathname === '/builder/species' && builderVm.includeHomebrewSpecies) {
      void builderVm.loadHomebrewSpecies();
    } else if (location.pathname === '/builder/class' && builderVm.includeHomebrewClasses) {
      void builderVm.loadHomebrewClasses();
    }
  }, [authState.user, location.pathname, builderVm]);

  // Hydrate Homebrew creator ViewModels when opening ?edit=<id>, or clear edit mode at /homebrew/new
  useEffect(() => {
    if (location.pathname === '/homebrew/new') {
      speciesCreatorVm.clearEditing();
      classCreatorVm.clearEditing();
      subclassCreatorVm.clearEditing();
      backgroundCreatorVm.clearEditing();
      itemCreatorVm.clearEditing();
      featCreatorVm.clearEditing();
      return;
    }

    const editId = new URLSearchParams(location.search).get('edit');
    if (!editId) {
      return;
    }

    const match = /^\/homebrew\/new\/(species|class|subclass|background|item|feat)$/.exec(
      location.pathname,
    );
    if (!match) {
      return;
    }

    const targetType = match[1];
    let cancelled = false;
    void homebrewVm.getById(editId).then((entry) => {
      if (cancelled || !entry) {
        return;
      }
      switch (targetType) {
        case 'species':
          speciesCreatorVm.loadForEdit(entry);
          break;
        case 'class':
          classCreatorVm.loadForEdit(entry);
          break;
        case 'subclass':
          subclassCreatorVm.loadForEdit(entry);
          break;
        case 'background':
          backgroundCreatorVm.loadForEdit(entry);
          break;
        case 'item':
          itemCreatorVm.loadForEdit(entry);
          break;
        case 'feat':
          featCreatorVm.loadForEdit(entry);
          break;
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    location.pathname,
    location.search,
    homebrewVm,
    speciesCreatorVm,
    classCreatorVm,
    subclassCreatorVm,
    backgroundCreatorVm,
    itemCreatorVm,
    featCreatorVm,
  ]);

  const saveHomebrewWithAuthGuard = async <T,>(
    saveFn: () => Promise<T | null>,
    getError: () => string | null,
  ): Promise<T | null> => {
    const result = await saveFn();
    if (!result && /not authenticated|unauthorized|401/i.test(getError() ?? '')) {
      authVm.openModal('login');
    }
    return result;
  };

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
    void builderVm.finishAndOpenSheet(Boolean(authState.user)).then(async (result) => {
      if (result.status === 'requires_auth') {
        authVm.openModal('login');
      } else if (result.status === 'saved') {
        const targetCampaignId = pendingCampaignIdRef.current;
        pendingCampaignIdRef.current = null;
        if (targetCampaignId) {
          await campaignVm.assignCharacter(targetCampaignId, result.character.id);
          navigate(`/campaigns/${targetCampaignId}`);
          return;
        }
        navigate(`/characters/${result.character.id}`);
      }
    });
  };

  const handleStartNewCharacterForCampaign = useCallback(
    (campaignId: string) => {
      pendingCampaignIdRef.current = campaignId;
      builderVm.startOverFresh();
      navigate('/builder/species');
    },
    [builderVm, navigate],
  );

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
                speciesList={builderState.visibleSpeciesList}
                selectedSpeciesId={builderState.selectedSpeciesId}
                editingCharacterId={builderState.editingCharacterId}
                characterName={builderState.characterName}
                isAuthenticated={Boolean(authState.user)}
                includeHomebrew={builderState.includeHomebrewSpecies}
                homebrewCount={builderState.homebrewSpeciesCount}
                isLoadingHomebrew={builderState.isLoadingHomebrew}
                homebrewError={builderState.homebrewError}
                isLoading={builderState.isLoading}
                error={builderState.error}
                onSelectSpecies={(id) => builderVm.selectSpecies(id)}
                onToggleHomebrew={handleToggleHomebrewSpecies}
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
                speciesList={builderState.visibleSpeciesList}
                selectedSpecies={builderState.selectedSpecies}
                speciesChoices={builderState.speciesChoices}
                versatileFeatOptions={builderState.versatileFeatOptions}
                versatileSpellsByClass={builderState.versatileSpellsByClass}
                homebrewLanguageOptions={builderState.homebrewLanguageOptions}
                homebrewSubspeciesByParent={builderState.homebrewSubspeciesByParent}
                characterName={builderState.characterName}
                editingCharacterId={builderState.editingCharacterId}
                canContinue={builderState.canContinueFromSpecies}
                isLoading={builderState.isLoading}
                onSelectSpecies={(id) => builderVm.selectSpecies(id)}
                onSetChoice={(groupId, optionId) => builderVm.setSpeciesChoice(groupId, optionId)}
                onLoadVersatileSpells={(cls) => void builderVm.loadVersatileSpells(cls)}
                onSetCharacterName={(name) => builderVm.setCharacterName(name)}
              />
            }
          />
          <Route
            path="/builder/class"
            element={
              <ClassGridView
                classList={builderState.visibleClassList}
                selectedClassId={builderState.selectedClassId}
                characterName={builderState.characterName}
                editingCharacterId={builderState.editingCharacterId}
                isAuthenticated={Boolean(authState.user)}
                includeHomebrew={builderState.includeHomebrewClasses}
                homebrewCount={builderState.homebrewClassCount}
                isLoadingHomebrew={builderState.isLoadingHomebrew}
                homebrewError={builderState.homebrewError}
                isLoading={builderState.isLoading}
                error={builderState.error}
                onLoadClasses={handleLoadClasses}
                onSelectClass={(id) => builderVm.selectClass(id)}
                onToggleHomebrew={handleToggleHomebrewClasses}
                onSetCharacterName={(name) => builderVm.setCharacterName(name)}
              />
            }
          />
          <Route
            path="/builder/class/:classId"
            element={
              <ClassDetailView
                classList={builderState.visibleClassList}
                selectedClass={builderState.selectedClass}
                spellList={builderState.spellList}
                maxSpellSlotLevel={builderState.maxSpellSlotLevel}
                eligibleSpells={builderState.eligibleSpells}
                previewLevel={builderState.previewLevel}
                hpMode={builderState.hpMode}
                hpRolls={builderState.hpRolls}
                classChoices={builderState.classChoices}
                activeSubclass={builderState.activeSubclass}
                subclassUnlockLevel={builderState.subclassUnlockLevel}
                unlockedClassFeatures={builderState.unlockedClassFeatures}
                visibleClassChoiceGroups={builderState.visibleClassChoiceGroups}
                missingClassChoiceLabels={builderState.missingClassChoiceLabels}
                selectedSpellIds={builderState.selectedSpellIds}
                characterName={builderState.characterName}
                editingCharacterId={builderState.editingCharacterId}
                canContinue={builderState.canContinueFromClass}
                isLoading={builderState.isLoading}
                onLoadClasses={handleLoadClasses}
                onLoadSpells={handleLoadSpells}
                onSelectClass={(id) => builderVm.selectClass(id)}
                onSetLevel={(lv) => builderVm.setPreviewLevel(lv)}
                onSetHpMode={(mode) => builderVm.setHpMode(mode)}
                onSetHpRoll={(lv, val) => builderVm.setHpRollForLevel(lv, val)}
                onSetChoice={(groupId, optionId) => builderVm.setClassChoice(groupId, optionId)}
                onSetSubclass={(subclassId) => builderVm.setSubclass(subclassId)}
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
                abilityScores={builderState.abilityScores}
                derivedAbilities={builderState.derivedAbilities}
                pointsRemaining={builderState.pointsRemaining}
                standardArrayAssignedCount={builderState.standardArrayAssignedCount}
                standardArrayRemainingValues={builderState.standardArrayRemainingValues}
                canContinue={builderState.canContinueFromAbilities}
                selectedClass={builderState.selectedClass}
                selectedBackground={builderState.selectedBackground}
                characterName={builderState.characterName}
                editingCharacterId={builderState.editingCharacterId}
                onSetCharacterName={(name) => builderVm.setCharacterName(name)}
                onSetAbilityMode={(mode) => builderVm.setAbilityMode(mode)}
                onSetBaseScore={(ability, val) => builderVm.setAbilityBaseScore(ability, val)}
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
                classOptionALabel={builderState.classOptionALabel}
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
          <Route
            path="/homebrew"
            element={
              <MyHomebrewPage
                items={homebrewState.items}
                filteredItems={homebrewState.filteredItems}
                typeCounts={homebrewState.typeCounts}
                activeTypeFilter={homebrewState.activeTypeFilter}
                searchQuery={homebrewState.searchQuery}
                isLoading={homebrewState.isLoading}
                deletingId={homebrewState.deletingId}
                error={homebrewState.error}
                authRequired={homebrewState.authRequired}
                onLoadHomebrew={handleLoadHomebrew}
                onOpenSignIn={() => authVm.openModal('login')}
                onTypeFilterChange={(filter) => homebrewVm.setTypeFilter(filter)}
                onSearchChange={(query) => homebrewVm.setSearchQuery(query)}
                onDeleteHomebrew={(id) => homebrewVm.deleteHomebrew(id)}
              />
            }
          />
          <Route
            path="/homebrew/new"
            element={
              <HomebrewHubPage
                blueprints={homebrewState.blueprints}
                selectedCreationType={homebrewState.selectedCreationType}
                onSelectType={(type) => homebrewVm.selectCreationType(type)}
              />
            }
          />
          <Route
            path="/homebrew/new/species"
            element={
              <SpeciesCreatorPage
                draft={speciesCreatorState.draft}
                canContinueToOverview={speciesCreatorState.canContinueToOverview}
                onUpdateIdentity={(partial) => speciesCreatorVm.updateIdentity(partial)}
                onStartNewTrait={handleStartNewSpeciesTrait}
                onStartEditTrait={handleStartEditSpeciesTrait}
                onRemoveTrait={(id) => speciesCreatorVm.removeTrait(id)}
              />
            }
          />
          <Route
            path="/homebrew/new/species/traits/new"
            element={
              <AddSpeciesTraitPage
                traitDraft={speciesCreatorState.traitDraft}
                activeAttachmentModal={speciesCreatorState.activeAttachmentModal}
                editingAttachment={speciesCreatorState.editingAttachment}
                onStartNewTrait={handleStartNewSpeciesTrait}
                onStartEditTrait={handleStartEditSpeciesTrait}
                onUpdateTraitDraft={(partial) => speciesCreatorVm.updateTraitDraft(partial)}
                onOpenAttachmentModal={(cat) => speciesCreatorVm.openAttachmentModal(cat)}
                onOpenEditAttachmentModal={(cat, id) =>
                  speciesCreatorVm.openEditAttachmentModal(cat, id)
                }
                onCloseAttachmentModal={() => speciesCreatorVm.closeAttachmentModal()}
                onAddAttachment={(cat, label, detail, lv, actions, modCfg, spellCfg, creatureCfg) =>
                  speciesCreatorVm.addAttachmentToDraft(
                    cat,
                    label,
                    detail,
                    lv,
                    actions,
                    modCfg,
                    spellCfg,
                    creatureCfg,
                  )
                }
                onUpdateAttachment={(
                  cat,
                  id,
                  label,
                  detail,
                  lv,
                  actions,
                  modCfg,
                  spellCfg,
                  creatureCfg,
                ) =>
                  speciesCreatorVm.updateAttachmentInDraft(
                    cat,
                    id,
                    label,
                    detail,
                    lv,
                    actions,
                    modCfg,
                    spellCfg,
                    creatureCfg,
                  )
                }
                onRemoveAttachment={(cat, id) =>
                  speciesCreatorVm.removeAttachmentFromDraft(cat, id)
                }
                onSaveTrait={() => speciesCreatorVm.saveTraitDraft()}
              />
            }
          />
          <Route
            path="/homebrew/new/species/traits/:traitId"
            element={
              <AddSpeciesTraitPage
                traitDraft={speciesCreatorState.traitDraft}
                activeAttachmentModal={speciesCreatorState.activeAttachmentModal}
                editingAttachment={speciesCreatorState.editingAttachment}
                onStartNewTrait={handleStartNewSpeciesTrait}
                onStartEditTrait={handleStartEditSpeciesTrait}
                onUpdateTraitDraft={(partial) => speciesCreatorVm.updateTraitDraft(partial)}
                onOpenAttachmentModal={(cat) => speciesCreatorVm.openAttachmentModal(cat)}
                onOpenEditAttachmentModal={(cat, id) =>
                  speciesCreatorVm.openEditAttachmentModal(cat, id)
                }
                onCloseAttachmentModal={() => speciesCreatorVm.closeAttachmentModal()}
                onAddAttachment={(cat, label, detail, lv, actions, modCfg, spellCfg, creatureCfg) =>
                  speciesCreatorVm.addAttachmentToDraft(
                    cat,
                    label,
                    detail,
                    lv,
                    actions,
                    modCfg,
                    spellCfg,
                    creatureCfg,
                  )
                }
                onUpdateAttachment={(
                  cat,
                  id,
                  label,
                  detail,
                  lv,
                  actions,
                  modCfg,
                  spellCfg,
                  creatureCfg,
                ) =>
                  speciesCreatorVm.updateAttachmentInDraft(
                    cat,
                    id,
                    label,
                    detail,
                    lv,
                    actions,
                    modCfg,
                    spellCfg,
                    creatureCfg,
                  )
                }
                onRemoveAttachment={(cat, id) =>
                  speciesCreatorVm.removeAttachmentFromDraft(cat, id)
                }
                onSaveTrait={() => speciesCreatorVm.saveTraitDraft()}
              />
            }
          />
          <Route
            path="/homebrew/new/species/overview"
            element={
              <SpeciesOverviewPage
                draft={speciesCreatorState.draft}
                isSaving={speciesCreatorState.isSaving}
                error={speciesCreatorState.error}
                onSaveSpecies={() =>
                  saveHomebrewWithAuthGuard(
                    () => speciesCreatorVm.saveSpecies(),
                    () => speciesCreatorVm.error,
                  )
                }
                onResetDraft={() => speciesCreatorVm.reset()}
              />
            }
          />
          <Route
            path="/homebrew/new/class"
            element={
              <ClassCreatorPage
                draft={classCreatorState.draft}
                canContinueToOverview={classCreatorState.canContinueToOverview}
                isLevelScalingModalOpen={classCreatorState.isLevelScalingModalOpen}
                onUpdateIdentity={(partial) => classCreatorVm.updateIdentity(partial)}
                onStartNewFeature={handleStartNewClassFeature}
                onStartEditFeature={handleStartEditClassFeature}
                onRemoveFeature={(id) => classCreatorVm.removeFeature(id)}
                onOpenLevelScalingModal={() => classCreatorVm.openLevelScalingModal()}
                onCloseLevelScalingModal={() => classCreatorVm.closeLevelScalingModal()}
                onSaveLevelScaling={(scaling) => classCreatorVm.saveLevelScaling(scaling)}
                onSetUsePresetTemplate={(use) => classCreatorVm.setUsePresetTemplate(use)}
                onApplyPresetTemplate={(name) => classCreatorVm.applyPresetTemplate(name)}
              />
            }
          />
          <Route
            path="/homebrew/new/class/features/new"
            element={
              <AddClassFeaturePage
                featureDraft={classCreatorState.featureDraft}
                activeAttachmentModal={classCreatorState.activeAttachmentModal}
                editingAttachment={classCreatorState.editingAttachment}
                onStartNewFeature={handleStartNewClassFeature}
                onStartEditFeature={handleStartEditClassFeature}
                onUpdateFeatureDraft={(partial) => classCreatorVm.updateFeatureDraft(partial)}
                onOpenAttachmentModal={(cat) => classCreatorVm.openAttachmentModal(cat)}
                onOpenEditAttachmentModal={(cat, id) =>
                  classCreatorVm.openEditAttachmentModal(cat, id)
                }
                onCloseAttachmentModal={() => classCreatorVm.closeAttachmentModal()}
                onAddAttachment={(cat, label, detail, lv, actions, modCfg, spellCfg, creatureCfg) =>
                  classCreatorVm.addAttachmentToDraft(
                    cat,
                    label,
                    detail,
                    lv,
                    actions,
                    modCfg,
                    spellCfg,
                    creatureCfg,
                  )
                }
                onUpdateAttachment={(
                  cat,
                  id,
                  label,
                  detail,
                  lv,
                  actions,
                  modCfg,
                  spellCfg,
                  creatureCfg,
                ) =>
                  classCreatorVm.updateAttachmentInDraft(
                    cat,
                    id,
                    label,
                    detail,
                    lv,
                    actions,
                    modCfg,
                    spellCfg,
                    creatureCfg,
                  )
                }
                onRemoveAttachment={(cat, id) => classCreatorVm.removeAttachmentFromDraft(cat, id)}
                onSaveFeature={() => classCreatorVm.saveFeatureDraft()}
              />
            }
          />
          <Route
            path="/homebrew/new/class/features/:featureId"
            element={
              <AddClassFeaturePage
                featureDraft={classCreatorState.featureDraft}
                activeAttachmentModal={classCreatorState.activeAttachmentModal}
                editingAttachment={classCreatorState.editingAttachment}
                onStartNewFeature={handleStartNewClassFeature}
                onStartEditFeature={handleStartEditClassFeature}
                onUpdateFeatureDraft={(partial) => classCreatorVm.updateFeatureDraft(partial)}
                onOpenAttachmentModal={(cat) => classCreatorVm.openAttachmentModal(cat)}
                onOpenEditAttachmentModal={(cat, id) =>
                  classCreatorVm.openEditAttachmentModal(cat, id)
                }
                onCloseAttachmentModal={() => classCreatorVm.closeAttachmentModal()}
                onAddAttachment={(cat, label, detail, lv, actions, modCfg, spellCfg, creatureCfg) =>
                  classCreatorVm.addAttachmentToDraft(
                    cat,
                    label,
                    detail,
                    lv,
                    actions,
                    modCfg,
                    spellCfg,
                    creatureCfg,
                  )
                }
                onUpdateAttachment={(
                  cat,
                  id,
                  label,
                  detail,
                  lv,
                  actions,
                  modCfg,
                  spellCfg,
                  creatureCfg,
                ) =>
                  classCreatorVm.updateAttachmentInDraft(
                    cat,
                    id,
                    label,
                    detail,
                    lv,
                    actions,
                    modCfg,
                    spellCfg,
                    creatureCfg,
                  )
                }
                onRemoveAttachment={(cat, id) => classCreatorVm.removeAttachmentFromDraft(cat, id)}
                onSaveFeature={() => classCreatorVm.saveFeatureDraft()}
              />
            }
          />
          <Route
            path="/homebrew/new/class/overview"
            element={
              <ClassOverviewPage
                draft={classCreatorState.draft}
                progressionTable={classCreatorVm.getProgressionTable()}
                isSaving={classCreatorState.isSaving}
                error={classCreatorState.error}
                onSaveClass={() =>
                  saveHomebrewWithAuthGuard(
                    () => classCreatorVm.saveClass(),
                    () => classCreatorVm.error,
                  )
                }
                onResetDraft={() => classCreatorVm.reset()}
              />
            }
          />
          <Route
            path="/homebrew/new/subclass"
            element={
              <SubclassCreatorPage
                draft={subclassCreatorState.draft}
                levelGaps={subclassCreatorState.levelGaps}
                canContinueToOverview={subclassCreatorState.canContinueToOverview}
                onUpdateIdentity={(partial) => subclassCreatorVm.updateIdentity(partial)}
                onCopyFromTemplate={(name) => subclassCreatorVm.copyFromSubclassTemplate(name)}
                onStartNewFeature={handleStartNewSubclassFeature}
                onStartEditFeature={handleStartEditSubclassFeature}
                onRemoveFeature={(id) => subclassCreatorVm.removeFeature(id)}
              />
            }
          />
          <Route
            path="/homebrew/new/subclass/features/new"
            element={
              <AddSubclassFeaturePage
                featureDraft={subclassCreatorState.featureDraft}
                activeAttachmentModal={subclassCreatorState.activeAttachmentModal}
                editingAttachment={subclassCreatorState.editingAttachment}
                onStartNewFeature={handleStartNewSubclassFeature}
                onStartEditFeature={handleStartEditSubclassFeature}
                onUpdateFeatureDraft={(partial) => subclassCreatorVm.updateFeatureDraft(partial)}
                onOpenAttachmentModal={(cat) => subclassCreatorVm.openAttachmentModal(cat)}
                onOpenEditAttachmentModal={(cat, id) =>
                  subclassCreatorVm.openEditAttachmentModal(cat, id)
                }
                onCloseAttachmentModal={() => subclassCreatorVm.closeAttachmentModal()}
                onAddAttachment={(cat, label, detail, lv, actions, modCfg, spellCfg, creatureCfg) =>
                  subclassCreatorVm.addAttachmentToDraft(
                    cat,
                    label,
                    detail,
                    lv,
                    actions,
                    modCfg,
                    spellCfg,
                    creatureCfg,
                  )
                }
                onUpdateAttachment={(
                  cat,
                  id,
                  label,
                  detail,
                  lv,
                  actions,
                  modCfg,
                  spellCfg,
                  creatureCfg,
                ) =>
                  subclassCreatorVm.updateAttachmentInDraft(
                    cat,
                    id,
                    label,
                    detail,
                    lv,
                    actions,
                    modCfg,
                    spellCfg,
                    creatureCfg,
                  )
                }
                onRemoveAttachment={(cat, id) =>
                  subclassCreatorVm.removeAttachmentFromDraft(cat, id)
                }
                onSaveFeature={() => subclassCreatorVm.saveFeatureDraft()}
              />
            }
          />
          <Route
            path="/homebrew/new/subclass/features/:featureId"
            element={
              <AddSubclassFeaturePage
                featureDraft={subclassCreatorState.featureDraft}
                activeAttachmentModal={subclassCreatorState.activeAttachmentModal}
                editingAttachment={subclassCreatorState.editingAttachment}
                onStartNewFeature={handleStartNewSubclassFeature}
                onStartEditFeature={handleStartEditSubclassFeature}
                onUpdateFeatureDraft={(partial) => subclassCreatorVm.updateFeatureDraft(partial)}
                onOpenAttachmentModal={(cat) => subclassCreatorVm.openAttachmentModal(cat)}
                onOpenEditAttachmentModal={(cat, id) =>
                  subclassCreatorVm.openEditAttachmentModal(cat, id)
                }
                onCloseAttachmentModal={() => subclassCreatorVm.closeAttachmentModal()}
                onAddAttachment={(cat, label, detail, lv, actions, modCfg, spellCfg, creatureCfg) =>
                  subclassCreatorVm.addAttachmentToDraft(
                    cat,
                    label,
                    detail,
                    lv,
                    actions,
                    modCfg,
                    spellCfg,
                    creatureCfg,
                  )
                }
                onUpdateAttachment={(
                  cat,
                  id,
                  label,
                  detail,
                  lv,
                  actions,
                  modCfg,
                  spellCfg,
                  creatureCfg,
                ) =>
                  subclassCreatorVm.updateAttachmentInDraft(
                    cat,
                    id,
                    label,
                    detail,
                    lv,
                    actions,
                    modCfg,
                    spellCfg,
                    creatureCfg,
                  )
                }
                onRemoveAttachment={(cat, id) =>
                  subclassCreatorVm.removeAttachmentFromDraft(cat, id)
                }
                onSaveFeature={() => subclassCreatorVm.saveFeatureDraft()}
              />
            }
          />
          <Route
            path="/homebrew/new/subclass/overview"
            element={
              <SubclassOverviewPage
                draft={subclassCreatorState.draft}
                levelGaps={subclassCreatorState.levelGaps}
                isSaving={subclassCreatorState.isSaving}
                error={subclassCreatorState.error}
                onSaveSubclass={() =>
                  saveHomebrewWithAuthGuard(
                    () => subclassCreatorVm.saveSubclass(),
                    () => subclassCreatorVm.error,
                  )
                }
                onResetDraft={() => subclassCreatorVm.reset()}
              />
            }
          />
          <Route
            path="/homebrew/new/background"
            element={
              <BackgroundCreatorPage
                draft={backgroundCreatorState.draft}
                canContinueToOverview={backgroundCreatorState.canContinueToOverview}
                onUpdateIdentity={(partial) => backgroundCreatorVm.updateIdentity(partial)}
                onAddAbilityBonus={(ability) => backgroundCreatorVm.addAbilityBonus(ability)}
                onRemoveAbilityBonus={(ability) => backgroundCreatorVm.removeAbilityBonus(ability)}
                onAddSkill={(skill) => backgroundCreatorVm.addSkill(skill)}
                onRemoveSkill={(skill) => backgroundCreatorVm.removeSkill(skill)}
                onStartNewFeature={handleStartNewBackgroundFeature}
                onStartEditFeature={handleStartEditBackgroundFeature}
                onRemoveFeature={(id) => backgroundCreatorVm.removeFeature(id)}
              />
            }
          />
          <Route
            path="/homebrew/new/background/features/new"
            element={
              <AddBackgroundFeaturePage
                featureDraft={backgroundCreatorState.featureDraft}
                activeAttachmentModal={backgroundCreatorState.activeAttachmentModal}
                editingAttachment={backgroundCreatorState.editingAttachment}
                onStartNewFeature={handleStartNewBackgroundFeature}
                onStartEditFeature={handleStartEditBackgroundFeature}
                onUpdateFeatureDraft={(partial) => backgroundCreatorVm.updateFeatureDraft(partial)}
                onOpenAttachmentModal={(cat) => backgroundCreatorVm.openAttachmentModal(cat)}
                onOpenEditAttachmentModal={(cat, id) =>
                  backgroundCreatorVm.openEditAttachmentModal(cat, id)
                }
                onCloseAttachmentModal={() => backgroundCreatorVm.closeAttachmentModal()}
                onAddAttachment={(cat, label, detail, actions, modCfg, spellCfg) =>
                  backgroundCreatorVm.addAttachmentToDraft(
                    cat,
                    label,
                    detail,
                    actions,
                    modCfg,
                    spellCfg,
                  )
                }
                onUpdateAttachment={(cat, id, label, detail, actions, modCfg, spellCfg) =>
                  backgroundCreatorVm.updateAttachmentInDraft(
                    cat,
                    id,
                    label,
                    detail,
                    actions,
                    modCfg,
                    spellCfg,
                  )
                }
                onRemoveAttachment={(cat, id) =>
                  backgroundCreatorVm.removeAttachmentFromDraft(cat, id)
                }
                onSaveFeature={() => backgroundCreatorVm.saveFeatureDraft()}
              />
            }
          />
          <Route
            path="/homebrew/new/background/features/:featureId"
            element={
              <AddBackgroundFeaturePage
                featureDraft={backgroundCreatorState.featureDraft}
                activeAttachmentModal={backgroundCreatorState.activeAttachmentModal}
                editingAttachment={backgroundCreatorState.editingAttachment}
                onStartNewFeature={handleStartNewBackgroundFeature}
                onStartEditFeature={handleStartEditBackgroundFeature}
                onUpdateFeatureDraft={(partial) => backgroundCreatorVm.updateFeatureDraft(partial)}
                onOpenAttachmentModal={(cat) => backgroundCreatorVm.openAttachmentModal(cat)}
                onOpenEditAttachmentModal={(cat, id) =>
                  backgroundCreatorVm.openEditAttachmentModal(cat, id)
                }
                onCloseAttachmentModal={() => backgroundCreatorVm.closeAttachmentModal()}
                onAddAttachment={(cat, label, detail, actions, modCfg, spellCfg) =>
                  backgroundCreatorVm.addAttachmentToDraft(
                    cat,
                    label,
                    detail,
                    actions,
                    modCfg,
                    spellCfg,
                  )
                }
                onUpdateAttachment={(cat, id, label, detail, actions, modCfg, spellCfg) =>
                  backgroundCreatorVm.updateAttachmentInDraft(
                    cat,
                    id,
                    label,
                    detail,
                    actions,
                    modCfg,
                    spellCfg,
                  )
                }
                onRemoveAttachment={(cat, id) =>
                  backgroundCreatorVm.removeAttachmentFromDraft(cat, id)
                }
                onSaveFeature={() => backgroundCreatorVm.saveFeatureDraft()}
              />
            }
          />
          <Route
            path="/homebrew/new/background/overview"
            element={
              <BackgroundOverviewPage
                draft={backgroundCreatorState.draft}
                isSaving={backgroundCreatorState.isSaving}
                error={backgroundCreatorState.error}
                onSaveBackground={() =>
                  saveHomebrewWithAuthGuard(
                    () => backgroundCreatorVm.saveBackground(),
                    () => backgroundCreatorVm.error,
                  )
                }
                onResetDraft={() => backgroundCreatorVm.reset()}
              />
            }
          />
          <Route
            path="/homebrew/new/item"
            element={
              <ItemCreatorPage
                draft={itemCreatorState.draft}
                activeAttachmentModal={itemCreatorState.activeAttachmentModal}
                editingAttachment={itemCreatorState.editingAttachment}
                canContinueToOverview={itemCreatorState.canContinueToOverview}
                onUpdateIdentity={(partial) => itemCreatorVm.updateIdentity(partial)}
                onOpenAttachmentModal={(cat) => itemCreatorVm.openAttachmentModal(cat)}
                onOpenEditAttachmentModal={(cat, id) =>
                  itemCreatorVm.openEditAttachmentModal(cat, id)
                }
                onCloseAttachmentModal={() => itemCreatorVm.closeAttachmentModal()}
                onAddAttachment={(cat, label, detail, lv, actions, modCfg, spellCfg) =>
                  itemCreatorVm.addAttachment(cat, label, detail, lv, actions, modCfg, spellCfg)
                }
                onUpdateAttachment={(cat, id, label, detail, lv, actions, modCfg, spellCfg) =>
                  itemCreatorVm.updateAttachment(
                    cat,
                    id,
                    label,
                    detail,
                    lv,
                    actions,
                    modCfg,
                    spellCfg,
                  )
                }
                onRemoveAttachment={(cat, id) => itemCreatorVm.removeAttachment(cat, id)}
              />
            }
          />
          <Route
            path="/homebrew/new/item/overview"
            element={
              <ItemOverviewPage
                draft={itemCreatorState.draft}
                isSaving={itemCreatorState.isSaving}
                error={itemCreatorState.error}
                onSaveItem={() =>
                  saveHomebrewWithAuthGuard(
                    () => itemCreatorVm.saveItem(),
                    () => itemCreatorVm.error,
                  )
                }
                onResetDraft={() => itemCreatorVm.reset()}
              />
            }
          />
          <Route
            path="/homebrew/new/feat"
            element={
              <FeatCreatorPage
                draft={featCreatorState.draft}
                activeAttachmentModal={featCreatorState.activeAttachmentModal}
                editingAttachment={featCreatorState.editingAttachment}
                canContinueToOverview={featCreatorState.canContinueToOverview}
                onUpdateIdentity={(partial) => featCreatorVm.updateIdentity(partial)}
                onOpenAttachmentModal={(cat) => featCreatorVm.openAttachmentModal(cat)}
                onOpenEditAttachmentModal={(cat, id) =>
                  featCreatorVm.openEditAttachmentModal(cat, id)
                }
                onCloseAttachmentModal={() => featCreatorVm.closeAttachmentModal()}
                onAddAttachment={(cat, label, detail, lv, actions, modCfg, spellCfg, creatureCfg) =>
                  featCreatorVm.addAttachment(
                    cat,
                    label,
                    detail,
                    lv,
                    actions,
                    modCfg,
                    spellCfg,
                    creatureCfg,
                  )
                }
                onUpdateAttachment={(
                  cat,
                  id,
                  label,
                  detail,
                  lv,
                  actions,
                  modCfg,
                  spellCfg,
                  creatureCfg,
                ) =>
                  featCreatorVm.updateAttachment(
                    cat,
                    id,
                    label,
                    detail,
                    lv,
                    actions,
                    modCfg,
                    spellCfg,
                    creatureCfg,
                  )
                }
                onRemoveAttachment={(cat, id) => featCreatorVm.removeAttachment(cat, id)}
              />
            }
          />
          <Route
            path="/homebrew/new/feat/overview"
            element={
              <FeatOverviewPage
                draft={featCreatorState.draft}
                isSaving={featCreatorState.isSaving}
                error={featCreatorState.error}
                onSaveFeat={() =>
                  saveHomebrewWithAuthGuard(
                    () => featCreatorVm.saveFeat(),
                    () => featCreatorVm.getSnapshot().error,
                  )
                }
                onResetDraft={() => featCreatorVm.reset()}
              />
            }
          />
          <Route
            path="/homebrew/new/:type"
            element={<PlaceholderRoute title="Homebrew Creator" />}
          />
          <Route
            path="/homebrew/:id"
            element={
              <HomebrewDetailPage
                onGetById={handleGetHomebrewById}
                onDelete={(id) => homebrewVm.deleteHomebrew(id)}
              />
            }
          />
          <Route path="/homebrew/*" element={<PlaceholderRoute title="Homebrew Forge" />} />
          <Route
            path="/campaigns"
            element={
              <MyCampaignsPage
                user={authState.user}
                authLoading={authState.isLoading}
                vm={campaignVm}
                state={campaignState}
                onOpenSignIn={() => authVm.openModal('login')}
              />
            }
          />
          <Route
            path="/campaigns/new"
            element={
              <CampaignFormPage
                mode="create"
                user={authState.user}
                vm={campaignVm}
                state={campaignState}
                onOpenSignIn={() => authVm.openModal('login')}
              />
            }
          />
          <Route
            path="/campaigns/join/:code"
            element={
              <CampaignInviteJoinPage
                user={authState.user}
                vm={campaignVm}
                state={campaignState}
                onOpenSignIn={() => authVm.openModal('login')}
              />
            }
          />
          <Route
            path="/campaigns/:id/edit"
            element={
              <CampaignFormPage
                mode="edit"
                user={authState.user}
                vm={campaignVm}
                state={campaignState}
                onOpenSignIn={() => authVm.openModal('login')}
              />
            }
          />
          <Route
            path="/campaigns/:id/attendance"
            element={
              <CampaignAttendancePage
                user={authState.user}
                vm={campaignVm}
                state={campaignState}
                onOpenSignIn={() => authVm.openModal('login')}
              />
            }
          />
          <Route
            path="/campaigns/:id"
            element={
              <CampaignDetailPage
                user={authState.user}
                vm={campaignVm}
                state={campaignState}
                onOpenSignIn={() => authVm.openModal('login')}
                onStartNewCharacterForCampaign={handleStartNewCharacterForCampaign}
              />
            }
          />
          <Route path="/rules" element={<RulesPage rulesVm={rulesVm} rulesState={rulesState} />} />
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
