"""Shared FastAPI dependencies."""

from functools import lru_cache

from backend.app.database.repository import WinterTripRepository


@lru_cache
def _cached_repository() -> WinterTripRepository:
    return WinterTripRepository()


def get_repository() -> WinterTripRepository:
    return _cached_repository()
