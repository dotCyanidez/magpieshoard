import type { CampaignNoteDto, UserDto } from '@magpies-hoard/domain';
import QRCode from 'qrcode';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { CampaignSnapshot, CampaignViewModel } from '../../../viewmodels/campaignViewModel';

export interface CampaignDetailPageProps {
  user: UserDto | null;
  vm: CampaignViewModel;
  state: CampaignSnapshot;
  onOpenSignIn: () => void;
  onStartNewCharacterForCampaign: (campaignId: string) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const second = parts[1]?.[0] ?? '';
  if (first && second) return `${first}${second}`.toUpperCase();
  return name.slice(0, 2).toUpperCase() || 'MH';
}

export function CampaignDetailPage({
  user,
  vm,
  state,
  onOpenSignIn,
  onStartNewCharacterForCampaign,
}: CampaignDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrSvg, setQrSvg] = useState<string>('');
  const [copyFeedback, setCopyFeedback] = useState(false);

  const [addCharChoiceOpen, setAddCharChoiceOpen] = useState(false);
  const [charPickerOpen, setCharPickerOpen] = useState(false);
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);

  const [notesSortNewest, setNotesSortNewest] = useState(true);
  const [viewingNote, setViewingNote] = useState<CampaignNoteDto | null>(null);
  const [editingNote, setEditingNote] = useState<CampaignNoteDto | 'new' | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [notePrivate, setNotePrivate] = useState(false);
  const [deleteNoteConfirmOpen, setDeleteNoteConfirmOpen] = useState(false);

  useEffect(() => {
    if (id && user) {
      void vm.loadCampaignDetail(id);
    }
  }, [id, user, vm]);

  const campaign = state.activeCampaign?.id === id ? state.activeCampaign : null;
  const inviteUrl = campaign
    ? `${window.location.origin}/campaigns/join/${campaign.inviteCode}`
    : '';

  useEffect(() => {
    if (!qrModalOpen || !inviteUrl) return;
    let active = true;
    void QRCode.toString(inviteUrl, {
      type: 'svg',
      margin: 1,
      width: 210,
      color: { dark: '#12151a', light: '#f5f0e6' },
    }).then((svg) => {
      if (active) setQrSvg(svg);
    });
    return () => {
      active = false;
    };
  }, [qrModalOpen, inviteUrl]);

  const sortedNotes = useMemo(() => {
    if (!campaign) return [];
    return [...campaign.notes].sort((a, b) => {
      const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return notesSortNewest ? diff : -diff;
    });
  }, [campaign, notesSortNewest]);

  if (!user) {
    return (
      <main className="mh-camp-page">
        <section className="mh-camp-empty">
          <h2>Sign in to view this campaign</h2>
          <button type="button" className="mh-camp-btn mh-camp-btn--primary" onClick={onOpenSignIn}>
            Sign in
          </button>
        </section>
      </main>
    );
  }

  if (state.isLoading && !campaign) {
    return (
      <main className="mh-camp-page">
        <section className="mh-camp-empty">
          <p>Loading campaign…</p>
        </section>
      </main>
    );
  }

  if (!campaign) {
    return (
      <main className="mh-camp-page">
        <section className="mh-camp-empty">
          <h2>Campaign not found</h2>
          <p>{state.error ?? 'This campaign does not exist or you do not have access to it.'}</p>
          <Link to="/campaigns" className="mh-camp-btn mh-camp-btn--secondary">
            Back to My Campaigns
          </Link>
        </section>
      </main>
    );
  }

  const isDm = campaign.userRole === 'dm';

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopyFeedback(true);
      window.setTimeout(() => setCopyFeedback(false), 2000);
    } catch {
      // Fallback ignored in restricted contexts
    }
  };

  const handleOpenExistingPicker = async () => {
    setAddCharChoiceOpen(false);
    setSelectedCharId(null);
    await vm.loadUnassignedCharacters();
    setCharPickerOpen(true);
  };

  const handleConfirmAssignChar = async () => {
    if (!selectedCharId) return;
    const ok = await vm.assignCharacter(campaign.id, selectedCharId);
    if (ok) {
      setCharPickerOpen(false);
      setSelectedCharId(null);
    }
  };

  const openNoteEditor = (target: CampaignNoteDto | 'new') => {
    setViewingNote(null);
    setEditingNote(target);
    if (target === 'new') {
      setNoteTitle('');
      setNoteContent('');
      setNotePrivate(false);
    } else {
      setNoteTitle(target.title);
      setNoteContent(target.content);
      setNotePrivate(target.isPrivate);
    }
  };

  const handleSaveNote = async () => {
    if (!noteTitle.trim()) return;
    const payload = {
      title: noteTitle.trim(),
      content: noteContent.trim(),
      isPrivate: notePrivate,
    };
    const ok =
      editingNote === 'new'
        ? await vm.createNote(campaign.id, payload)
        : editingNote
          ? await vm.updateNote(campaign.id, editingNote.id, payload)
          : false;
    if (ok) {
      setEditingNote(null);
    }
  };

  const handleConfirmDeleteNote = async () => {
    if (!editingNote || editingNote === 'new') return;
    const ok = await vm.deleteNote(campaign.id, editingNote.id);
    if (ok) {
      setDeleteNoteConfirmOpen(false);
      setEditingNote(null);
    }
  };

  return (
    <main className="mh-camp-page">
      <div style={{ marginBottom: '0.75rem' }}>
        <Link
          to="/campaigns"
          className="mh-camp-btn mh-camp-btn--ghost mh-camp-btn--sm"
          style={{ paddingLeft: 0 }}
        >
          ← Back to My Campaigns
        </Link>
      </div>

      {state.error && (
        <div className="mh-camp-error" role="alert">
          {state.error}
        </div>
      )}

      <section className="mh-camp-banner">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <h1 className="mh-camp-title">{campaign.name}</h1>
            <span className={`mh-camp-pill ${isDm ? 'mh-camp-pill--gold' : 'mh-camp-pill--sage'}`}>
              Your Role: {isDm ? 'DM' : 'Player'}
            </span>
            <span className="mh-camp-pill mh-camp-pill--sage">
              Shared Homebrew: {campaign.sharedHomebrewEnabled ? 'On' : 'Off'}
            </span>
          </div>
          {campaign.description && (
            <p className="mh-camp-subtitle" style={{ maxWidth: '40rem' }}>
              {campaign.description}
            </p>
          )}
        </div>

        <div className="mh-camp-invite-box">
          <span className="mh-camp-invite-box__label">
            Copy invite link — send players this link or show QR code to join:
          </span>
          <div className="mh-camp-invite-box__row">
            <div className="mh-camp-invite-code" title={inviteUrl}>
              {inviteUrl}
            </div>
            <button
              type="button"
              className="mh-camp-btn mh-camp-btn--secondary mh-camp-btn--sm"
              onClick={() => void handleCopyInvite()}
            >
              {copyFeedback ? 'Copied!' : 'Copy Link'}
            </button>
            <button
              type="button"
              className="mh-camp-btn mh-camp-btn--primary mh-camp-btn--sm"
              onClick={() => setQrModalOpen(true)}
            >
              QR Code
            </button>
          </div>
        </div>
      </section>

      <div className="mh-camp-layout">
        {/* Left: Party Characters */}
        <section className="mh-camp-panel">
          <div className="mh-camp-panel__head">
            <div>
              <h2 className="mh-camp-panel__title">Characters</h2>
              <span style={{ fontSize: '0.78rem', color: 'var(--mh-text-muted)' }}>
                {campaign.allowPlayersViewSheets
                  ? "Party members can view each other's sheets"
                  : 'Players can only view their own character sheet'}
              </span>
            </div>
            <span className="mh-camp-pill">
              {campaign.characters.length}{' '}
              {campaign.characters.length === 1 ? 'Character' : 'Characters'}
            </span>
          </div>

          {campaign.characters.length === 0 ? (
            <div className="mh-camp-empty" style={{ padding: '2.5rem 1rem' }}>
              <p>No characters have joined this campaign yet.</p>
            </div>
          ) : (
            <div className="mh-camp-char-grid">
              {campaign.characters.map((ch) => (
                <article key={ch.id} className="mh-camp-char-card">
                  <div className="mh-camp-char-card__art">
                    <div className="mh-camp-char-card__avatar">{getInitials(ch.name)}</div>
                    <span className="mh-camp-char-card__lvl">LV {ch.level}</span>
                  </div>
                  <div className="mh-camp-char-card__info">
                    <div className="mh-camp-char-card__name">{ch.name}</div>
                    <div className="mh-camp-char-card__sub">
                      {ch.speciesName} · {ch.className}
                      {ch.subclassName ? ` · ${ch.subclassName}` : ''}
                    </div>
                    <div className="mh-camp-char-card__owner">
                      Player: {ch.ownerDisplayName}
                      {ch.userId === user.id ? ' (You)' : ''}
                    </div>
                  </div>
                  {(ch.canView || ch.canRemove || ch.canEdit) && (
                    <div className="mh-camp-char-card__actions">
                      {ch.canView && (
                        <button
                          type="button"
                          className="mh-camp-btn mh-camp-btn--secondary"
                          onClick={() => navigate(`/characters/${ch.id}`)}
                        >
                          View
                        </button>
                      )}
                      {ch.canRemove && (
                        <button
                          type="button"
                          className="mh-camp-btn mh-camp-btn--ghost"
                          style={{ color: '#d96b6b' }}
                          onClick={() => void vm.removeCharacter(campaign.id, ch.id)}
                        >
                          Remove
                        </button>
                      )}
                      {ch.canEdit && (
                        <button
                          type="button"
                          className="mh-camp-btn mh-camp-btn--secondary"
                          onClick={() => navigate(`/builder/species?edit=${ch.id}`)}
                        >
                          Edit
                        </button>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}

          <div className="mh-camp-bottom-bar">
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              {isDm && campaign.attendanceEnabled && (
                <Link
                  to={`/campaigns/${campaign.id}/attendance`}
                  className="mh-camp-btn mh-camp-btn--secondary"
                >
                  Attendance
                </Link>
              )}
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--primary"
                onClick={() => setAddCharChoiceOpen(true)}
              >
                + Create / Add Character
              </button>
            </div>
            {isDm && (
              <Link
                to={`/campaigns/${campaign.id}/edit`}
                className="mh-camp-btn mh-camp-btn--secondary"
              >
                Edit Campaign
              </Link>
            )}
          </div>
        </section>

        {/* Right: Session Notes / Recaps */}
        <aside className="mh-camp-notes">
          <div className="mh-camp-notes__head">
            <h2 className="mh-camp-panel__title" style={{ fontSize: '1.3rem' }}>
              Session Recaps
            </h2>
            <button
              type="button"
              className="mh-camp-btn mh-camp-btn--ghost mh-camp-btn--sm"
              onClick={() => setNotesSortNewest((prev) => !prev)}
            >
              {notesSortNewest ? 'Newest ↓' : 'Oldest ↑'}
            </button>
          </div>
          <div className="mh-camp-notes__list mh-camp-scroll">
            {sortedNotes.length === 0 ? (
              <div
                style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--mh-text-muted)' }}
              >
                No session notes yet.
              </div>
            ) : (
              sortedNotes.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  className="mh-camp-note-row"
                  onClick={() => setViewingNote(note)}
                >
                  <div className="mh-camp-note-row__title">
                    <span>{note.title}</span>
                    {note.isPrivate && (
                      <span
                        className="mh-camp-pill mh-camp-pill--gold"
                        style={{ fontSize: '0.68rem', padding: '0.1rem 0.45rem' }}
                      >
                        Private
                      </span>
                    )}
                  </div>
                  <div className="mh-camp-note-row__meta">Author: {note.authorDisplayName}</div>
                </button>
              ))
            )}
          </div>
          <div className="mh-camp-notes__footer">
            <button
              type="button"
              className="mh-camp-btn mh-camp-btn--primary mh-camp-btn--sm"
              onClick={() => openNoteEditor('new')}
            >
              + Add new notes
            </button>
          </div>
        </aside>
      </div>

      {/* MODAL: QR Code */}
      {qrModalOpen && (
        <div className="mh-camp-modal-backdrop" role="dialog" aria-modal="true">
          <div className="mh-camp-modal" style={{ maxWidth: '29rem' }}>
            <div className="mh-camp-modal__head">
              <h3>Invite Players</h3>
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--ghost mh-camp-btn--sm"
                onClick={() => setQrModalOpen(false)}
              >
                Close
              </button>
            </div>
            <div className="mh-camp-modal__body" style={{ textAlign: 'center' }}>
              <p style={{ fontWeight: 600, margin: 0 }}>{campaign.name}</p>
              <p
                style={{
                  fontSize: '0.8rem',
                  color: 'var(--mh-text-muted)',
                  margin: '0.35rem 0 0.85rem',
                }}
              >
                Scan this QR code with a phone camera or share the invite link below.
              </p>
              <div
                className="mh-camp-qr-frame"
                aria-label="Campaign invite QR code"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
              <div className="mh-camp-invite-box__row">
                <div className="mh-camp-invite-code" style={{ textAlign: 'left' }}>
                  {inviteUrl}
                </div>
                <button
                  type="button"
                  className="mh-camp-btn mh-camp-btn--primary mh-camp-btn--sm"
                  onClick={() => void handleCopyInvite()}
                >
                  {copyFeedback ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>
            {isDm && (
              <div className="mh-camp-modal__footer">
                <button
                  type="button"
                  className="mh-camp-btn mh-camp-btn--ghost mh-camp-btn--sm"
                  disabled={state.isSaving}
                  onClick={() => void vm.regenerateInvite(campaign.id)}
                >
                  Regenerate Link &amp; QR
                </button>
                <button
                  type="button"
                  className="mh-camp-btn mh-camp-btn--secondary mh-camp-btn--sm"
                  onClick={() => setQrModalOpen(false)}
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: Add Character Choice */}
      {addCharChoiceOpen && (
        <div className="mh-camp-modal-backdrop" role="dialog" aria-modal="true">
          <div className="mh-camp-modal">
            <div className="mh-camp-modal__head">
              <h3>Add Character</h3>
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--ghost mh-camp-btn--sm"
                onClick={() => setAddCharChoiceOpen(false)}
              >
                Back
              </button>
            </div>
            <div
              className="mh-camp-modal__body"
              style={{ textAlign: 'center', padding: '1.75rem' }}
            >
              <h2 style={{ fontFamily: 'var(--mh-font-display)', fontSize: '1.45rem', margin: 0 }}>
                Do you want to use an already existing character or create a new one?
              </h2>
              <p style={{ color: 'var(--mh-gold)', fontSize: '0.85rem', marginTop: '0.6rem' }}>
                A character can only be assigned to one campaign at a time.
              </p>
              <p style={{ color: 'var(--mh-text-muted)', fontSize: '0.8rem', marginTop: '0.4rem' }}>
                Characters created via a campaign are also saved to your character library and will
                never be deleted if removed from the campaign.
              </p>
            </div>
            <div className="mh-camp-modal__footer">
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--secondary"
                onClick={() => {
                  setAddCharChoiceOpen(false);
                  onStartNewCharacterForCampaign(campaign.id);
                }}
              >
                New character
              </button>
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--primary"
                onClick={() => void handleOpenExistingPicker()}
              >
                Use existing character
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Existing Character Picker */}
      {charPickerOpen && (
        <div className="mh-camp-modal-backdrop" role="dialog" aria-modal="true">
          <div className="mh-camp-modal mh-camp-modal--wide">
            <div className="mh-camp-modal__head">
              <div>
                <h3>Choose Existing Character</h3>
                <p style={{ fontSize: '0.78rem', color: 'var(--mh-text-muted)', margin: 0 }}>
                  Only characters not assigned to another campaign are shown.
                </p>
              </div>
            </div>
            <div className="mh-camp-modal__body mh-camp-scroll" style={{ maxHeight: '27rem' }}>
              {state.unassignedCharacters.length === 0 ? (
                <p style={{ textAlign: 'center', color: 'var(--mh-text-muted)', padding: '2rem' }}>
                  You have no unassigned characters available.
                </p>
              ) : (
                <div className="mh-camp-char-grid">
                  {state.unassignedCharacters.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      className={`mh-camp-char-card mh-camp-char-card--selectable ${
                        selectedCharId === ch.id ? 'mh-camp-char-card--selected' : ''
                      }`}
                      style={{
                        textAlign: 'left',
                        padding: 0,
                        color: 'inherit',
                        fontFamily: 'inherit',
                      }}
                      onClick={() => setSelectedCharId(ch.id)}
                    >
                      <div className="mh-camp-char-card__art">
                        <div className="mh-camp-char-card__avatar">{getInitials(ch.name)}</div>
                        <span className="mh-camp-char-card__lvl">LV {ch.level}</span>
                      </div>
                      <div className="mh-camp-char-card__info">
                        <div className="mh-camp-char-card__name">{ch.name}</div>
                        <div className="mh-camp-char-card__sub">
                          {ch.speciesName} · {ch.className}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="mh-camp-modal__footer">
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--secondary"
                onClick={() => setCharPickerOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--primary"
                disabled={!selectedCharId || state.isSaving}
                onClick={() => void handleConfirmAssignChar()}
              >
                Choose
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: View Note */}
      {viewingNote && (
        <div className="mh-camp-modal-backdrop" role="dialog" aria-modal="true">
          <div className="mh-camp-modal mh-camp-modal--wide">
            <div className="mh-camp-modal__head">
              <div>
                <h3>{viewingNote.title}</h3>
                <span style={{ fontSize: '0.78rem', color: 'var(--mh-text-muted)' }}>
                  Author: {viewingNote.authorDisplayName}
                </span>
              </div>
              {viewingNote.isPrivate && (
                <span className="mh-camp-pill mh-camp-pill--gold">Private Note</span>
              )}
            </div>
            <div className="mh-camp-modal__body mh-camp-scroll">
              <div
                style={{
                  background: 'var(--mh-bg-recessed)',
                  border: '1px solid var(--mh-border)',
                  borderRadius: 'var(--mh-radius-md)',
                  padding: '1.25rem',
                  whiteSpace: 'pre-line',
                  minHeight: '14rem',
                  lineHeight: 1.7,
                }}
              >
                {viewingNote.content || 'No content written.'}
              </div>
            </div>
            <div className="mh-camp-modal__footer">
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--secondary"
                onClick={() => setViewingNote(null)}
              >
                Back
              </button>
              {viewingNote.canEdit && (
                <button
                  type="button"
                  className="mh-camp-btn mh-camp-btn--primary"
                  onClick={() => openNoteEditor(viewingNote)}
                >
                  Edit
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Edit / Create Note */}
      {editingNote && (
        <div className="mh-camp-modal-backdrop" role="dialog" aria-modal="true">
          <div className="mh-camp-modal mh-camp-modal--wide">
            <div className="mh-camp-modal__head">
              <h3>{editingNote === 'new' ? 'Add New Notes' : 'Edit Session Recap'}</h3>
            </div>
            <div className="mh-camp-modal__body">
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1fr) 13rem',
                  gap: '1.1rem',
                  alignItems: 'start',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                  <div className="mh-camp-field">
                    <label htmlFor="note-title">Title *</label>
                    <input
                      id="note-title"
                      type="text"
                      maxLength={140}
                      className="mh-camp-input"
                      placeholder="e.g. Session 5: Who needs backup?"
                      value={noteTitle}
                      onChange={(e) => setNoteTitle(e.target.value)}
                    />
                  </div>
                  <div className="mh-camp-field">
                    <label htmlFor="note-content">Notes</label>
                    <textarea
                      id="note-content"
                      maxLength={10000}
                      className="mh-camp-textarea"
                      style={{ minHeight: '15rem' }}
                      placeholder="Write what happened in this session..."
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                    />
                  </div>
                </div>

                <div className="mh-camp-setting-box">
                  <div>
                    <div className="mh-camp-setting-box__title">Private note</div>
                    <div className="mh-camp-setting-box__desc">
                      Only visible to you (hidden from other campaign members).
                    </div>
                  </div>
                  <div className="mh-camp-yn" role="group" aria-label="Private note">
                    <button
                      type="button"
                      className={`mh-camp-yn__btn ${notePrivate ? 'mh-camp-yn__btn--active' : ''}`}
                      onClick={() => setNotePrivate(true)}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      className={`mh-camp-yn__btn ${!notePrivate ? 'mh-camp-yn__btn--active' : ''}`}
                      onClick={() => setNotePrivate(false)}
                    >
                      No
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="mh-camp-modal__footer">
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--secondary"
                onClick={() => setEditingNote(null)}
              >
                Cancel
              </button>
              <div style={{ display: 'flex', gap: '0.6rem' }}>
                {editingNote !== 'new' && (
                  <button
                    type="button"
                    className="mh-camp-btn mh-camp-btn--danger"
                    onClick={() => setDeleteNoteConfirmOpen(true)}
                  >
                    Delete
                  </button>
                )}
                <button
                  type="button"
                  className="mh-camp-btn mh-camp-btn--primary"
                  disabled={!noteTitle.trim() || state.isSaving}
                  onClick={() => void handleSaveNote()}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Delete Note Confirm */}
      {deleteNoteConfirmOpen && (
        <div className="mh-camp-modal-backdrop" role="dialog" aria-modal="true">
          <div className="mh-camp-modal">
            <div className="mh-camp-modal__head">
              <h3>Delete Recap</h3>
            </div>
            <div className="mh-camp-modal__body">
              <p>Are you sure you want to delete the recap?</p>
            </div>
            <div className="mh-camp-modal__footer">
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--secondary"
                onClick={() => setDeleteNoteConfirmOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--danger"
                disabled={state.isSaving}
                onClick={() => void handleConfirmDeleteNote()}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
