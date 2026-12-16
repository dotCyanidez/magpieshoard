import type { ArchiveCategoryCardDto, ArchiveSection, CodexCategory } from '@magpies-hoard/domain';
import { useState, type FormEvent } from 'react';

export interface RulesArchiveHubProps {
  cards: readonly ArchiveCategoryCardDto[];
  onSelectCard: (
    category: CodexCategory | 'All',
    firstEntryId: string | null,
    section?: ArchiveSection,
  ) => void;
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
        <h1 className="mh-rules-archive__title">Archive</h1>
        <form className="mh-rules-archive__form" onSubmit={handleSubmit}>
          <input
            type="search"
            aria-label="Search SRD 5.2 archive"
            placeholder="Search SRD 5.2 rules, spells, classes, monsters..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="mh-rules-archive__search"
          />
        </form>
      </div>

      <section
        className={
          cards.length <= 2
            ? 'mh-rules-archive__grid mh-rules-archive__grid--2col'
            : 'mh-rules-archive__grid'
        }
        aria-label="Archive categories"
      >
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            data-testid={`archive-card-${card.id}`}
            className="mh-rules-archive-card"
            onClick={() => onSelectCard(card.targetCategory, card.firstEntryId, card.targetSection)}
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
