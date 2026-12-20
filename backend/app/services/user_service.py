"""User profile and preferences service."""

from typing import Any, Dict, List

from backend.app.core.exceptions import NotFoundError
from backend.app.database.constants import StaticSK
from backend.app.database.keys import user_pk
from backend.app.database.models import omit_absent, utc_now_iso
from backend.app.database.repository import WinterTripRepository
from backend.app.schemas.user import UserPreferencesUpdate, UserProfileUpdate


class UserService:
    def __init__(self, repo: WinterTripRepository):
        self.repo = repo

    def get_profile_and_preferences(self, user_id: str) -> Dict[str, Any]:
        bundle = self.repo.get_user_profile_and_preferences(user_id)
        if not bundle.get("profile"):
            raise NotFoundError("User profile not found.")
        return bundle

    def update_profile(self, user_id: str, payload: UserProfileUpdate) -> Dict[str, Any]:
        current = self.repo.get_user_profile(user_id)
        if not current:
            raise NotFoundError("User profile not found.")

        updates = omit_absent(
            {
                "full_name": payload.full_name.strip() if payload.full_name else None,
                "phone": payload.phone.strip() if payload.phone is not None else None,
                "country": payload.country.upper() if payload.country else None,
                "preferred_currency": (
                    payload.preferred_currency.upper()
                    if payload.preferred_currency
                    else None
                ),
                "updated_at": utc_now_iso(),
                "updated_by": user_id,
                "item_version": int(current.get("item_version", 1)) + 1,
            }
        )
        merged = {**current, **updates}
        self.repo.users_table().put_item(
            Item=self.repo._serialize_item(merged)
        )
        return merged

    def update_preferences(
        self, user_id: str, payload: UserPreferencesUpdate
    ) -> Dict[str, Any]:
        current = self.repo.get_user_preferences(user_id)
        if not current:
            raise NotFoundError("User preferences not found.")

        notif = current.get("notification_preferences", {})
        if payload.notification_preferences:
            notif = {**notif, **payload.notification_preferences}

        updates = omit_absent(
            {
                "preferred_climate": payload.preferred_climate,
                "travel_style": payload.travel_style,
                "budget_category": payload.budget_category,
                "notification_preferences": notif,
                "updated_at": utc_now_iso(),
                "updated_by": user_id,
                "item_version": int(current.get("item_version", 1)) + 1,
            }
        )
        merged = {**current, **updates}
        self.repo.users_table().put_item(
            Item=self.repo._serialize_item(merged)
        )
        return merged

    def list_users_for_caller(self, caller_user_id: str) -> List[Dict[str, Any]]:
        profile = self.repo.get_user_profile(caller_user_id)
        return [profile] if profile else []
