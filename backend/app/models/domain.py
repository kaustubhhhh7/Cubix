"""Internal domain dataclasses decoupled from API transport schemas."""

from dataclasses import dataclass, field
from typing import List, Optional


@dataclass(frozen=True)
class ContainerSpec:
    id: str
    name: str
    length: float
    width: float
    height: float
    max_weight: float
    unit: str = "cm"
    weight_unit: str = "kg"

    @property
    def volume(self) -> float:
        return self.length * self.width * self.height


@dataclass(frozen=True)
class ItemSpec:
    id: str
    name: str
    length: float
    width: float
    height: float
    weight: float
    quantity: int = 1
    allow_rotation: bool = True
    is_fragile: bool = False
    max_stack_weight: Optional[float] = None
    priority: int = 1

    @property
    def volume(self) -> float:
        return self.length * self.width * self.height


@dataclass(frozen=True)
class PlacementRecord:
    object_id: str
    instance_index: int
    x: float
    y: float
    z: float
    dim_x: float
    dim_y: float
    dim_z: float
    rotation: str


@dataclass(frozen=True)
class UnpackedRecord:
    object_id: str
    instance_index: int
    reason: str


@dataclass
class PackingResult:
    algorithm: str
    placements: List[PlacementRecord] = field(default_factory=list)
    unpacked: List[UnpackedRecord] = field(default_factory=list)
    space_utilization: float = 0.0
    weight_utilization: float = 0.0
    execution_time_ms: float = 0.0

    @property
    def packed_count(self) -> int:
        return len(self.placements)

    @property
    def unpacked_count(self) -> int:
        return len(self.unpacked)
