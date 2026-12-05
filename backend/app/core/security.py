"""Authentication and request security helpers (Phase 1 scaffold)."""

from dataclasses import dataclass
from typing import Optional

from fastapi import Header, HTTPException, status

from app.core.config import get_settings
from app.database.supabase_client import get_supabase_client


@dataclass(frozen=True)
class AuthenticatedUser:
    """Represents a verified Supabase user."""

    id: str
    email: Optional[str] = None


async def get_current_user(
    authorization: Optional[str] = Header(default=None),
) -> AuthenticatedUser:
    """Validate Bearer JWT via Supabase Auth when configured."""
    settings = get_settings()
    if not settings.is_supabase_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase authentication is not configured on the backend.",
        )

    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization header.",
        )

    token = authorization.split(" ", 1)[1].strip()
    client = get_supabase_client()
    if client is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase client is unavailable.",
        )

    try:
        user_response = client.auth.get_user(token)
        user = getattr(user_response, "user", None)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired authentication token.",
            )
        return AuthenticatedUser(id=str(user.id), email=getattr(user, "email", None))
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication verification failed.",
        ) from exc
