import type { HomebrewEntryDto, HomebrewType } from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

const TYPE_LABELS: Record<HomebrewType, string> = {
  species: 'HOMEBREW SPECIES',
  class: 'HOMEBREW FULL CLASS',
  subclass: 'HOMEBREW SUBCLASS',
  background: 'HOMEBREW BACKGROUND',
  item: 'HOMEBREW MAGIC ITEM',
  feat: 'HOMEBREW FEAT',
};

function formatPayloadKey(key: string): string {
  return key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (ch) => ch.toUpperCase());
}

function isSimpleStat(value: unknown): value is string | number | boolean {
  return (
    (typeof value === 'string' && value.trim().length > 0) ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  );
}

interface NamedBlock {
  id?: string;
  name?: string;
  label?: string;
  level?: number;
  description?: string;
  detail?: string;
}

function extractNamedBlocks(payload: Record<string, unknown>): Array<{
  sectionTitle: string;
  items: NamedBlock[];
}> {
  const sections: Array<{ sectionTitle: string; items: NamedBlock[] }> = [];
  const arrayKeys = [
    'traits',
    'features',
    'prerequisites',
    'options',
    'modifiers',
    'spells',
    'actions',
    'creatures',
  ];

  for (const key of arrayKeys) {
    const raw = payload[key];
    if (Array.isArray(raw) && raw.length > 0) {
      const blocks = raw.filter(
        (item): item is NamedBlock => Boolean(item) && typeof item === 'object',
      );
      if (blocks.length > 0) {
        sections.push({ sectionTitle: formatPayloadKey(key), items: blocks });
      }
    }
  }

  return sections;
}

export interface HomebrewDetailPageProps {
  onGetById: (id: string) => Promise<HomebrewEntryDto | null>;
  onDelete: (id: string) => Promise<boolean>;
}

export function HomebrewDetailPage({ onGetById, onDelete }: HomebrewDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [entry, setEntry] = useState<HomebrewEntryDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    if (!id) {
      setEntry(null);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    void onGetById(id).then((found) => {
      if (!active) return;
      setEntry(found);
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, [id, onGetById]);

  const handleDelete = async () => {
    if (!entry) return;
    setIsDeleting(true);
    const ok = await onDelete(entry.id);
    setIsDeleting(false);
    if (ok) {
      navigate('/homebrew');
    }
  };

  if (isLoading) {
    return (
      <div className="mh-hb-page">
        <main className="mh-hb-editor">
          <p className="mh-hb-card__subtitle">Loading homebrew entry…</p>
        </main>
      </div>
    );
  }

  if (!entry) {
    return (
      <div className="mh-hb-page">
        <main className="mh-hb-editor">
          <header className="mh-hb-editor__bar">
            <div className="mh-hb-editor__bar-left">
              <Link to="/homebrew" className="mh-hb-back-btn">
                ← Back to My Homebrew
              </Link>
              <h1 className="mh-hb-editor__title">Homebrew entry not found</h1>
            </div>
          </header>
          <section className="mh-hb-card">
            <p className="mh-hb-card__subtitle">
              This creation could not be loaded. It may have been deleted or belong to another
              account.
            </p>
          </section>
        </main>
      </div>
    );
  }

  const payload = (entry.payload ?? {}) as Record<string, unknown>;
  const scalarStats = Object.entries(payload).filter(([, value]) => isSimpleStat(value));
  const listStats = Object.entries(payload).filter(
    ([, value]) =>
      Array.isArray(value) &&
      value.length > 0 &&
      value.every((v) => typeof v === 'string' || typeof v === 'number'),
  ) as Array<[string, Array<string | number>]>;
  const blockSections = extractNamedBlocks(payload);

  return (
    <div className="mh-hb-page">
      <main className="mh-hb-editor">
        <header className="mh-hb-editor__bar">
          <div className="mh-hb-editor__bar-left">
            <Link to="/homebrew" className="mh-hb-back-btn">
              ← Back to My Homebrew
            </Link>
            <div>
              <p className="mh-hb-card__eyebrow">{TYPE_LABELS[entry.type]}</p>
              <h1 className="mh-hb-editor__title">{entry.name}</h1>
            </div>
          </div>

          <div className="mh-hb-editor__bar-left">
            <Link
              to={`/homebrew/new/${entry.type}?edit=${encodeURIComponent(entry.id)}`}
              className="mh-hb-primary-btn"
            >
              Edit →
            </Link>
            {confirmDelete ? (
              <button
                type="button"
                className="mh-hb-back-btn"
                disabled={isDeleting}
                onClick={() => void handleDelete()}
              >
                {isDeleting ? 'Deleting…' : 'Confirm Delete'}
              </button>
            ) : (
              <button
                type="button"
                className="mh-hb-back-btn"
                onClick={() => setConfirmDelete(true)}
              >
                Delete
              </button>
            )}
          </div>
        </header>

        <div className="mh-hb-editor__grid">
          <section className="mh-hb-card" aria-label="Overview and Lore">
            <p className="mh-hb-card__eyebrow">OVERVIEW &amp; DESCRIPTION</p>
            {entry.shortDescription ? (
              <p className="mh-hb-card__subtitle">{entry.shortDescription}</p>
            ) : null}
            <p style={{ color: 'var(--mh-text)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
              {entry.description}
            </p>

            {scalarStats.length > 0 || listStats.length > 0 ? (
              <div style={{ marginTop: '1.25rem', display: 'grid', gap: '0.5rem' }}>
                {scalarStats.map(([key, value]) => (
                  <div
                    key={key}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      borderBottom: '1px solid var(--mh-border-subtle)',
                      paddingBottom: '0.4rem',
                      gap: '1rem',
                    }}
                  >
                    <span style={{ color: 'var(--mh-text-muted)' }}>{formatPayloadKey(key)}</span>
                    <span style={{ color: 'var(--mh-text)', fontWeight: 500 }}>
                      {typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value)}
                    </span>
                  </div>
                ))}
                {listStats.map(([key, values]) => (
                  <div
                    key={key}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      borderBottom: '1px solid var(--mh-border-subtle)',
                      paddingBottom: '0.4rem',
                      gap: '1rem',
                    }}
                  >
                    <span style={{ color: 'var(--mh-text-muted)' }}>{formatPayloadKey(key)}</span>
                    <span style={{ color: 'var(--mh-text)', fontWeight: 500 }}>
                      {values.join(', ')}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </section>

          <section className="mh-hb-card" aria-label="Traits and Mechanics">
            <p className="mh-hb-card__eyebrow">TRAITS, FEATURES &amp; MECHANICS</p>
            {blockSections.length === 0 ? (
              <p className="mh-hb-card__subtitle">
                No traits, features, or modular mechanics attached yet. Click Edit to add them.
              </p>
            ) : (
              blockSections.map((section) => (
                <div key={section.sectionTitle} style={{ marginTop: '1rem' }}>
                  <p className="mh-hb-card__eyebrow" style={{ marginBottom: '0.5rem' }}>
                    {section.sectionTitle.toUpperCase()} ({section.items.length})
                  </p>
                  <div style={{ display: 'grid', gap: '0.6rem' }}>
                    {section.items.map((item, idx) => (
                      <div
                        key={item.id ?? `${section.sectionTitle}-${idx}`}
                        style={{
                          padding: '0.75rem',
                          borderRadius: '0.5rem',
                          border: '1px solid var(--mh-border-subtle)',
                          background: 'rgba(255,255,255,0.02)',
                        }}
                      >
                        <div style={{ fontWeight: 600, color: 'var(--mh-text)' }}>
                          {typeof item.level === 'number' ? `Lv. ${item.level} · ` : ''}
                          {item.name ?? item.label ?? 'Untitled'}
                        </div>
                        {item.description || item.detail ? (
                          <p
                            style={{
                              margin: '0.35rem 0 0',
                              color: 'var(--mh-text-muted)',
                              fontSize: '0.9rem',
                            }}
                          >
                            {item.description ?? item.detail}
                          </p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
