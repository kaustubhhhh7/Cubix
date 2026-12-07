"""Optimization request and structured response schemas."""

from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, Field

from app.algorithms.types import AlgorithmId


class ObjectPlacementSchema(BaseModel):
    object_id: UUID
    instance_index: int = Field(..., ge=0)
    x: float = Field(..., ge=0)
    y: float = Field(..., ge=0)
    z: float = Field(..., ge=0)
    dim_x: float = Field(..., gt=0)
    dim_y: float = Field(..., gt=0)
    dim_z: float = Field(..., gt=0)
    rotation: str


class UnpackedObjectSchema(BaseModel):
    object_id: UUID
    instance_index: int = Field(..., ge=0)
    reason: str


class InlineContainerInput(BaseModel):
    id: Optional[UUID] = None
    name: str = Field(default="Container", min_length=1, max_length=120)
    length: float = Field(..., gt=0)
    width: float = Field(..., gt=0)
    height: float = Field(..., gt=0)
    max_weight: float = Field(..., gt=0)
    unit: str = "cm"
    weight_unit: str = "kg"


class InlineObjectInput(BaseModel):
    id: UUID
    name: str = Field(..., min_length=1, max_length=120)
    length: float = Field(..., gt=0)
    width: float = Field(..., gt=0)
    height: float = Field(..., gt=0)
    weight: float = Field(..., ge=0)
    quantity: int = Field(default=1, ge=1)
    allow_rotation: bool = True
    is_fragile: bool = False
    max_stack_weight: Optional[float] = Field(default=None, ge=0)
    priority: int = Field(default=1, ge=1, le=10)


class OptimizationRunRequest(BaseModel):
    project_id: UUID
    algorithm: AlgorithmId = AlgorithmId.FFD
    container: Optional[InlineContainerInput] = None
    objects: Optional[List[InlineObjectInput]] = None
    save_result: bool = False


class OptimizationRunResponse(BaseModel):
    result_id: Optional[UUID] = None
    project_id: UUID
    algorithm: AlgorithmId
    space_utilization: float = Field(..., ge=0, le=100)
    weight_utilization: float = Field(..., ge=0, le=100)
    packed_count: int = Field(default=0, ge=0)
    unpacked_count: int = Field(default=0, ge=0)
    packed_objects: List[ObjectPlacementSchema]
    unpacked_objects: List[UnpackedObjectSchema]
    execution_time_ms: float = Field(..., ge=0)
