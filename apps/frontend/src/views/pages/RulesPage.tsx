import { useEffect } from 'react';
import type { RulesConditionDto } from '@magpies-hoard/domain';
import type {
  RulesSnapshot,
  RulesTopicView,
  RulesViewModel,
} from '../../viewmodels/rulesViewModel';

export interface RulesPageProps {
  vm: RulesViewModel;
  state: RulesSnapshot;
}

/** `11 — Rules`: public SRD 5.2 rules reference (approved design "Rules — design-forslag"). */
export function RulesPage({ vm, state }: RulesPageProps) {
  useEffect(() => {
    const snapshot = vm.getSnapshot();
    if (!snapshot.hasLoaded && !snapshot.isLoading) {
      void vm.load();
    }
  }, [vm]);

  const query = state.searchQuery.trim();
  const actionCount = state.actions.length;

  return (
    <main className="mh-rules">
      <header className="mh-rules__header">
        <div>
          <p className="mh-rules__eyebrow">THE TABLE COMPANION</p>
          <h1 className="mh-rules__title">Rules</h1>
          <p className="mh-rules__subtitle">
            D&amp;D 5e (2024) rules in plain English. You roll the dice — we explain the numbers.
          </p>
        </div>
        <p className="mh-rules__badge">SRD 5.2 · CC-BY-4.0</p>
      </header>

      <div className="mh-rules__search-block">
        <label className="mh-rules__search">
          <SearchIcon />
          <input
            type="search"
            className="mh-rules__search-input"
            aria-label="Search the rules"
            placeholder="Search the rules — e.g. grappled, short rest, advantage"
            value={state.searchQuery}
            onChange={(event) => vm.setSearchQuery(event.target.value)}
          />
        </label>
        <div className="mh-rules__popular">
          <span>Popular:</span>
          {state.popularSearches.map((term) => (
            <button
              key={term}
              type="button"
              className="mh-rules__popular-link"
              onClick={() => vm.setSearchQuery(term)}
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      <div className="mh-rules__layout">
        <aside className="mh-rules__aside">
          <p className="mh-rules__label">CHAPTERS</p>
          <nav className="mh-rules__chapters" aria-label="Rules chapters">
            {state.chapters.map((chapter) => (
              <button
                key={chapter.id}
                type="button"
                className="mh-rules__chapter"
                aria-pressed={chapter.isActive}
                onClick={() => vm.selectChapter(chapter.id)}
              >
                {chapter.name}
              </button>
            ))}
          </nav>
          <div className="mh-rules__note">
            <p className="mh-rules__note-title">Your dice, your table.</p>
            <p className="mh-rules__note-copy">
              Magpies Hoard never rolls for you. Roll your own d20 — these pages explain what the
              number means.
            </p>
          </div>
        </aside>

        <div className="mh-rules__content">
          {state.error ? (
            <div className="mh-rules__error" role="alert">
              <span>{state.error}</span>
              <button
                type="button"
                className="mh-rules__error-retry"
                onClick={() => void vm.load()}
              >
                Retry
              </button>
            </div>
          ) : null}

          {!state.hasLoaded && state.isLoading ? (
            <p className="mh-rules__loading">Loading rules…</p>
          ) : null}

          {state.hasLoaded && state.resultCount === 0 ? (
            <section className="mh-rules__empty" aria-label="No matching rules">
              <h2 className="mh-rules__empty-title">{`No rules match "${query}"`}</h2>
              <p className="mh-rules__empty-copy">
                Try another word, or browse the chapters on the left.
              </p>
              <button
                type="button"
                className="mh-rules__empty-clear"
                onClick={() => vm.clearSearch()}
              >
                Clear search
              </button>
            </section>
          ) : null}

          {state.topics.length > 0 ? (
            <section className="mh-rules__section" aria-labelledby="mh-rules-topics-heading">
              <p className="mh-rules__eyebrow">MOST USED AT THE TABLE</p>
              <h2 id="mh-rules-topics-heading" className="mh-rules__h2">
                {state.topicsHeading}
              </h2>
              <div className="mh-rules__topics">
                {state.topics.map((topic) => (
                  <TopicCard
                    key={topic.id}
                    topic={topic}
                    onToggle={() => vm.toggleTopic(topic.id)}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {state.conditions.length > 0 ? (
            <section className="mh-rules__section" aria-labelledby="mh-rules-conditions-heading">
              <p className="mh-rules__eyebrow">{`CONDITIONS · ${state.conditions.length}`}</p>
              <h2 id="mh-rules-conditions-heading" className="mh-rules__h2">
                What&apos;s happening to me?
              </h2>
              <p className="mh-rules__lead">
                Pick a condition to see exactly what it does and how it ends.
              </p>
              <div className="mh-rules__chips" role="group" aria-label="Conditions">
                {state.conditions.map((condition) => (
                  <button
                    key={condition.id}
                    type="button"
                    className="mh-rules__chip"
                    aria-pressed={condition.isSelected}
                    onClick={() => vm.selectCondition(condition.id)}
                  >
                    {condition.name}
                  </button>
                ))}
              </div>
              {state.selectedCondition ? (
                <ConditionDetail
                  condition={state.selectedCondition}
                  isExpanded={state.isConditionExpanded}
                  onToggle={() => vm.toggleConditionExpanded()}
                />
              ) : null}
            </section>
          ) : null}

          {actionCount > 0 ? (
            <section className="mh-rules__section" aria-labelledby="mh-rules-actions-heading">
              <p className="mh-rules__eyebrow">
                {`ON YOUR TURN · ${actionCount} ${actionCount === 1 ? 'ACTION' : 'ACTIONS'}`}
              </p>
              <h2 id="mh-rules-actions-heading" className="mh-rules__h2">
                Actions
              </h2>
              <p className="mh-rules__lead">
                You get one action on your turn, plus movement. Here&apos;s what you can do with it.
              </p>
              <ul className="mh-rules__actions">
                {state.actions.map((action) => (
                  <li key={action.id} className="mh-rules-action">
                    <h4 className="mh-rules-action__name">{action.name}</h4>
                    <p className="mh-rules-action__summary">{action.summary}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>
    </main>
  );
}

function TopicCard({ topic, onToggle }: { topic: RulesTopicView; onToggle: () => void }) {
  return (
    <article className="mh-rules-topic">
      <div className="mh-rules-topic__head">
        <h3 className="mh-rules-topic__name">{topic.name}</h3>
        <span className="mh-rules-topic__key">{topic.keyValue}</span>
      </div>
      {topic.scale ? (
        <dl className="mh-rules-topic__scale">
          {topic.scale.map((step) => (
            <div key={step.value}>
              <dt>{step.value}</dt>
              <dd>{step.label}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mh-rules-topic__summary">{topic.summary}</p>
      )}
      {topic.isExpanded ? (
        <div className="mh-rules-topic__more">
          {topic.scale ? <p className="mh-rules-topic__summary">{topic.summary}</p> : null}
          <ul className="mh-rules-topic__details">
            {topic.details.map((detail) => (
              <li key={detail}>{detail}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <button
        type="button"
        className="mh-rules-topic__toggle"
        aria-expanded={topic.isExpanded}
        onClick={onToggle}
      >
        {topic.isExpanded ? 'Hide details' : 'Read the rule'}
        <ArrowRightIcon />
      </button>
    </article>
  );
}

function ConditionDetail({
  condition,
  isExpanded,
  onToggle,
}: {
  condition: RulesConditionDto;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  return (
    <article className="mh-rules-condition">
      <div className="mh-rules-condition__head">
        <h3 className="mh-rules-condition__name">{condition.name}</h3>
        <button
          type="button"
          className="mh-rules-condition__toggle"
          aria-expanded={isExpanded}
          onClick={onToggle}
        >
          {isExpanded ? 'Collapse' : 'Expand'}
          <ChevronIcon />
        </button>
      </div>
      <p className="mh-rules-condition__summary">{condition.summary}</p>
      {isExpanded ? (
        <>
          <ul className="mh-rules-condition__effects">
            {condition.effects.map((effect) => (
              <li key={effect.label} className="mh-rules-condition__effect">
                <span className="mh-rules-condition__dot" aria-hidden="true" />
                <p>
                  <strong>{`${effect.label}.`}</strong> <span>{effect.text}</span>
                </p>
              </li>
            ))}
          </ul>
          <p className="mh-rules-condition__ends">
            <strong>How it ends:</strong> {condition.howItEnds}
          </p>
        </>
      ) : null}
    </article>
  );
}

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </svg>
  );
}

/** DM Sans' Google Fonts subset has no `→`, so the arrow is drawn (same as My Characters). */
function ArrowRightIcon() {
  return (
    <svg
      className="mh-rules__arrow"
      aria-hidden="true"
      width="11"
      height="10"
      viewBox="0 0 11 10"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M0 5h9.5M6 1.5L9.5 5 6 8.5" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg
      className="mh-rules__chevron"
      aria-hidden="true"
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M2.5 7.5L6 4l3.5 3.5" />
    </svg>
  );
}
