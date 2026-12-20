"""Amazon Cognito integration for authentication and JWT verification."""

import logging
from typing import Any, Dict, Optional

import boto3
import httpx
from botocore.exceptions import ClientError
from jose import JWTError, jwt

from backend.app.core.config import Settings, get_settings
from backend.app.core.exceptions import (
    AppError,
    ConflictError,
    ServiceUnavailableError,
    UnauthorizedError,
)

logger = logging.getLogger(__name__)


class CognitoClient:
    def __init__(self, settings: Optional[Settings] = None):
        self.settings = settings or get_settings()
        self._jwks_cache: Optional[Dict[str, Any]] = None
        self._idp_client = None

    def _require_configured(self) -> None:
        if not self.settings.cognito_configured:
            raise ServiceUnavailableError(
                "Amazon Cognito is not configured. "
                "Set COGNITO_USER_POOL_ID and COGNITO_CLIENT_ID."
            )

    @property
    def idp(self):
        self._require_configured()
        if self._idp_client is None:
            self._idp_client = boto3.client(
                "cognito-idp", region_name=self.settings.COGNITO_REGION
            )
        return self._idp_client

    @property
    def issuer(self) -> str:
        return (
            f"https://cognito-idp.{self.settings.COGNITO_REGION}.amazonaws.com/"
            f"{self.settings.COGNITO_USER_POOL_ID}"
        )

    def _get_jwks(self) -> Dict[str, Any]:
        if self._jwks_cache is not None:
            return self._jwks_cache
        url = f"{self.issuer}/.well-known/jwks.json"
        try:
            resp = httpx.get(url, timeout=5.0)
            resp.raise_for_status()
            self._jwks_cache = resp.json()
            return self._jwks_cache
        except httpx.HTTPError as exc:
            logger.error("Failed to fetch Cognito JWKS: %s", exc)
            raise ServiceUnavailableError("Unable to reach Cognito JWKS endpoint.") from exc

    def verify_token(self, token: str) -> Dict[str, Any]:
        self._require_configured()
        try:
            header = jwt.get_unverified_header(token)
        except JWTError as exc:
            raise UnauthorizedError("Invalid token header.") from exc

        kid = header.get("kid")
        jwks = self._get_jwks()
        key = next((k for k in jwks.get("keys", []) if k.get("kid") == kid), None)
        if not key:
            raise UnauthorizedError("Token signing key not found.")

        try:
            claims = jwt.decode(
                token,
                key,
                algorithms=["RS256"],
                issuer=self.issuer,
                options={"verify_aud": False},
            )
        except JWTError as exc:
            raise UnauthorizedError("Invalid or expired token.") from exc

        token_use = claims.get("token_use")
        if token_use == "id" and claims.get("aud") != self.settings.COGNITO_CLIENT_ID:
            raise UnauthorizedError("Token audience mismatch.")
        if token_use == "access" and claims.get("client_id") != self.settings.COGNITO_CLIENT_ID:
            raise UnauthorizedError("Token client_id mismatch.")
        if not claims.get("sub"):
            raise UnauthorizedError("Token missing subject claim.")
        return claims

    def sign_up(self, *, email: str, password: str, full_name: str) -> Dict[str, Any]:
        self._require_configured()
        try:
            return self.idp.sign_up(
                ClientId=self.settings.COGNITO_CLIENT_ID,
                Username=email,
                Password=password,
                UserAttributes=[
                    {"Name": "email", "Value": email},
                    {"Name": "name", "Value": full_name},
                ],
            )
        except ClientError as exc:
            code = exc.response.get("Error", {}).get("Code", "")
            if code == "UsernameExistsException":
                raise ConflictError("An account with this email already exists.") from exc
            raise AppError(
                exc.response.get("Error", {}).get("Message", "Registration failed."),
                status_code=400,
            ) from exc

    def login(self, *, email: str, password: str) -> Dict[str, Any]:
        self._require_configured()
        try:
            return self.idp.initiate_auth(
                ClientId=self.settings.COGNITO_CLIENT_ID,
                AuthFlow="USER_PASSWORD_AUTH",
                AuthParameters={"USERNAME": email, "PASSWORD": password},
            )
        except ClientError as exc:
            code = exc.response.get("Error", {}).get("Code", "")
            if code in ("NotAuthorizedException", "UserNotFoundException"):
                raise UnauthorizedError("Invalid email or password.") from exc
            if code == "UserNotConfirmedException":
                raise UnauthorizedError("Account email is not confirmed.") from exc
            raise AppError(
                exc.response.get("Error", {}).get("Message", "Login failed."),
                status_code=400,
            ) from exc

    def logout(self, *, access_token: str) -> None:
        self._require_configured()
        try:
            self.idp.global_sign_out(AccessToken=access_token)
        except ClientError as exc:
            logger.warning("Cognito global_sign_out failed: %s", exc)

    def forgot_password(self, *, email: str) -> Dict[str, Any]:
        self._require_configured()
        try:
            return self.idp.forgot_password(
                ClientId=self.settings.COGNITO_CLIENT_ID,
                Username=email,
            )
        except ClientError as exc:
            raise AppError(
                exc.response.get("Error", {}).get("Message", "Password reset request failed."),
                status_code=400,
            ) from exc

    def confirm_forgot_password(
        self, *, email: str, confirmation_code: str, new_password: str
    ) -> Dict[str, Any]:
        self._require_configured()
        try:
            return self.idp.confirm_forgot_password(
                ClientId=self.settings.COGNITO_CLIENT_ID,
                Username=email,
                ConfirmationCode=confirmation_code,
                Password=new_password,
            )
        except ClientError as exc:
            raise AppError(
                exc.response.get("Error", {}).get("Message", "Password reset confirmation failed."),
                status_code=400,
            ) from exc
