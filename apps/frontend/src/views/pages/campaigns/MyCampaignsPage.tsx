import type { UserDto } from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { CampaignSnapshot, CampaignViewModel } from '../../../viewmodels/campaignViewModel';

export interface MyCampaignsPageProps {
  user: UserDto | null;
  authLoading: boolean;
  vm: CampaignViewModel;
  state: CampaignSnapshot;
  onOpenSignIn: () => void;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function extractInviteCode(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const match = /\/campaigns\/join\/([^/?#\s]+)/i.exec(trimmed);
  if (match?.[1]) return match[1];
  return trimmed;
}

export function MyCampaignsPage({
  user,
  authLoading,
  vm,
  state,
  onOpenSignIn,
}: MyCampaignsPageProps) {
  const navigate = useNavigate();
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [inviteInput, setInviteInput] = useState('');

  useEffect(() => {
    if (user) {
      void vm.loadCampaigns();
    }
  }, [user, vm]);

  const isSignedOut = !authLoading && !user;
  const deleteTarget = state.campaigns.find((c) => c.id === deleteTargetId) ?? null;

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    await vm.deleteCampaign(deleteTargetId);
    setDeleteTargetId(null);
  };

  const handleSubmitJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const code = extractInviteCode(inviteInput);
    if (!code) return;
    setJoinModalOpen(false);
    setInviteInput('');
    navigate(`/campaigns/join/${encodeURIComponent(code)}`);
  };

  return (
    <main className="mh-camp-page">
      <header className="mh-camp-header">
        <div>
          <h1 className="mh-camp-title">My Campaigns</h1>
          <p className="mh-camp-subtitle">
            Manage your private tabletop campaigns, invite players with a link or QR code, and keep
            session recaps in one place.
          </p>
        </div>
        {user && (
          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="mh-camp-btn mh-camp-btn--secondary"
              onClick={() => setJoinModalOpen(true)}
            >
              Join Campaign
            </button>
            <Link to="/campaigns/new" className="mh-camp-btn mh-camp-btn--primary">
              + Create Campaign
            </Link>
          </div>
        )}
      </header>

      {state.error && (
        <div className="mh-camp-error" role="alert">
          {state.error}
        </div>
      )}

      {isSignedOut ? (
        <section className="mh-camp-empty" aria-label="Sign in required">
          <h2>Sign in to view your campaigns</h2>
          <p>
            Create a private campaign as Dungeon Master or join your group using an invite link or
            QR code.
          </p>
          <button type="button" className="mh-camp-btn mh-camp-btn--primary" onClick={onOpenSignIn}>
            Sign in
          </button>
        </section>
      ) : (
        <>
          <div className="mh-camp-tab-pill">
            <span>All Campaigns</span>
            <span className="mh-camp-tab-pill__count">{state.campaigns.length}</span>
          </div>

          {state.isLoading && state.campaigns.length === 0 ? (
            <section className="mh-camp-empty">
              <p>Loading your campaigns…</p>
            </section>
          ) : state.campaigns.length === 0 ? (
            <section className="mh-camp-empty">
              <h2>Join or create a campaign to start your journey</h2>
              <p>
                Create a new campaign as Dungeon Master — or paste your DM&apos;s invite link /
                invite code (or scan their QR code) to join an existing table.
              </p>
              <div
                style={{
                  display: 'flex',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                }}
              >
                <button
                  type="button"
                  className="mh-camp-btn mh-camp-btn--secondary"
                  onClick={() => setJoinModalOpen(true)}
                >
                  Join Campaign
                </button>
                <Link to="/campaigns/new" className="mh-camp-btn mh-camp-btn--primary">
                  Create a new campaign
                </Link>
              </div>
            </section>
          ) : (
            <div className="mh-camp-grid">
              {state.campaigns.map((campaign) => {
                const isDm = campaign.userRole === 'dm';
                return (
                  <article key={campaign.id} className="mh-camp-card">
                    <div className="mh-camp-card__body">
                      <div className="mh-camp-card__top">
                        <h2 className="mh-camp-card__name">{campaign.name}</h2>
                        <span
                          className={`mh-camp-pill ${isDm ? 'mh-camp-pill--gold' : 'mh-camp-pill--sage'}`}
                        >
                          {isDm ? 'DM' : 'Player'}
                        </span>
                      </div>
                      <div className="mh-camp-card__meta">
                        <span>Campaign started: {formatDate(campaign.createdAt)}</span>
                        <span>
                          Your role: {isDm ? 'DM' : 'Player'} · DM:{' '}
                          <strong style={{ color: 'var(--mh-text-primary)' }}>
                            {campaign.dmDisplayName}
                          </strong>
                        </span>
                      </div>
                      <div className="mh-camp-card__stat">
                        <span style={{ color: 'var(--mh-text-muted)' }}>Players</span>
                        <strong>{campaign.playerCount}</strong>
                      </div>
                    </div>
                    <div className="mh-camp-card__footer">
                      <Link
                        to={`/campaigns/${campaign.id}`}
                        className="mh-camp-btn mh-camp-btn--secondary mh-camp-btn--sm"
                      >
                        View Campaign
                      </Link>
                      {isDm ? (
                        <button
                          type="button"
                          className="mh-camp-btn mh-camp-btn--danger mh-camp-btn--sm"
                          onClick={() => setDeleteTargetId(campaign.id)}
                        >
                          Delete Campaign
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="mh-camp-btn mh-camp-btn--ghost mh-camp-btn--sm"
                          onClick={() => void vm.leaveCampaign(campaign.id)}
                        >
                          Leave Campaign
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {joinModalOpen && (
        <div className="mh-camp-modal-backdrop" role="dialog" aria-modal="true">
          <form className="mh-camp-modal" onSubmit={handleSubmitJoin}>
            <div className="mh-camp-modal__head">
              <h3>Join a Campaign</h3>
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--ghost mh-camp-btn--sm"
                onClick={() => setJoinModalOpen(false)}
              >
                Close
              </button>
            </div>
            <div className="mh-camp-modal__body">
              <p style={{ color: 'var(--mh-text-muted)', fontSize: '0.88rem', marginTop: 0 }}>
                Paste the invite link or invite code your DM shared with you (or scan their QR code
                with your phone).
              </p>
              <div className="mh-camp-field">
                <label htmlFor="join-invite-input">Invite Link or Code</label>
                <input
                  id="join-invite-input"
                  type="text"
                  autoFocus
                  className="mh-camp-input"
                  placeholder="e.g. mh-8492a1b2c3 or http://.../campaigns/join/mh-..."
                  value={inviteInput}
                  onChange={(e) => setInviteInput(e.target.value)}
                />
              </div>
            </div>
            <div className="mh-camp-modal__footer">
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--secondary"
                onClick={() => setJoinModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="mh-camp-btn mh-camp-btn--primary"
                disabled={!extractInviteCode(inviteInput)}
              >
                Find Campaign
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div className="mh-camp-modal-backdrop" role="dialog" aria-modal="true">
          <div className="mh-camp-modal">
            <div className="mh-camp-modal__head">
              <h3>Delete Campaign</h3>
            </div>
            <div className="mh-camp-modal__body">
              <p>
                Are you sure you want to delete{' '}
                <strong style={{ color: 'var(--mh-gold)' }}>{deleteTarget.name}</strong>?
              </p>
              <p
                style={{ color: 'var(--mh-text-muted)', fontSize: '0.85rem', marginTop: '0.5rem' }}
              >
                Players&apos; characters will stay safely in their personal character libraries and
                will not be deleted.
              </p>
            </div>
            <div className="mh-camp-modal__footer">
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--secondary"
                onClick={() => setDeleteTargetId(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--danger"
                disabled={state.isSaving}
                onClick={() => void handleConfirmDelete()}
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
