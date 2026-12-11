import { Link } from 'react-router-dom';

export function HomePage() {
  return (
    <main className="mh-home">
      <section className="mh-home__hero">
        <div>
          <p className="mh-home__eyebrow">D&amp;D 5e (2024) · Built for Real Table Dice</p>
          <h1 className="mh-home__title">Craft your hero. Keep your hoard at the table.</h1>
          <p className="mh-home__subtitle">
            A calm, beginner-friendly character creator, live character sheet, and homebrew forge
            made for players rolling real physical dice together around the table.
          </p>
          <div className="mh-home__actions">
            <Link to="/builder/species" className="mh-btn-primary">
              Create a character →
            </Link>
            <Link to="/characters" className="mh-btn-secondary">
              Explore your hoard
            </Link>
          </div>
        </div>

        <div className="mh-home__emblem" aria-label="Magpies Hoard emblem">
          <svg
            width="120"
            height="120"
            viewBox="0 0 120 120"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <polygon
              points="60,8 108,34 108,86 60,112 12,86 12,34"
              stroke="#D6AB61"
              strokeWidth="2.5"
              fill="#171B20"
            />
            <polygon
              points="60,22 94,41 94,79 60,98 26,79 26,41"
              stroke="#464D54"
              strokeWidth="1.5"
              fill="none"
            />
            <text
              x="60"
              y="68"
              textAnchor="middle"
              fill="#D6AB61"
              fontFamily="Cinzel, Georgia, serif"
              fontSize="26"
              fontWeight="700"
            >
              20
            </text>
          </svg>
          <p className="mh-home__emblem-caption">
            Bring your own physical dice — Magpies Hoard handles the sheet math.
          </p>
        </div>
      </section>

      <section className="mh-home__cards" aria-label="Core features">
        <Link to="/builder/species" className="mh-card">
          <span className="mh-card__num">01</span>
          <h2 className="mh-card__title">Guided 6-Step Builder</h2>
          <p className="mh-card__desc">
            Choose Species, Class, Background, Point Buy abilities, and gear with beginner hover
            tips at every step.
          </p>
        </Link>

        <Link to="/homebrew" className="mh-card">
          <span className="mh-card__num">02</span>
          <h2 className="mh-card__title">Make It Your Own</h2>
          <p className="mh-card__desc">
            Forge private Homebrew Species, Classes, Subclasses, Backgrounds, Magic Items, and Feats
            for your table.
          </p>
        </Link>

        <Link to="/characters" className="mh-card">
          <span className="mh-card__num">03</span>
          <h2 className="mh-card__title">Calm Live Sheet</h2>
          <p className="mh-card__desc">
            Track HP, Death Saves, spell slots, inventory, companions, and Short or Long Rests
            without clutter.
          </p>
        </Link>
      </section>
    </main>
  );
}
