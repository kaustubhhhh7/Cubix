"""Container Pydantic schemas."""

from datetime import datetime
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, Field


class ContainerBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    description: Optional[str] = Field(default=None, max_length=500)
    length: float = Field(..., gt=0)
    width: float = Field(..., gt=0)
    height: float = Field(..., gt=0)
    max_weight: float = Field(..., gt=0)
    unit: Literal["mm", "cm", "m", "in", "ft"] = "cm"
    weight_unit: Literal["g", "kg", "lb"] = "kg"
    is_template: bool = False


class ContainerCreate(ContainerBase):
    pass


class ContainerUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    description: Optional[str] = Field(default=None, max_length=500)
    length: Optional[float] = Field(default=None, gt=0)
    width: Optional[float] = Field(default=None, gt=0)
    height: Optional[float] = Field(default=None, gt=0)
    max_weight: Optional[float] = Field(default=None, gt=0)
    unit: Optional[Literal["mm", "cm", "m", "in", "ft"]] = None
    weight_unit: Optional[Literal["g", "kg", "lb"]] = None
    is_template: Optional[bool] = None


class ContainerRead(ContainerBase):
    id: UUID
    user_id: UUID
    created_at: datetime
    updated_at: datetime
