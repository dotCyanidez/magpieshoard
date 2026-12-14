import { useCallback } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { useAuthViewModel } from './viewmodels/authViewModel';
import { useBuilderViewModel } from './viewmodels/builderViewModel';
import { useHomebrewViewModel } from './viewmodels/homebrewViewModel';
import { useSpeciesCreatorViewModel } from './viewmodels/speciesCreatorViewModel';
import { Footer } from './views/components/Footer';
import { GlobalNav } from './views/components/GlobalNav';
import { AuthModal } from './views/modals/AuthModal';
import { HomePage } from './views/pages/HomePage';
import { BackgroundView } from './views/pages/builder/BackgroundView';
import { ClassDetailView } from './views/pages/builder/ClassDetailView';
import { ClassGridView } from './views/pages/builder/ClassGridView';
import { SpeciesDetailView } from './views/pages/builder/SpeciesDetailView';
import { SpeciesGridView } from './views/pages/builder/SpeciesGridView';
import { AddSpeciesTraitPage } from './views/pages/homebrew/AddSpeciesTraitPage';
import { HomebrewHubPage } from './views/pages/homebrew/HomebrewHubPage';
import { MyHomebrewPage } from './views/pages/homebrew/MyHomebrewPage';
import { SpeciesCreatorPage } from './views/pages/homebrew/SpeciesCreatorPage';
import { SpeciesOverviewPage } from './views/pages/homebrew/SpeciesOverviewPage';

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
