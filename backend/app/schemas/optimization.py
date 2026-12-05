"""Optimization request and structured response schemas."""

from typing import List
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


class OptimizationRunRequest(BaseModel):
    project_id: UUID
    algorithm: AlgorithmId = AlgorithmId.FFD


class OptimizationRunResponse(BaseModel):
    project_id: UUID
    algorithm: AlgorithmId
    space_utilization: float = Field(..., ge=0, le=100)
    weight_utilization: float = Field(..., ge=0, le=100)
    packed_objects: List[ObjectPlacementSchema]
    unpacked_objects: List[UnpackedObjectSchema]
    execution_time_ms: float = Field(..., ge=0)
