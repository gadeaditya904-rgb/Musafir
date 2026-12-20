import { apiClient, USE_MOCK_DATA } from '../api/apiClient';
import { getMockDb, saveMockDb, simulateDelay } from '../../data/mock/mockStore';
import { newGroupId, newGroupTripId, utcNowIso } from '../../utils/idGenerator';
import { omitAbsent } from '../../utils/formatters';

export const groupService = {
  async listUserGroups(userId) {
    if (!USE_MOCK_DATA) {
      return apiClient.get('/groups', { params: { user_id: userId } });
    }
    await simulateDelay(110);
    const db = getMockDb();
    const myMemberships = db.groupMemberships.filter((m) => m.user_id === userId);
    const groupIds = new Set(myMemberships.map((m) => m.group_id));

    return db.groups
      .filter((g) => groupIds.has(g.group_id))
      .map((group) => {
        const members = db.groupMemberships.filter(
          (m) => m.group_id === group.group_id
        );
        const linkedTrips = db.groupTrips.filter(
          (gt) => gt.group_id === group.group_id
        );
        const myMembership = members.find((m) => m.user_id === userId);
        return {
          ...group,
          member_count: members.filter((m) => m.membership_status === 'ACTIVE').length,
          trip_count: linkedTrips.length,
          my_role: myMembership?.membership_role || 'MEMBER',
          my_status: myMembership?.membership_status || 'ACTIVE',
        };
      });
  },

  async getGroupDetails(groupId) {
    if (!USE_MOCK_DATA) {
      return apiClient.get(`/groups/${groupId}`);
    }
    await simulateDelay(100);
    const db = getMockDb();
    const group = db.groups.find((g) => g.group_id === groupId) || null;
    if (!group) return null;

    const rawMembers = db.groupMemberships.filter((m) => m.group_id === groupId);
    const members = rawMembers.map((m) => {
      const profile = db.userProfiles.find((u) => u.user_id === m.user_id);
      return {
        ...m,
        profile_name: profile?.full_name || m.user_id,
        profile_email: profile?.email || '—',
      };
    });

    const rawGroupTrips = db.groupTrips.filter((gt) => gt.group_id === groupId);
    const groupTrips = rawGroupTrips.map((gt) => {
      const trip = db.trips.find((t) => t.trip_id === gt.trip_id && !t.deleted_at);
      return { ...gt, trip };
    });

    return { group, members, groupTrips };
  },

  async createGroup({ owner_user_id, group_name }) {
    if (!USE_MOCK_DATA) {
      return apiClient.post('/groups', { group_name });
    }
    await simulateDelay(150);
    const db = getMockDb();
    const now = utcNowIso();
    const gid = newGroupId();
    const pk = `GROUP#${gid}`;

    const groupItem = omitAbsent({
      PK: pk,
      SK: 'METADATA',
      entity_type: 'GROUP',
      schema_version: 1,
      data_origin: 'SAMPLE',
      created_at: now,
      updated_at: now,
      updated_by: owner_user_id,
      item_version: 1,
      group_id: gid,
      group_name: group_name.trim(),
      owner_user_id,
      group_status: 'ACTIVE',
    });

    const ownerMembership = omitAbsent({
      PK: pk,
      SK: `MEMBER#${owner_user_id}`,
      entity_type: 'GROUP_MEMBERSHIP',
      schema_version: 1,
      data_origin: 'SAMPLE',
      created_at: now,
      updated_at: now,
      updated_by: owner_user_id,
      item_version: 1,
      group_id: gid,
      user_id: owner_user_id,
      membership_role: 'OWNER',
      membership_status: 'ACTIVE',
      joined_at: now,
      GSI1PK: `USER#${owner_user_id}`,
      GSI1SK: pk,
    });

    db.groups.unshift(groupItem);
    db.groupMemberships.push(ownerMembership);
    saveMockDb(db);
    return groupItem;
  },

  async addGroupMember({
    group_id,
    user_id,
    actor_user_id,
    membership_role = 'MEMBER',
    membership_status = 'ACTIVE',
  }) {
    if (!USE_MOCK_DATA) {
      return apiClient.post(`/groups/${group_id}/members`, {
        user_id,
        membership_role,
        membership_status,
      });
    }
    await simulateDelay(130);
    const db = getMockDb();
    const exists = db.groupMemberships.some(
      (m) => m.group_id === group_id && m.user_id === user_id
    );
    if (exists) {
      throw new Error('This user is already a member of the group.');
    }

    const now = utcNowIso();
    const pk = `GROUP#${group_id}`;
    const item = omitAbsent({
      PK: pk,
      SK: `MEMBER#${user_id}`,
      entity_type: 'GROUP_MEMBERSHIP',
      schema_version: 1,
      data_origin: 'SAMPLE',
      created_at: now,
      updated_at: now,
      updated_by: actor_user_id,
      item_version: 1,
      group_id,
      user_id,
      membership_role,
      membership_status,
      joined_at: membership_status === 'ACTIVE' ? now : undefined,
      GSI1PK: `USER#${user_id}`,
      GSI1SK: pk,
    });

    db.groupMemberships.push(item);
    saveMockDb(db);
    return item;
  },

  async removeGroupMember({ group_id, user_id }) {
    if (!USE_MOCK_DATA) {
      return apiClient.delete(`/groups/${group_id}/members/${user_id}`);
    }
    await simulateDelay(120);
    const db = getMockDb();
    const target = db.groupMemberships.find(
      (m) => m.group_id === group_id && m.user_id === user_id
    );
    if (!target) throw new Error('Membership not found.');
    if (target.membership_role === 'OWNER') {
      throw new Error('Group owner cannot be removed.');
    }
    db.groupMemberships = db.groupMemberships.filter(
      (m) => !(m.group_id === group_id && m.user_id === user_id)
    );
    saveMockDb(db);
    return { removed: true };
  },

  async linkGroupTrip({ group_id, trip_id, created_by }) {
    if (!USE_MOCK_DATA) {
      return apiClient.post(`/groups/${group_id}/trips`, { trip_id });
    }
    await simulateDelay(130);
    const db = getMockDb();
    const alreadyLinked = db.groupTrips.some(
      (gt) => gt.group_id === group_id && gt.trip_id === trip_id
    );
    if (alreadyLinked) {
      throw new Error('This trip is already linked to the group.');
    }

    const activeMembers = db.groupMemberships.filter(
      (m) => m.group_id === group_id && m.membership_status === 'ACTIVE'
    ).length;

    const now = utcNowIso();
    const gtId = newGroupTripId();
    const item = omitAbsent({
      PK: `TRIP#${trip_id}`,
      SK: `GROUPTRIP#${gtId}`,
      entity_type: 'GROUP_TRIP',
      schema_version: 1,
      data_origin: 'SAMPLE',
      created_at: now,
      updated_at: now,
      updated_by: created_by,
      item_version: 1,
      group_trip_id: gtId,
      group_id,
      trip_id,
      created_by,
      member_count: activeMembers || 1,
      group_status: 'ACTIVE',
      GSI2PK: `GROUP#${group_id}`,
      GSI2SK: `TRIP#${trip_id}`,
    });

    db.groupTrips.push(item);
    saveMockDb(db);
    return item;
  },
};
