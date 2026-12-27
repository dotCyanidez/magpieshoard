import type { UserDto } from '@magpies-hoard/domain';
import { NavLink } from 'react-router-dom';

export interface GlobalNavProps {
  user: UserDto | null;
  onOpenSignIn: () => void;
  onSignOut: () => void;
}

export function GlobalNav({ user, onOpenSignIn, onSignOut }: GlobalNavProps) {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? 'mh-nav__link mh-nav__link--active' : 'mh-nav__link';

  return (
    <header className="mh-nav">
      <div className="mh-nav__inner">
        <NavLink to="/" className="mh-nav__brand" aria-label="Magpies Hoard">
          <img src="/assets/logo.png" alt="" className="mh-nav__logo" width={36} height={36} />
          <span className="mh-nav__wordmark">MAGPIES HOARD</span>
        </NavLink>

        <nav className="mh-nav__links" aria-label="Primary navigation">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/characters" className={linkClass}>
            My characters
          </NavLink>
          <NavLink to="/homebrew" className={linkClass}>
            Homebrew
          </NavLink>
          <NavLink to="/campaigns" className={linkClass}>
            My Campaigns
          </NavLink>
          <NavLink to="/rules" className={linkClass}>
            Archive
          </NavLink>
        </nav>

        <div className="mh-nav__auth">
          {user ? (
            <>
              <span className="mh-nav__user">{user.displayName ?? user.email} ↗</span>
              <button type="button" className="mh-nav__account" onClick={onSignOut}>
                Sign out
              </button>
            </>
          ) : (
            <button type="button" className="mh-nav__account" onClick={onOpenSignIn}>
              Sign in ↗
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
