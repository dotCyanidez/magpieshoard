import { useCallback } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { useAuthViewModel } from './viewmodels/authViewModel';
import { useBackgroundCreatorViewModel } from './viewmodels/backgroundCreatorViewModel';
import { useBuilderViewModel } from './viewmodels/builderViewModel';
import { useClassCreatorViewModel } from './viewmodels/classCreatorViewModel';
import { useFeatCreatorViewModel } from './viewmodels/featCreatorViewModel';
import { useHomebrewViewModel } from './viewmodels/homebrewViewModel';
import { useItemCreatorViewModel } from './viewmodels/itemCreatorViewModel';
import { useSpeciesCreatorViewModel } from './viewmodels/speciesCreatorViewModel';
import { useSubclassCreatorViewModel } from './viewmodels/subclassCreatorViewModel';
import { Footer } from './views/components/Footer';
import { GlobalNav } from './views/components/GlobalNav';
import { AuthModal } from './views/modals/AuthModal';
import { HomePage } from './views/pages/HomePage';
import { BackgroundView } from './views/pages/builder/BackgroundView';
import { ClassDetailView } from './views/pages/builder/ClassDetailView';
import { ClassGridView } from './views/pages/builder/ClassGridView';
import { SpeciesDetailView } from './views/pages/builder/SpeciesDetailView';
import { SpeciesGridView } from './views/pages/builder/SpeciesGridView';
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
import { HomebrewHubPage } from './views/pages/homebrew/HomebrewHubPage';
import { ItemCreatorPage } from './views/pages/homebrew/ItemCreatorPage';
import { ItemOverviewPage } from './views/pages/homebrew/ItemOverviewPage';
import { MyHomebrewPage } from './views/pages/homebrew/MyHomebrewPage';
import { SpeciesCreatorPage } from './views/pages/homebrew/SpeciesCreatorPage';
import { SpeciesOverviewPage } from './views/pages/homebrew/SpeciesOverviewPage';
import { SubclassCreatorPage } from './views/pages/homebrew/SubclassCreatorPage';
import { SubclassOverviewPage } from './views/pages/homebrew/SubclassOverviewPage';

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

export function App() {
  const { vm: authVm, state: authState } = useAuthViewModel();
  const { vm: builderVm, state: builderState } = useBuilderViewModel();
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

  return (
    <BrowserRouter>
      <GlobalNav
        user={authState.user}
        onOpenSignIn={() => authVm.openModal('login')}
        onSignOut={() => void authVm.logout()}
      />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/builder/species"
          element={
            <SpeciesGridView
              speciesList={builderState.speciesList}
              selectedSpeciesId={builderState.selectedSpeciesId}
              isLoading={builderState.isLoading}
              error={builderState.error}
              onSelectSpecies={(id) => builderVm.selectSpecies(id)}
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
              canContinue={builderState.canContinueFromSpecies}
              isLoading={builderState.isLoading}
              onSelectSpecies={(id) => builderVm.selectSpecies(id)}
              onSetChoice={(groupId, optionId) => builderVm.setSpeciesChoice(groupId, optionId)}
            />
          }
        />
        <Route
          path="/builder/class"
          element={
            <ClassGridView
              classList={builderState.classList}
              selectedClassId={builderState.selectedClassId}
              isLoading={builderState.isLoading}
              error={builderState.error}
              onLoadClasses={() => void builderVm.loadClasses()}
              onSelectClass={(id) => builderVm.selectClass(id)}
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
              canContinue={builderState.canContinueFromClass}
              isLoading={builderState.isLoading}
              onLoadClasses={() => void builderVm.loadClasses()}
              onLoadSpells={(id) => void builderVm.loadSpells(id)}
              onSelectClass={(id) => builderVm.selectClass(id)}
              onSetLevel={(lv) => builderVm.setPreviewLevel(lv)}
              onSetChoice={(groupId, optionId) => builderVm.setClassChoice(groupId, optionId)}
              onToggleSpell={(spellId) => builderVm.toggleSpell(spellId)}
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
              story={builderState.story}
              canContinue={builderState.canContinueFromBackground}
              isLoading={builderState.isLoading}
              onLoadBackgrounds={() => void builderVm.loadBackgrounds()}
              onSelectBackground={(id) => builderVm.selectBackground(id)}
              onSetChoice={(groupId, optionId) => builderVm.setBackgroundChoice(groupId, optionId)}
              onSetCharacterName={(name) => builderVm.setCharacterName(name)}
              onSetUseAlignment={(use) => builderVm.setUseAlignment(use)}
              onSetAlignment={(alignment) => builderVm.setAlignment(alignment)}
              onUpdateAppearance={(fields) => builderVm.updateAppearance(fields)}
              onSetBackstory={(backstory) => builderVm.setBackstory(backstory)}
            />
          }
        />
        <Route path="/builder/*" element={<PlaceholderRoute title="Character Creator" />} />
        <Route path="/characters/*" element={<PlaceholderRoute title="My Characters" />} />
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
              onLoadHomebrew={handleLoadHomebrew}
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
              onSaveSpecies={() => speciesCreatorVm.saveSpecies()}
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
              onRemoveAttachment={(cat, id) =>
                classCreatorVm.removeAttachmentFromDraft(cat, id)
              }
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
              onRemoveAttachment={(cat, id) =>
                classCreatorVm.removeAttachmentFromDraft(cat, id)
              }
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
              onSaveClass={() => classCreatorVm.saveClass()}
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
              onStartNewFeature={() => handleStartNewSubclassFeature()}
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
              onStartNewFeature={() => handleStartNewSubclassFeature()}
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
              onSaveSubclass={() => subclassCreatorVm.saveSubclass()}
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
              onSaveBackground={() => backgroundCreatorVm.saveBackground()}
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
              onSaveItem={() => itemCreatorVm.saveItem()}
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
              onSaveFeat={() => featCreatorVm.saveFeat()}
              onResetDraft={() => featCreatorVm.reset()}
            />
          }
        />
        <Route
          path="/homebrew/new/:type"
          element={<PlaceholderRoute title="Homebrew Creator" />}
        />
        <Route path="/homebrew/*" element={<PlaceholderRoute title="Homebrew Forge" />} />
      </Routes>
      <Footer />
      <AuthModal
        state={authState}
        googleOAuthUrl={authVm.getGoogleOAuthUrl('/characters')}
        onClose={() => authVm.closeModal()}
        onModeChange={(mode) => authVm.setMode(mode)}
        onLogin={(email, password) => authVm.login(email, password)}
        onRegister={(email, password, displayName) => authVm.register(email, password, displayName)}
      />
    </BrowserRouter>
  );
}
