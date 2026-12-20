import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, UserPlus, Link2, Users, Luggage, Wallet, CalendarRange } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { groupService } from '../../services/groups/groupService';
import { userService } from '../../services/users/userService';
import { tripService } from '../../services/trips/tripService';
import { HoldToConfirmButton, SkeletonHandoff } from '../../components/animations';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge, StatusBadge } from '../../components/common/Badge';
import { Select } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import { ErrorState } from '../../components/common/ErrorState';
import { formatDate, formatDateTime, formatMoney } from '../../utils/formatters';

export function GroupDetailsPage() {
  const { groupId } = useParams();
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [details, setDetails] = useState(null);
  const [directoryUsers, setDirectoryUsers] = useState([]);
  const [myTrips, setMyTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [memberOpen, setMemberOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [memberRole, setMemberRole] = useState('MEMBER');
  const [memberStatus, setMemberStatus] = useState('ACTIVE');

  const [linkOpen, setLinkOpen] = useState(false);
  const [selectedTripId, setSelectedTripId] = useState('');

  const loadDetails = async () => {
    setLoading(true);
    setError('');
    try {
      const [res, users, trips] = await Promise.all([
        groupService.getGroupDetails(groupId),
        userService.listMockDirectoryUsers(),
        tripService.listUserTrips(profile.user_id),
      ]);
      if (!res) throw new Error('Group not found.');
      setDetails(res);
      setDirectoryUsers(users);
      setMyTrips(trips);
      if (users.length > 0) setSelectedUserId(users[0].user_id);
      if (trips.length > 0) setSelectedTripId(trips[0].trip_id);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [groupId]);

  const handleAddMember = async (e) => {
    e.preventDefault();
    try {
      await groupService.addGroupMember({
        group_id: groupId,
        user_id: selectedUserId,
        actor_user_id: profile.user_id,
        membership_role: memberRole,
        membership_status: memberStatus,
      });
      setMemberOpen(false);
      showToast('Group membership added.', 'success');
      await loadDetails();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRemoveMember = async (member) => {
    try {
      await groupService.removeGroupMember({
        group_id: groupId,
        user_id: member.user_id,
      });
      showToast(`Removed ${member.profile_name} from group.`, 'info');
      await loadDetails();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleLinkTrip = async (e) => {
    e.preventDefault();
    try {
      await groupService.linkGroupTrip({
        group_id: groupId,
        trip_id: selectedTripId,
        created_by: profile.user_id,
      });
      setLinkOpen(false);
      showToast('Trip linked to group via GROUP_TRIP entity.', 'success');
      await loadDetails();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (error) return <ErrorState message={error} onRetry={loadDetails} />;

  const group = details?.group;
  const members = details?.members || [];
  const groupTrips = details?.groupTrips || [];
  const activeMembersCount = Math.max(
    1,
    members.filter((m) => m.membership_status === 'ACTIVE').length
  );

  return (
    <SkeletonHandoff loading={loading} skeletonCount={2}>
      {group && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <Link to="/groups">
              <Button variant="ghost" size="sm">
                <ArrowLeft size={16} /> Back to Groups
              </Button>
            </Link>
            <div style={{ display: 'flex', gap: 10 }}>
              <Button variant="outline" size="sm" onClick={() => setMemberOpen(true)}>
                <UserPlus size={15} /> Add Member
              </Button>
              <Button variant="primary" size="sm" onClick={() => setLinkOpen(true)}>
                <Link2 size={15} /> Link Group Trip
              </Button>
            </div>
          </div>

          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <h1 style={{ fontSize: '1.6rem' }}>{group.group_name}</h1>
                  <StatusBadge status={group.group_status} />
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
                  <code>group_id</code>: {group.group_id} · <code>owner_user_id</code>:{' '}
                  <code>{group.owner_user_id}</code>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <Badge variant="glacier">
                  <Users size={13} /> {members.length} Members
                </Badge>
                <Badge variant="gold">
                  <Luggage size={13} /> {groupTrips.length} Group Trips
                </Badge>
              </div>
            </div>
          </Card>

          <div className="grid-cards-2">
            {/* Members List with Hold-to-Remove */}
            <Card title="Group Members (GROUP_MEMBERSHIP)">
              <div className="wt-table-wrap">
                <table className="wt-table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((m) => (
                      <tr key={m.user_id}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{m.profile_name}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                            {m.profile_email}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--color-text-light)' }}>
                            {m.joined_at ? `Joined ${formatDateTime(m.joined_at)}` : 'Invited'}
                          </div>
                        </td>
                        <td>
                          <StatusBadge status={m.membership_role} />
                        </td>
                        <td>
                          <StatusBadge status={m.membership_status} />
                        </td>
                        <td>
                          {m.membership_role === 'OWNER' ? (
                            <span style={{ fontSize: '0.76rem', color: 'var(--color-text-light)' }}>
                              Owner
                            </span>
                          ) : (
                            <HoldToConfirmButton
                              size="sm"
                              variant="outline"
                              holdingLabel="Hold..."
                              onConfirm={() => handleRemoveMember(m)}
                            >
                              Hold to Remove
                            </HoldToConfirmButton>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Shared Trips & Per-Member Expense Split Overview */}
            <Card title="Shared Trips & Expense Overview (GROUP_TRIP)">
              {groupTrips.length === 0 ? (
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
                  No trips linked to this group yet. Click "Link Group Trip" above to connect one.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {groupTrips.map((gt) => {
                    const trip = gt.trip;
                    const splitPerMember = trip
                      ? Math.round(Number(trip.total_budget || 0) / activeMembersCount)
                      : 0;
                    return (
                      <div
                        key={gt.group_trip_id}
                        style={{
                          padding: 15,
                          borderRadius: 12,
                          border: '1px solid var(--color-border)',
                          background: 'var(--color-surface-subtle)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                          <div>
                            <div style={{ fontWeight: 700, color: 'var(--color-heading)', fontSize: '1rem' }}>
                              {trip?.trip_name || gt.trip_id}
                            </div>
                            <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: 2 }}>
                              {trip
                                ? `${formatDate(trip.start_date)} – ${formatDate(trip.end_date)} · Total Budget: ${formatMoney(
                                    trip.total_budget,
                                    trip.currency
                                  )}`
                                : gt.trip_id}
                            </div>
                          </div>
                          <Badge variant="glacier">
                            <Wallet size={12} /> ~{formatMoney(splitPerMember, trip?.currency || 'INR')}/member
                          </Badge>
                        </div>

                        {trip && (
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <Link to={`/trips/${gt.trip_id}`}>
                              <Button variant="primary" size="sm">
                                Trip Overview
                              </Button>
                            </Link>
                            <Link to={`/trips/${gt.trip_id}/itinerary`}>
                              <Button variant="outline" size="sm">
                                <CalendarRange size={13} /> Shared Itinerary
                              </Button>
                            </Link>
                            <Link to={`/trips/${gt.trip_id}/budget`}>
                              <Button variant="outline" size="sm">
                                <Wallet size={13} /> Shared Budget
                              </Button>
                            </Link>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>

          <Modal
            open={memberOpen}
            onClose={() => setMemberOpen(false)}
            title="Add Member to Group"
          >
            <form onSubmit={handleAddMember} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <Select
                label="Select User (WT_Users_dev)"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
              >
                {directoryUsers.map((u) => (
                  <option key={u.user_id} value={u.user_id}>
                    {u.full_name} ({u.email})
                  </option>
                ))}
              </Select>
              <div className="form-grid-2">
                <Select
                  label="Membership Role"
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value)}
                  options={[
                    { value: 'MEMBER', label: 'MEMBER' },
                    { value: 'ADMIN', label: 'ADMIN' },
                  ]}
                />
                <Select
                  label="Membership Status"
                  value={memberStatus}
                  onChange={(e) => setMemberStatus(e.target.value)}
                  options={[
                    { value: 'ACTIVE', label: 'ACTIVE' },
                    { value: 'INVITED', label: 'INVITED' },
                  ]}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <Button variant="outline" onClick={() => setMemberOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Add Member</Button>
              </div>
            </form>
          </Modal>

          <Modal
            open={linkOpen}
            onClose={() => setLinkOpen(false)}
            title="Link Trip to Group (GROUP_TRIP)"
          >
            <form onSubmit={handleLinkTrip} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <Select
                label="Select Trip"
                value={selectedTripId}
                onChange={(e) => setSelectedTripId(e.target.value)}
              >
                {myTrips.map((t) => (
                  <option key={t.trip_id} value={t.trip_id}>
                    {t.trip_name} ({formatDate(t.start_date)})
                  </option>
                ))}
              </Select>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <Button variant="outline" onClick={() => setLinkOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Link Trip</Button>
              </div>
            </form>
          </Modal>
        </div>
      )}
    </SkeletonHandoff>
  );
}
