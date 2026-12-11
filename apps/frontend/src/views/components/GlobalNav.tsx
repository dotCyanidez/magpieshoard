import { NavLink } from 'react-router-dom';

export function GlobalNav() {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? 'mh-nav__link mh-nav__link--active' : 'mh-nav__link';

  return (
    <header className="mh-nav">
      <div className="mh-nav__inner">
        <NavLink to="/" className="mh-nav__brand">
          <span className="mh-nav__brand-mark" aria-hidden="true">
            MH
          </span>
          <span>Magpies Hoard</span>
        </NavLink>

        <nav className="mh-nav__links" aria-label="Primary navigation">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/characters" className={linkClass}>
            My Characters
          </NavLink>
          <NavLink to="/homebrew" className={linkClass}>
            Homebrew
          </NavLink>
        </nav>

        <NavLink to="/characters" className="mh-nav__account">
          Sign in
        </NavLink>
      </div>
    </header>
  );
}
