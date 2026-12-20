"""API routes for AI Travel Package Brochure generation, editing, saving, and PDF export."""

import re
from typing import List, Optional

from fastapi import APIRouter, Depends
from fastapi.responses import Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from backend.app.ai.brochure_pdf import generate_brochure_pdf
from backend.app.ai.package_engine import PackageEngine
from backend.app.ai.package_schemas import AIPackageGenerateRequest, TravelPackageBrochure
from backend.app.ai.package_store import PackageStore
from backend.app.core.config import get_settings
from backend.app.core.exceptions import NotFoundError
from backend.app.core.security import AuthenticatedUser, get_current_user
from backend.app.database.repository import WinterTripRepository
from backend.app.dependencies import get_repository

router = APIRouter(prefix="/ai/packages", tags=["AI Travel Packages"])
_optional_bearer = HTTPBearer(auto_error=False)


def _get_pkg_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_optional_bearer),
) -> AuthenticatedUser:
    settings = get_settings()
    if not settings.cognito_configured:
        return AuthenticatedUser(user_id="dev_user", email="dev@wintertrip.ai")
    return get_current_user(credentials=credentials)


def _brochure_filename(brochure: TravelPackageBrochure) -> str:
    dest_clean = re.sub(r"[^A-Za-z0-9]+", "_", brochure.overview.destination.strip()).strip("_") or "Destination"
    return f"MUSAFIR_{dest_clean}_{brochure.overview.nights}Nights_{brochure.overview.days}Days.pdf"


class RegenerateItineraryPayload(BaseModel):
    brochure: TravelPackageBrochure
    instruction: str = ""


@router.post("/generate", response_model=TravelPackageBrochure)
def generate_travel_package(
    payload: AIPackageGenerateRequest,
    save: bool = True,
    caller: AuthenticatedUser = Depends(_get_pkg_user),
    repo: WinterTripRepository = Depends(get_repository),
):
    brochure = PackageEngine().generate(payload)
    if save:
        brochure = PackageStore(repo).save(caller.user_id, brochure)
    return brochure


@router.post("/regenerate-itinerary", response_model=TravelPackageBrochure)
def regenerate_package_itinerary(
    payload: RegenerateItineraryPayload,
    caller: AuthenticatedUser = Depends(_get_pkg_user),
):
    return PackageEngine().regenerate_itinerary_only(payload.brochure, payload.instruction)


@router.post("/pdf")
def export_package_pdf(
    brochure: TravelPackageBrochure,
    caller: AuthenticatedUser = Depends(_get_pkg_user),
):
    pdf_bytes = generate_brochure_pdf(brochure)
    filename = _brochure_filename(brochure)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "X-Brochure-Filename": filename,
        },
    )


@router.get("", response_model=List[TravelPackageBrochure])
def list_saved_packages(
    caller: AuthenticatedUser = Depends(_get_pkg_user),
    repo: WinterTripRepository = Depends(get_repository),
):
    return PackageStore(repo).list_for_user(caller.user_id)


@router.get("/{package_id}", response_model=TravelPackageBrochure)
def get_saved_package(
    package_id: str,
    caller: AuthenticatedUser = Depends(_get_pkg_user),
    repo: WinterTripRepository = Depends(get_repository),
):
    pkg = PackageStore(repo).get(caller.user_id, package_id)
    if not pkg:
        raise NotFoundError(f"Saved package '{package_id}' not found.")
    return pkg


@router.put("/{package_id}", response_model=TravelPackageBrochure)
def update_saved_package(
    package_id: str,
    brochure: TravelPackageBrochure,
    caller: AuthenticatedUser = Depends(_get_pkg_user),
    repo: WinterTripRepository = Depends(get_repository),
):
    brochure.package_id = package_id
    return PackageStore(repo).save(caller.user_id, brochure)


@router.get("/{package_id}/pdf")
def download_saved_package_pdf(
    package_id: str,
    caller: AuthenticatedUser = Depends(_get_pkg_user),
    repo: WinterTripRepository = Depends(get_repository),
):
    pkg = PackageStore(repo).get(caller.user_id, package_id)
    if not pkg:
        raise NotFoundError(f"Saved package '{package_id}' not found.")
    pdf_bytes = generate_brochure_pdf(pkg)
    filename = _brochure_filename(pkg)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.delete("/{package_id}")
def delete_saved_package(
    package_id: str,
    caller: AuthenticatedUser = Depends(_get_pkg_user),
    repo: WinterTripRepository = Depends(get_repository),
):
    deleted = PackageStore(repo).delete(caller.user_id, package_id)
    return {"deleted": deleted, "package_id": package_id}
