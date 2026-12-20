"""Authentication and authorization dependencies."""

from dataclasses import dataclass
from typing import Optional

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from backend.app.core.exceptions import ForbiddenError, UnauthorizedError
from backend.app.integrations.cognito import CognitoClient

_bearer_scheme = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class AuthenticatedUser:
    user_id: str
    email: Optional[str] = None
    token: Optional[str] = None


def get_cognito_client() -> CognitoClient:
    return CognitoClient()


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_bearer_scheme),
    cognito: CognitoClient = Depends(get_cognito_client),
) -> AuthenticatedUser:
    if credentials is None or not credentials.credentials:
        raise UnauthorizedError("Missing Bearer token.")
    claims = cognito.verify_token(credentials.credentials)
    return AuthenticatedUser(
        user_id=claims["sub"],
        email=claims.get("email"),
        token=credentials.credentials,
    )


def ensure_user_matches(caller: AuthenticatedUser, target_user_id: str) -> None:
    if caller.user_id != target_user_id:
        raise ForbiddenError("You are not authorized to access another user's resources.")
