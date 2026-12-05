"""Common response schemas."""

from typing import Optional

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    app_name: str
    version: str
    environment: str
    supabase_configured: bool


class PlaceholderNotice(BaseModel):
    implemented: bool = False
    phase: str = "Phase 2"
    message: str
    details: Optional[str] = None
