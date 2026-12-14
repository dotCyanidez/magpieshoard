import type { CreateHomebrewRequest, HomebrewEntryDto, HomebrewType } from '@magpies-hoard/domain';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';

export interface HomebrewDetailPageProps {
  entry: HomebrewEntryDto | null;
  isLoading: boolean;
  isSaving: boolean;
  deletingId: string | null;
  error: string | null;
  onLoadEntry: (id: string) => void;
  onUpdateEntry: (id: string, input: CreateHomebrewRequest) => Promise<HomebrewEntryDto | null>;
  onDeleteEntry: (id: string) => Promise<boolean>;
}

const TYPE_LABELS: Record<HomebrewType, string> = {
  species: 'SPECIES',
  class: 'FULL CLASS',
  subclass: 'SUBCLASS',
  background: 'BACKGROUND',
  item: 'MAGIC ITEM',
  feat: 'FEAT',
};

export function HomebrewDetailPage({
  entry,
  isLoading,
  isSaving,
  deletingId,
  error,
  onLoadEntry,
  onUpdateEntry,
  onDeleteEntry,
}: HomebrewDetailPageProps) {
  const { homebrewId } = useParams<{ homebrewId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const isEditing = searchParams.get('edit') === '1';
  const [name, setName] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (homebrewId) {
      onLoadEntry(homebrewId);
    }
  }, [homebrewId, onLoadEntry]);

  useEffect(() => {
    if (entry && entry.id === homebrewId) {
      setName(entry.name);
      setShortDescription(entry.shortDescription ?? '');
      setDescription(entry.description);
    }
  }, [entry, homebrewId]);

  const activeEntry = entry && entry.id === homebrewId ? entry : null;

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeEntry || !name.trim() || !description.trim()) {
      return;
    }
    const updated = await onUpdateEntry(activeEntry.id, {
      type: activeEntry.type,
      name: name.trim(),
      ...(shortDescription.trim() ? { shortDescription: shortDescription.trim() } : {}),
      description: description.trim(),
      ...(activeEntry.templateSourceId !== undefined
        ? { templateSourceId: activeEntry.templateSourceId }
        : {}),
      payload: { ...activeEntry.payload },
    });
    if (updated) {
      setSearchParams({});
    }
  };

  const handleDelete = async () => {
    if (!activeEntry) {
      return;
    }
    const deleted = await onDeleteEntry(activeEntry.id);
    if (deleted) {
      navigate('/homebrew');
    }
  };

  if (isLoading && !activeEntry) {
    return (
      <main className="mh-homebrew">
        <p className="mh-homebrew__subtitle">Loading homebrew creation…</p>
      </main>
    );
  }

  if (!activeEntry) {
    return (
      <main className="mh-homebrew">
        <header className="mh-homebrew__header">
          <div>
            <p className="mh-homebrew__eyebrow">HOMEBREW VAULT</p>
            <h1 className="mh-homebrew__title">Creation not found</h1>
            <p className="mh-homebrew__subtitle">
              {error ?? 'We could not find that homebrew creation in your vault.'}
            </p>
          </div>
          <Link to="/homebrew" className="mh-hb-back-btn">
            ← Back to My Homebrew
          </Link>
        </header>
      </main>
    );
  }

  const payloadEntries = Object.entries(activeEntry.payload ?? {}).filter(
    ([, value]) => value !== null && value !== undefined && value !== '',
  );

  return (
    <main className="mh-homebrew">
      <header className="mh-homebrew__header">
        <div>
          <p className="mh-homebrew__eyebrow">{TYPE_LABELS[activeEntry.type]}</p>
          <h1 className="mh-homebrew__title">{activeEntry.name}</h1>
          {activeEntry.shortDescription ? (
            <p className="mh-homebrew__subtitle">{activeEntry.shortDescription}</p>
          ) : null}
        </div>
        <div className="mh-vault-card__actions">
          <Link to="/homebrew" className="mh-hb-back-btn">
            ← Back to Vault
          </Link>
          {!isEditing ? (
            <button
              type="button"
              className="mh-hb-primary-btn"
              onClick={() => setSearchParams({ edit: '1' })}
            >
              Edit
            </button>
          ) : null}
          <button
            type="button"
            className="mh-vault-card__btn mh-vault-card__btn--secondary"
            disabled={deletingId === activeEntry.id}
            onClick={() => void handleDelete()}
          >
            {deletingId === activeEntry.id ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </header>

      {error ? (
        <div className="mh-hb-error" role="alert">
          {error}
        </div>
      ) : null}

      {isEditing ? (
        <section className="mh-hb-card" aria-label="Edit homebrew creation">
          <form className="mh-modal__form" onSubmit={(e) => void handleSave(e)}>
            <label className="mh-field">
              <span className="mh-field__label">Name</span>
              <input
                type="text"
                className="mh-field__input"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <label className="mh-field">
              <span className="mh-field__label">Short Summary</span>
              <input
                type="text"
                className="mh-field__input"
                maxLength={240}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
              />
            </label>

            <label className="mh-field">
              <span className="mh-field__label">Description &amp; Lore</span>
              <textarea
                className="mh-field__input"
                required
                maxLength={5000}
                rows={6}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>

            <div className="mh-vault-confirm__actions">
              <button type="button" className="mh-hb-back-btn" onClick={() => setSearchParams({})}>
                Cancel
              </button>
              <button
                type="submit"
                className="mh-hb-primary-btn"
                disabled={isSaving || !name.trim() || !description.trim()}
              >
                {isSaving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </form>
        </section>
      ) : (
        <section className="mh-hb-card mh-hb-overview" aria-label="Homebrew details">
          <p className="mh-hb-card__eyebrow">DESCRIPTION &amp; LORE</p>
          <p className="mh-hb-overview__lead">{activeEntry.description}</p>

          {payloadEntries.length > 0 ? (
            <>
              <p className="mh-hb-card__eyebrow">ATTRIBUTES</p>
              <div className="mh-hb-overview__grid">
                {payloadEntries.map(([key, value]) => (
                  <div key={key} className="mh-hb-overview-tile">
                    <p className="mh-hb-overview-tile__title">{key}</p>
                    <p className="mh-hb-overview-tile__body">
                      {Array.isArray(value)
                        ? `${value.length} ${value.length === 1 ? 'item' : 'items'}`
                        : typeof value === 'object'
                          ? JSON.stringify(value)
                          : String(value)}
                    </p>
                  </div>
                ))}
              </div>
            </>
          ) : null}
        </section>
      )}
    </main>
  );
}
