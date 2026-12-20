"""Group travel management service."""

from typing import Any, Dict, List

from backend.app.core.exceptions import ForbiddenError, NotFoundError
from backend.app.database.constants import StaticSK
from backend.app.database.keys import group_member_sk, group_pk
from backend.app.database.repository import WinterTripRepository
from backend.app.schemas.group import (
    GroupCreateRequest,
    GroupMemberAddRequest,
    GroupTripLinkRequest,
)


class GroupService:
    def __init__(self, repo: WinterTripRepository):
        self.repo = repo

    def list_user_groups(self, caller_user_id: str) -> List[Dict[str, Any]]:
        memberships = self.repo.list_user_groups(caller_user_id)
        results: List[Dict[str, Any]] = []
        for m in memberships:
            gid = m.get("group_id")
            if not gid:
                continue
            group_resp = self.repo.users_table().get_item(
                Key={"PK": group_pk(gid), "SK": StaticSK.METADATA}
            )
            group = group_resp.get("Item")
            if not group:
                continue
            members = self.repo.list_group_members(gid)
            trips = self.repo.list_group_trips(gid)
            results.append(
                {
                    **group,
                    "member_count": len(
                        [x for x in members if x.get("membership_status") == "ACTIVE"]
                    ),
                    "trip_count": len(trips),
                    "my_role": m.get("membership_role", "MEMBER"),
                    "my_status": m.get("membership_status", "ACTIVE"),
                }
            )
        return results

    def get_group_details(
        self, group_id: str, caller_user_id: str
    ) -> Dict[str, Any]:
        group_resp = self.repo.users_table().get_item(
            Key={"PK": group_pk(group_id), "SK": StaticSK.METADATA}
        )
        group = group_resp.get("Item")
        if not group:
            raise NotFoundError("Group not found.")

        members = self.repo.list_group_members(group_id)
        if not any(
            m.get("user_id") == caller_user_id and m.get("membership_status") == "ACTIVE"
            for m in members
        ):
            raise ForbiddenError("You are not an active member of this group.")

        group_trips = self.repo.list_group_trips(group_id)
        return {"group": group, "members": members, "groupTrips": group_trips}

    def create_group(
        self, caller_user_id: str, payload: GroupCreateRequest
    ) -> Dict[str, Any]:
        return self.repo.create_group(
            owner_user_id=caller_user_id,
            group_name=payload.group_name.strip(),
        )

    def _require_owner(self, group_id: str, caller_user_id: str) -> None:
        members = self.repo.list_group_members(group_id)
        caller_member = next(
            (m for m in members if m.get("user_id") == caller_user_id), None
        )
        if not caller_member or caller_member.get("membership_role") != "OWNER":
            raise ForbiddenError("Only the group owner can perform this action.")

    def add_member(
        self, group_id: str, caller_user_id: str, payload: GroupMemberAddRequest
    ) -> Dict[str, Any]:
        self._require_owner(group_id, caller_user_id)
        return self.repo.add_group_member(
            group_id=group_id,
            user_id=payload.user_id,
            membership_role=payload.membership_role,
        )

    def remove_member(
        self, group_id: str, target_user_id: str, caller_user_id: str
    ) -> Dict[str, str]:
        self._require_owner(group_id, caller_user_id)
        if target_user_id == caller_user_id:
            raise ForbiddenError("Group owner cannot remove themselves.")
        self.repo.users_table().delete_item(
            Key={"PK": group_pk(group_id), "SK": group_member_sk(target_user_id)}
        )
        return {"removed": target_user_id}

    def link_trip(
        self, group_id: str, caller_user_id: str, payload: GroupTripLinkRequest
    ) -> Dict[str, Any]:
        self._require_owner(group_id, caller_user_id)
        self.repo.authorize_trip_access(payload.trip_id, caller_user_id)
        return self.repo.link_group_trip(
            group_id=group_id,
            trip_id=payload.trip_id,
            actor_user_id=caller_user_id,
        )
