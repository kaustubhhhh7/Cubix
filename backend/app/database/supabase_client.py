"""Supabase client initialization using environment variables."""

from functools import lru_cache
from typing import Optional

from supabase import Client, create_client

from app.core.config import get_settings


@lru_cache
def get_supabase_client() -> Optional[Client]:
    """Return a configured Supabase client, or None if env vars are not set."""
    settings = get_settings()
    if not settings.is_supabase_configured:
        return None
    return create_client(settings.supabase_url, settings.supabase_secret_key)
