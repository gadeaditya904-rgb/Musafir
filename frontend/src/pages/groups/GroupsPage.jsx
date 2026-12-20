import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Plus, ArrowRight, Luggage } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { groupService } from '../../services/groups/groupService';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge, StatusBadge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import { CardSkeleton } from '../../components/common/Skeleton';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { formatDateTime } from '../../utils/formatters';

export function GroupsPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [creating, setCreating] = useState(false);

  const loadGroups = async () => {
    if (!profile?.user_id) return;
    setLoading(true);
    setError('');
    try {
      const data = await groupService.listUserGroups(profile.user_id);
      setGroups(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGroups();
  }, [profile?.user_id]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) {
      showToast('Group name is required.', 'warning');
      return;
    }
    setCreating(true);
    try {
      await groupService.createGroup({
        owner_user_id: profile.user_id,
        group_name: groupName,
      });
      setGroupName('');
      setCreateOpen(false);
      showToast('Travel group created with OWNER membership.', 'success');
      await loadGroups();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="anim-fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Group Trip Planning</h1>
          <p className="page-subtitle">
            Manage <code>GROUP</code>, <code>GROUP_MEMBERSHIP</code>, and <code>GROUP_TRIP</code> entities.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
          <Plus size={15} /> Create Group
        </Button>
      </div>

      {loading ? (
        <CardSkeleton count={2} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadGroups} />
      ) : groups.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No travel groups yet"
          description="Create a winter travel group to manage members and link shared trips."
          action={<Button onClick={() => setCreateOpen(true)}>Create First Group</Button>}
        />
      ) : (
        <div className="grid-cards-3">
          {groups.map((grp) => (
            <Card key={grp.group_id} interactive style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <StatusBadge status={grp.group_status} />
                <StatusBadge status={grp.my_role} />
              </div>
              <h2 style={{ fontSize: '1.18rem' }}>{grp.group_name}</h2>
              <div style={{ display: 'flex', gap: 16, fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Users size={15} color="var(--color-secondary-dark)" />
                  {grp.member_count} active member(s)
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Luggage size={15} color="var(--color-accent-dark)" />
                  {grp.trip_count} linked trip(s)
                </span>
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--color-text-light)' }}>
                Created: {formatDateTime(grp.created_at)}
              </div>
              <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                <Link to={`/groups/${grp.group_id}`}>
                  <Button variant="primary" size="sm" style={{ width: '100%' }}>
                    Manage Group & Trips <ArrowRight size={14} />
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New Travel Group"
      >
        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Input
            label="Group Name (group_name)"
            required
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="e.g. Kashmir Ski Squad 2027"
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? 'Creating...' : 'Create Group'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
