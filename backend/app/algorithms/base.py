"""Base interfaces and geometric helpers for 3D bin packing algorithms.

Phase 1 defines the abstract solver contract and 6-orientation helper.
Concrete packing solvers (FFD, BFD, Greedy, Backtracking) will be implemented in Phase 2.
"""

from abc import ABC, abstractmethod
from typing import List, Tuple

from app.models.domain import ContainerSpec, ItemSpec, PackingResult

Orientation = Tuple[float, float, float, str]


class BasePackingAlgorithm(ABC):
    """Abstract base class for all 3D storage optimization algorithms."""

    algorithm_id: str
    display_name: str

    @staticmethod
    def get_orientations(item: ItemSpec) -> List[Orientation]:
        """Return unique axis-aligned orientations (dim_x, dim_y, dim_z, code)."""
        l, w, h = item.length, item.width, item.height
        if not item.allow_rotation:
            return [(l, w, h, "LWH")]

        candidates: List[Orientation] = [
            (l, w, h, "LWH"),
            (l, h, w, "LHW"),
            (w, l, h, "WLH"),
            (w, h, l, "WHL"),
            (h, l, w, "HLW"),
            (h, w, l, "HWL"),
        ]
        seen = set()
        unique: List[Orientation] = []
        for dx, dy, dz, code in candidates:
            key = (dx, dy, dz)
            if key not in seen:
                seen.add(key)
                unique.append((dx, dy, dz, code))
        return unique

    @abstractmethod
    def pack(self, container: ContainerSpec, items: List[ItemSpec]) -> PackingResult:
        """Execute 3D packing and return verified placements and metrics."""
        raise NotImplementedError
