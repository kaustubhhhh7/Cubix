"""Optimization project Pydantic schemas."""

from datetime import datetime
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, Field

from app.algorithms.types import AlgorithmId


class ProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=140)
    description: Optional[str] = Field(default=None, max_length=1000)
    container_id: Optional[UUID] = None
    status: Literal["draft", "ready", "completed", "archived"] = "draft"
    default_algorithm: AlgorithmId = AlgorithmId.FFD


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=140)
    description: Optional[str] = Field(default=None, max_length=1000)
    container_id: Optional[UUID] = None
    status: Optional[Literal["draft", "ready", "completed", "archived"]] = None
    default_algorithm: Optional[AlgorithmId] = None


class ProjectRead(ProjectBase):
    id: UUID
    user_id: UUID
    created_at: datetime
    updated_at: datetime
