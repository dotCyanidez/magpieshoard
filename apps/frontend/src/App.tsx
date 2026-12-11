import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { useAuthViewModel } from './viewmodels/authViewModel';
import { useBuilderViewModel } from './viewmodels/builderViewModel';
import { Footer } from './views/components/Footer';
import { GlobalNav } from './views/components/GlobalNav';
import { AuthModal } from './views/modals/AuthModal';
import { HomePage } from './views/pages/HomePage';
import { ClassDetailView } from './views/pages/builder/ClassDetailView';
import { ClassGridView } from './views/pages/builder/ClassGridView';
import { SpeciesDetailView } from './views/pages/builder/SpeciesDetailView';
import { SpeciesGridView } from './views/pages/builder/SpeciesGridView';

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
        <Route path="/builder/*" element={<PlaceholderRoute title="Character Creator" />} />
        <Route path="/characters/*" element={<PlaceholderRoute title="My Characters" />} />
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
