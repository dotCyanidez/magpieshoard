import { Link } from 'react-router-dom';

export function HomePage() {
  return (
    <main className="mh-home">
      <section className="mh-home__hero">
        <div className="mh-home__copy">
          <p className="mh-home__eyebrow">YOUR NEXT GREAT ADVENTURE STARTS HERE</p>
          <h1 className="mh-home__title">
            Every hero has
            <br />a beginning.
          </h1>
          <p className="mh-home__tagline">Give yours a home.</p>
          <p className="mh-home__subtitle">
            Bring your D&amp;D characters to life. Gather your creations, build your world, and keep
            every adventure close.
          </p>
          <div className="mh-home__actions">
            <Link to="/builder/species" className="mh-btn-primary">
              Create a character &nbsp;→
            </Link>
            <Link to="/characters" className="mh-btn-secondary">
              Explore your hoard
            </Link>
          </div>
          <p className="mh-home__footnote">
            For first-time adventurers and seasoned storytellers alike.
          </p>
        </div>

        <div className="mh-home__artwork">
          <img
            src="/assets/hero-magpie.png"
            alt="Magpie perched on a gilded spellbook and twenty-sided die"
            className="mh-home__artwork-img"
          />
        </div>
      </section>

      <section className="mh-home__cards" aria-label="Core features">
        <Link to="/builder/species" className="mh-card">
          <span className="mh-card__num">01</span>
          <h2 className="mh-card__title">Make a character &nbsp;↗</h2>
          <p className="mh-card__desc">From a spark of an idea to a table-ready hero.</p>
        </Link>

        <Link to="/homebrew" className="mh-card">
          <span className="mh-card__num">02</span>
          <h2 className="mh-card__title">Make it your own &nbsp;↗</h2>
          <p className="mh-card__desc">Collect original spells, items, and possibilities.</p>
        </Link>

        <Link to="/characters" className="mh-card">
          <span className="mh-card__num">03</span>
          <h2 className="mh-card__title">Bring the party together &nbsp;↗</h2>
          <p className="mh-card__desc">Your campaigns, companions, and next chapter.</p>
        </Link>
      </section>

      <p className="mh-home__bottom-eyebrow">THE STORIES YOU’RE TELLING</p>
    </main>
  );
}
