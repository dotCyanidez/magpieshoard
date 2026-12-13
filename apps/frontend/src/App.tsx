import { useCallback } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { useAuthViewModel } from './viewmodels/authViewModel';
import { useBuilderViewModel } from './viewmodels/builderViewModel';
import { useCharacterSheetViewModel } from './viewmodels/characterSheetViewModel';
import { useRosterViewModel } from './viewmodels/rosterViewModel';
import { Footer } from './views/components/Footer';
import { GlobalNav } from './views/components/GlobalNav';
import { AuthModal } from './views/modals/AuthModal';
import { HomePage } from './views/pages/HomePage';
import { MyCharactersPage } from './views/pages/MyCharactersPage';
import { BackgroundView } from './views/pages/builder/BackgroundView';
import { ClassDetailView } from './views/pages/builder/ClassDetailView';
import { ClassGridView } from './views/pages/builder/ClassGridView';
import { SpeciesDetailView } from './views/pages/builder/SpeciesDetailView';
import { SpeciesGridView } from './views/pages/builder/SpeciesGridView';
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

export function App() {
  const { vm: authVm, state: authState } = useAuthViewModel();
  const { vm: builderVm, state: builderState } = useBuilderViewModel();
  const { vm: rosterVm, state: rosterState } = useRosterViewModel();
  const { vm: sheetVm, state: sheetState } = useCharacterSheetViewModel();

  const handleLoadCharacterForEdit = useCallback(
    (id: string) => {
      void builderVm.loadCharacterForEdit(id);
    },
    [builderVm],
  );

  const handleClearEditingCharacter = useCallback(() => {
    builderVm.clearEditingCharacter();
  }, [builderVm]);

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
              editingCharacterId={builderState.editingCharacterId}
              characterName={builderState.characterName}
              isLoading={builderState.isLoading}
              error={builderState.error}
              onSelectSpecies={(id) => builderVm.selectSpecies(id)}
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
