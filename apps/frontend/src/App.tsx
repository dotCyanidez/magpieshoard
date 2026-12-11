import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Footer } from './views/components/Footer';
import { GlobalNav } from './views/components/GlobalNav';
import { HomePage } from './views/pages/HomePage';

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
  return (
    <BrowserRouter>
      <GlobalNav />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/builder/*" element={<PlaceholderRoute title="Character Creator" />} />
        <Route path="/characters/*" element={<PlaceholderRoute title="My Characters" />} />
        <Route path="/homebrew/*" element={<PlaceholderRoute title="Homebrew Forge" />} />
      </Routes>
      <Footer />
    </BrowserRouter>
  );
}
