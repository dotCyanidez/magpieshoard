import type { ArchiveCategoryCardDto, CodexCategory } from '@magpies-hoard/domain';
import { useState, type FormEvent } from 'react';

export interface RulesArchiveHubProps {
  cards: readonly ArchiveCategoryCardDto[];
  onSelectCard: (category: CodexCategory | 'All', firstEntryId: string | null) => void;
  onSubmitSearch: (query: string) => void;
}

export function RulesArchiveHub({ cards, onSelectCard, onSubmitSearch }: RulesArchiveHubProps) {
  const [query, setQuery] = useState('');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmitSearch(query.trim());
  };

  return (
    <div className="mh-rules-archive">
      <div className="mh-rules-archive__hero">
        <h1 className="mh-rules-archive__title">Rules Archive</h1>
        <form className="mh-rules-archive__form" onSubmit={handleSubmit}>
          <input
            type="search"
            aria-label="Search SRD 5.2 rules archive"
            placeholder="Search SRD 5.2 rules, properties, spells, classes..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="mh-rules-archive__search"
          />
        </form>
      </div>

      <section className="mh-rules-archive__grid" aria-label="Archive categories">
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            data-testid={`archive-card-${card.id}`}
            className="mh-rules-archive-card"
            onClick={() => onSelectCard(card.targetCategory, card.firstEntryId)}
          >
            <span className="mh-rules-archive-card__num">{card.num}</span>
            <h2 className="mh-rules-archive-card__title">
              {card.title} <span aria-hidden="true">↗</span>
            </h2>
            <p className="mh-rules-archive-card__desc">{card.description}</p>
          </button>
        ))}
      </section>
    </div>
  );
}
