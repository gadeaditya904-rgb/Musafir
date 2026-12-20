"""Authentication service integrating Amazon Cognito and DynamoDB user profiles."""

from typing import Any, Dict

from backend.app.core.exceptions import UnauthorizedError
from backend.app.database.repository import WinterTripRepository
from backend.app.integrations.cognito import CognitoClient
from backend.app.schemas.auth import (
    ConfirmForgotPasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
)


class AuthService:
    def __init__(self, repo: WinterTripRepository, cognito: CognitoClient):
        self.repo = repo
        self.cognito = cognito

    def register(self, payload: RegisterRequest) -> Dict[str, Any]:
        if not payload.password:
            raise UnauthorizedError(
                "Password is required for Cognito registration."
            )
        cognito_resp = self.cognito.sign_up(
            email=payload.email,
            password=payload.password,
            full_name=payload.full_name.strip(),
        )
        user_sub = cognito_resp.get("UserSub")
        profile_bundle = None
        if user_sub:
            profile_bundle = self.repo.create_user_on_first_signin(
                user_id=user_sub,
                full_name=payload.full_name.strip(),
                email=payload.email.lower(),
                phone=payload.phone,
                country=payload.country.upper(),
                preferred_currency=payload.preferred_currency.upper(),
            )
        return {
            "user_id": user_sub,
            "email": payload.email.lower(),
            "user_confirmed": cognito_resp.get("UserConfirmed", False),
            "profile": profile_bundle.get("profile") if profile_bundle else None,
            "preferences": profile_bundle.get("preferences") if profile_bundle else None,
            "message": "Registration submitted. Confirm your email if required by Cognito.",
        }

    def login(self, payload: LoginRequest) -> Dict[str, Any]:
        auth_resp = self.cognito.login(
            email=payload.email.lower(),
            password=payload.password,
        )
        auth_result = auth_resp.get("AuthenticationResult", {})
        id_token = auth_result.get("IdToken")
        access_token = auth_result.get("AccessToken")
        token_to_verify = id_token or access_token
        if not token_to_verify:
            raise UnauthorizedError("Cognito did not return an authentication token.")

        claims = self.cognito.verify_token(token_to_verify)
        user_id = claims["sub"]
        bundle = self.repo.get_user_profile_and_preferences(user_id)
        if not bundle.get("profile"):
            bundle = self.repo.create_user_on_first_signin(
                user_id=user_id,
                full_name=claims.get("name") or payload.email.split("@")[0],
                email=payload.email.lower(),
            )
        return {
            "session": {
                "provider": "COGNITO",
                "user_id": user_id,
                "email": payload.email.lower(),
                "token": token_to_verify,
                "access_token": access_token,
                "refresh_token": auth_result.get("RefreshToken"),
                "expires_in": auth_result.get("ExpiresIn"),
            },
            "profile": bundle.get("profile"),
            "preferences": bundle.get("preferences"),
        }

    def logout(self, access_token: str) -> Dict[str, str]:
        self.cognito.logout(access_token=access_token)
        return {"message": "Signed out."}

    def forgot_password(self, payload: ForgotPasswordRequest) -> Dict[str, str]:
        self.cognito.forgot_password(email=payload.email.lower())
        return {"message": "Password reset code sent if the account exists."}

    def confirm_forgot_password(
        self, payload: ConfirmForgotPasswordRequest
    ) -> Dict[str, str]:
        self.cognito.confirm_forgot_password(
            email=payload.email.lower(),
            confirmation_code=payload.confirmation_code,
            new_password=payload.new_password,
        )
        return {"message": "Password has been reset."}

    def get_current_user_bundle(self, user_id: str, email: str | None = None) -> Dict[str, Any]:
        bundle = self.repo.get_user_profile_and_preferences(user_id)
        return {
            "user_id": user_id,
            "email": email or (bundle.get("profile") or {}).get("email"),
            "profile": bundle.get("profile"),
            "preferences": bundle.get("preferences"),
        }
