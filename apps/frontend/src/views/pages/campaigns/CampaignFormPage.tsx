import type { UserDto } from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { CampaignSnapshot, CampaignViewModel } from '../../../viewmodels/campaignViewModel';

export interface CampaignFormPageProps {
  mode: 'create' | 'edit';
  user: UserDto | null;
  vm: CampaignViewModel;
  state: CampaignSnapshot;
  onOpenSignIn: () => void;
}

export function CampaignFormPage({ mode, user, vm, state, onOpenSignIn }: CampaignFormPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sharedHomebrewEnabled, setSharedHomebrewEnabled] = useState(true);
  const [attendanceEnabled, setAttendanceEnabled] = useState(true);
  const [allowPlayersViewSheets, setAllowPlayersViewSheets] = useState(true);
  const [createdCampaignId, setCreatedCampaignId] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (mode === 'edit' && id && user) {
      void vm.loadCampaignDetail(id).then((detail) => {
        if (detail) {
          setName(detail.name);
          setDescription(detail.description);
          setSharedHomebrewEnabled(detail.sharedHomebrewEnabled);
          setAttendanceEnabled(detail.attendanceEnabled);
          setAllowPlayersViewSheets(detail.allowPlayersViewSheets);
        }
      });
    }
  }, [mode, id, user, vm]);

  if (!user) {
    return (
      <main className="mh-camp-page">
        <section className="mh-camp-empty">
          <h2>Sign in to {mode === 'edit' ? 'edit' : 'create'} a campaign</h2>
          <button type="button" className="mh-camp-btn mh-camp-btn--primary" onClick={onOpenSignIn}>
            Sign in
          </button>
        </section>
      </main>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    const payload = {
      name: trimmedName,
      description: description.trim(),
      sharedHomebrewEnabled,
      attendanceEnabled,
      allowPlayersViewSheets,
    };

    if (mode === 'edit' && id) {
      const updated = await vm.updateCampaign(id, payload);
      if (updated) {
        navigate(`/campaigns/${updated.id}`);
      }
    } else {
      const created = await vm.createCampaign(payload);
      if (created) {
        setCreatedCampaignId(created.id);
      }
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    const ok = await vm.deleteCampaign(id);
    if (ok) {
      navigate('/campaigns');
    }
  };

  return (
    <main className="mh-camp-page">
      <div className="mh-camp-form-wrap">
        <header className="mh-camp-header">
          <div>
            <button
              type="button"
              className="mh-camp-btn mh-camp-btn--ghost mh-camp-btn--sm"
              style={{ paddingLeft: 0, marginBottom: '0.35rem' }}
              onClick={() => navigate(mode === 'edit' && id ? `/campaigns/${id}` : '/campaigns')}
            >
              ← Back
            </button>
            <h1 className="mh-camp-title">
              {mode === 'edit' ? 'Edit Campaign' : 'Create Campaign'}
            </h1>
            <p className="mh-camp-subtitle">
              {mode === 'edit'
                ? 'Update your campaign settings and description.'
                : 'Your campaign is private by default. After creating it, share the invite link or QR code with your players.'}
            </p>
          </div>
          {mode === 'edit' && (
            <button
              type="button"
              className="mh-camp-btn mh-camp-btn--danger"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              Delete campaign
            </button>
          )}
        </header>

        {state.error && (
          <div className="mh-camp-error" role="alert">
            {state.error}
          </div>
        )}

        <form className="mh-camp-form-card" onSubmit={(e) => void handleSubmit(e)}>
          <div className="mh-camp-field" style={{ maxWidth: '30rem' }}>
            <label htmlFor="campaign-name">
              Name <span style={{ color: 'var(--mh-gold)' }}>*</span>
            </label>
            <input
              id="campaign-name"
              type="text"
              required
              maxLength={100}
              className="mh-camp-input"
              placeholder="e.g. Shadows of Ringsted"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="mh-camp-settings">
            <div className="mh-camp-setting-box">
              <div>
                <div className="mh-camp-setting-box__title">
                  Enable shared homebrew? <span style={{ color: 'var(--mh-gold)' }}>*</span>
                </div>
                <div className="mh-camp-setting-box__desc">
                  Allow players in this campaign to use shared private homebrew.
                </div>
              </div>
              <div className="mh-camp-yn" role="group" aria-label="Enable shared homebrew">
                <button
                  type="button"
                  className={`mh-camp-yn__btn ${sharedHomebrewEnabled ? 'mh-camp-yn__btn--active' : ''}`}
                  onClick={() => setSharedHomebrewEnabled(true)}
                >
                  Yes
                </button>
                <button
                  type="button"
                  className={`mh-camp-yn__btn ${!sharedHomebrewEnabled ? 'mh-camp-yn__btn--active' : ''}`}
                  onClick={() => setSharedHomebrewEnabled(false)}
                >
                  No
                </button>
              </div>
            </div>

            <div className="mh-camp-setting-box">
              <div>
                <div className="mh-camp-setting-box__title">Enable attendance?</div>
                <div className="mh-camp-setting-box__desc">
                  Track Present, Not present, and Sick / Event per session.
                </div>
              </div>
              <div className="mh-camp-yn" role="group" aria-label="Enable attendance">
                <button
                  type="button"
                  className={`mh-camp-yn__btn ${attendanceEnabled ? 'mh-camp-yn__btn--active' : ''}`}
                  onClick={() => setAttendanceEnabled(true)}
                >
                  Yes
                </button>
                <button
                  type="button"
                  className={`mh-camp-yn__btn ${!attendanceEnabled ? 'mh-camp-yn__btn--active' : ''}`}
                  onClick={() => setAttendanceEnabled(false)}
                >
                  No
                </button>
              </div>
            </div>

            <div className="mh-camp-setting-box">
              <div>
                <div className="mh-camp-setting-box__title">
                  Allow players to view each other&apos;s sheets?{' '}
                  <span style={{ color: 'var(--mh-gold)' }}>*</span>
                </div>
                <div className="mh-camp-setting-box__desc">
                  Shows &quot;View character&quot; on party members&apos; cards.
                </div>
              </div>
              <div
                className="mh-camp-yn"
                role="group"
                aria-label="Allow players to view each other's sheets"
              >
                <button
                  type="button"
                  className={`mh-camp-yn__btn ${allowPlayersViewSheets ? 'mh-camp-yn__btn--active' : ''}`}
                  onClick={() => setAllowPlayersViewSheets(true)}
                >
                  Yes
                </button>
                <button
                  type="button"
                  className={`mh-camp-yn__btn ${!allowPlayersViewSheets ? 'mh-camp-yn__btn--active' : ''}`}
                  onClick={() => setAllowPlayersViewSheets(false)}
                >
                  No
                </button>
              </div>
            </div>
          </div>

          <div className="mh-camp-field" style={{ marginBottom: '1.5rem' }}>
            <label htmlFor="campaign-description">Description</label>
            <textarea
              id="campaign-description"
              maxLength={2000}
              className="mh-camp-textarea"
              placeholder="Describe the setting, table rules, and what players can expect..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button
              type="button"
              className="mh-camp-btn mh-camp-btn--secondary"
              onClick={() => navigate(mode === 'edit' && id ? `/campaigns/${id}` : '/campaigns')}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="mh-camp-btn mh-camp-btn--primary"
              disabled={state.isSaving || !name.trim()}
            >
              {mode === 'edit' ? 'Save Changes' : 'Create Campaign'}
            </button>
          </div>
        </form>
      </div>

      {createdCampaignId && (
        <div className="mh-camp-modal-backdrop" role="dialog" aria-modal="true">
          <div className="mh-camp-modal">
            <div className="mh-camp-modal__head">
              <h3>Campaign Created!</h3>
            </div>
            <div className="mh-camp-modal__body" style={{ textAlign: 'center', padding: '2rem' }}>
              <h2 style={{ fontFamily: 'var(--mh-font-display)', fontSize: '1.5rem', margin: 0 }}>
                Would you like to view your new campaign immediately?
              </h2>
              <p style={{ color: 'var(--mh-text-muted)', marginTop: '0.6rem' }}>
                You can invite players with an invite link or QR code if you go view the campaign.
              </p>
            </div>
            <div className="mh-camp-modal__footer">
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--secondary"
                onClick={() => navigate('/campaigns')}
              >
                Maybe later
              </button>
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--primary"
                onClick={() => navigate(`/campaigns/${createdCampaignId}`)}
              >
                Yes! Take me there
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDeleteOpen && (
        <div className="mh-camp-modal-backdrop" role="dialog" aria-modal="true">
          <div className="mh-camp-modal">
            <div className="mh-camp-modal__head">
              <h3>Delete Campaign</h3>
            </div>
            <div className="mh-camp-modal__body">
              <p>Are you sure you want to delete this campaign?</p>
              <p
                style={{ color: 'var(--mh-text-muted)', fontSize: '0.85rem', marginTop: '0.5rem' }}
              >
                Characters assigned to this campaign will remain safely in their owners&apos;
                character libraries.
              </p>
            </div>
            <div className="mh-camp-modal__footer">
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--secondary"
                onClick={() => setConfirmDeleteOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--danger"
                disabled={state.isSaving}
                onClick={() => void handleDelete()}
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
