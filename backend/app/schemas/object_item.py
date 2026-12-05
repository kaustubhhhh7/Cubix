"""Object item Pydantic schemas."""

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field


class ObjectItemBase(BaseModel):
    sku: Optional[str] = Field(default=None, max_length=64)
    name: str = Field(..., min_length=1, max_length=120)
    length: float = Field(..., gt=0)
    width: float = Field(..., gt=0)
    height: float = Field(..., gt=0)
    weight: float = Field(..., ge=0)
    quantity: int = Field(default=1, ge=1)
    color: str = Field(default="#06b6d4", pattern=r"^#[0-9A-Fa-f]{6}$")
    allow_rotation: bool = True
    is_fragile: bool = False
    max_stack_weight: Optional[float] = Field(default=None, ge=0)
    priority: int = Field(default=1, ge=1, le=10)


class ObjectItemCreate(ObjectItemBase):
    project_id: UUID


class ObjectItemUpdate(BaseModel):
    sku: Optional[str] = Field(default=None, max_length=64)
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    length: Optional[float] = Field(default=None, gt=0)
    width: Optional[float] = Field(default=None, gt=0)
    height: Optional[float] = Field(default=None, gt=0)
    weight: Optional[float] = Field(default=None, ge=0)
    quantity: Optional[int] = Field(default=None, ge=1)
    color: Optional[str] = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")
    allow_rotation: Optional[bool] = None
    is_fragile: Optional[bool] = None
    max_stack_weight: Optional[float] = Field(default=None, ge=0)
    priority: Optional[int] = Field(default=None, ge=1, le=10)


class ObjectItemRead(ObjectItemBase):
    id: UUID
    user_id: UUID
    project_id: UUID
    created_at: datetime
    updated_at: datetime
