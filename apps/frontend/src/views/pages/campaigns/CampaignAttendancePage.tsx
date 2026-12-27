import type { AttendanceSessionDto, AttendanceStatus, UserDto } from '@magpies-hoard/domain';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { CampaignSnapshot, CampaignViewModel } from '../../../viewmodels/campaignViewModel';

export interface CampaignAttendancePageProps {
  user: UserDto | null;
  vm: CampaignViewModel;
  state: CampaignSnapshot;
  onOpenSignIn: () => void;
}

function formatIsoDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y.slice(-2)}`;
}

export function CampaignAttendancePage({
  user,
  vm,
  state,
  onOpenSignIn,
}: CampaignAttendancePageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [draft, setDraft] = useState<Record<string, AttendanceStatus | undefined>>({});
  const [sortNewest, setSortNewest] = useState(true);
  const [viewingSession, setViewingSession] = useState<AttendanceSessionDto | null>(null);

  useEffect(() => {
    if (id && user) {
      void vm.loadAttendance(id);
    }
  }, [id, user, vm]);

  const campaign = state.activeCampaign?.id === id ? state.activeCampaign : null;
  const players = useMemo(() => {
    if (!campaign) return [];
    const nonDm = campaign.members.filter((m) => m.role !== 'dm');
    return nonDm.length > 0 ? nonDm : campaign.members;
  }, [campaign]);

  const sortedSessions = useMemo(() => {
    return [...state.attendanceSessions].sort((a, b) => {
      const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return sortNewest ? diff : -diff;
    });
  }, [state.attendanceSessions, sortNewest]);

  if (!user) {
    return (
      <main className="mh-camp-page">
        <section className="mh-camp-empty">
          <h2>Sign in to manage attendance</h2>
          <button type="button" className="mh-camp-btn mh-camp-btn--primary" onClick={onOpenSignIn}>
            Sign in
          </button>
        </section>
      </main>
    );
  }

  const toggleStatus = (userId: string, status: AttendanceStatus) => {
    setDraft((prev) => ({
      ...prev,
      [userId]: prev[userId] === status ? undefined : status,
    }));
  };

  const handleCancel = () => {
    setDraft({});
    if (id) navigate(`/campaigns/${id}`);
  };

  const handleAddAttendance = async () => {
    if (!id) return;
    const entries = Object.entries(draft)
      .filter((pair): pair is [string, AttendanceStatus] => Boolean(pair[1]))
      .map(([userId, status]) => ({ userId, status }));
    if (entries.length === 0) return;

    const ok = await vm.createAttendance(id, { entries });
    if (ok) {
      setDraft({});
    }
  };

  const markedCount = Object.values(draft).filter(Boolean).length;

  return (
    <main className="mh-camp-page">
      <header className="mh-camp-header">
        <div>
          <Link
            to={id ? `/campaigns/${id}` : '/campaigns'}
            className="mh-camp-btn mh-camp-btn--ghost mh-camp-btn--sm"
            style={{ paddingLeft: 0, marginBottom: '0.35rem' }}
          >
            ← Back to Campaign
          </Link>
          <h1 className="mh-camp-title">Attendance</h1>
          <p className="mh-camp-subtitle">
            {campaign ? `${campaign.name} — ` : ''}Mark today&apos;s session roll call or inspect
            previous sessions.
          </p>
        </div>
      </header>

      {state.error && (
        <div className="mh-camp-error" role="alert">
          {state.error}
        </div>
      )}

      <div className="mh-camp-att-layout">
        <section className="mh-camp-panel">
          <div className="mh-camp-panel__head">
            <h2 className="mh-camp-panel__title">Session Roll Call</h2>
            <span className="mh-camp-pill mh-camp-pill--gold">
              {formatIsoDate(new Date().toISOString().slice(0, 10))}
            </span>
          </div>

          <table className="mh-camp-att-table">
            <thead>
              <tr>
                <th>Player Name</th>
                <th className="center">Present</th>
                <th className="center">Not present</th>
                <th className="center">Sick / Event</th>
              </tr>
            </thead>
            <tbody>
              {players.map((member) => {
                const st = draft[member.userId];
                return (
                  <tr key={member.userId}>
                    <td style={{ fontWeight: 500 }}>{member.displayName}</td>
                    <td className="center">
                      <button
                        type="button"
                        aria-label={`${member.displayName} Present`}
                        className={`mh-camp-att-check ${st === 'present' ? 'mh-camp-att-check--present' : ''}`}
                        onClick={() => toggleStatus(member.userId, 'present')}
                      >
                        ✓
                      </button>
                    </td>
                    <td className="center">
                      <button
                        type="button"
                        aria-label={`${member.displayName} Not present`}
                        className={`mh-camp-att-check ${st === 'not_present' ? 'mh-camp-att-check--absent' : ''}`}
                        onClick={() => toggleStatus(member.userId, 'not_present')}
                      >
                        ✕
                      </button>
                    </td>
                    <td className="center">
                      <button
                        type="button"
                        aria-label={`${member.displayName} Sick or Event`}
                        className={`mh-camp-att-check ${st === 'sick_event' ? 'mh-camp-att-check--sick' : ''}`}
                        onClick={() => toggleStatus(member.userId, 'sick_event')}
                      >
                        !
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: '1.25rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--mh-border)',
            }}
          >
            <button
              type="button"
              className="mh-camp-btn mh-camp-btn--secondary"
              onClick={handleCancel}
            >
              Cancel
            </button>
            <button
              type="button"
              className="mh-camp-btn mh-camp-btn--primary"
              disabled={markedCount === 0 || state.isSaving}
              onClick={() => void handleAddAttendance()}
            >
              Add Attendance
            </button>
          </div>
        </section>

        <section className="mh-camp-panel">
          <div className="mh-camp-panel__head">
            <h2 className="mh-camp-panel__title">Attendance Log</h2>
            <button
              type="button"
              className="mh-camp-btn mh-camp-btn--ghost mh-camp-btn--sm"
              onClick={() => setSortNewest((prev) => !prev)}
            >
              {sortNewest ? 'Newest ↓' : 'Oldest ↑'}
            </button>
          </div>
          <div className="mh-camp-att-log mh-camp-scroll">
            {sortedSessions.length === 0 ? (
              <p style={{ color: 'var(--mh-text-muted)', textAlign: 'center', padding: '1.5rem' }}>
                No attendance logged yet.
              </p>
            ) : (
              sortedSessions.map((session) => (
                <button
                  key={session.id}
                  type="button"
                  className="mh-camp-att-log-row"
                  onClick={() => setViewingSession(session)}
                >
                  <span style={{ fontWeight: 700, color: 'var(--mh-gold)' }}>
                    {formatIsoDate(session.sessionDate)}
                  </span>
                  <span>
                    {session.presentCount}/{session.totalCount} players were present
                  </span>
                </button>
              ))
            )}
          </div>
        </section>
      </div>

      {viewingSession && (
        <div className="mh-camp-modal-backdrop" role="dialog" aria-modal="true">
          <div className="mh-camp-modal">
            <div className="mh-camp-modal__head">
              <h3>
                Attendance —{' '}
                <span style={{ color: 'var(--mh-gold)' }}>
                  {formatIsoDate(viewingSession.sessionDate)}
                </span>
              </h3>
            </div>
            <div className="mh-camp-modal__body">
              <table className="mh-camp-att-table">
                <thead>
                  <tr>
                    <th>Player Name</th>
                    <th className="center">Present</th>
                    <th className="center">Not present</th>
                    <th className="center">Sick / Event</th>
                  </tr>
                </thead>
                <tbody>
                  {viewingSession.entries.map((entry) => (
                    <tr key={entry.userId}>
                      <td style={{ fontWeight: 500 }}>{entry.displayName}</td>
                      <td className="center">
                        <span
                          className={`mh-camp-att-check ${entry.status === 'present' ? 'mh-camp-att-check--present' : ''}`}
                          style={{ cursor: 'default' }}
                        >
                          ✓
                        </span>
                      </td>
                      <td className="center">
                        <span
                          className={`mh-camp-att-check ${entry.status === 'not_present' ? 'mh-camp-att-check--absent' : ''}`}
                          style={{ cursor: 'default' }}
                        >
                          ✕
                        </span>
                      </td>
                      <td className="center">
                        <span
                          className={`mh-camp-att-check ${entry.status === 'sick_event' ? 'mh-camp-att-check--sick' : ''}`}
                          style={{ cursor: 'default' }}
                        >
                          !
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mh-camp-modal__footer" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="mh-camp-btn mh-camp-btn--secondary"
                onClick={() => setViewingSession(null)}
              >
                Back
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
