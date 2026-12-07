"""First Fit Decreasing (FFD) 3D Bin Packing Algorithm."""

import time
from typing import List, Optional, Tuple

from app.algorithms.base import BasePackingAlgorithm
from app.algorithms.types import AlgorithmId
from app.algorithms.validation import (
    PlacedBoxState,
    calculate_utilization,
    can_place_box,
    check_weight_limit,
    expand_items,
    generate_candidate_points,
    validate_inputs,
)
from app.models.domain import (
    ContainerSpec,
    ItemSpec,
    PackingResult,
    PlacementRecord,
    UnpackedRecord,
)


class FirstFitDecreasingAlgorithm(BasePackingAlgorithm):
    """Places volume-sorted items into the first valid 3D extreme point."""

    algorithm_id = AlgorithmId.FFD.value
    display_name = "First Fit Decreasing"

    def pack(self, container: ContainerSpec, items: List[ItemSpec]) -> PackingResult:
        start = time.perf_counter()
        validate_inputs(container, items)

        units = expand_items(items)
        units.sort(
            key=lambda u: (
                -u[0].volume,
                -max(u[0].length, u[0].width, u[0].height),
                u[0].id,
                u[1],
            )
        )

        placed_boxes: List[PlacedBoxState] = []
        unpacked: List[UnpackedRecord] = []
        current_weight = 0.0

        for item, instance_idx in units:
            if not check_weight_limit(container, current_weight, item.weight):
                unpacked.append(
                    UnpackedRecord(
                        object_id=item.id,
                        instance_index=instance_idx,
                        reason="Exceeds container maximum weight limit.",
                    )
                )
                continue

            candidate_points = generate_candidate_points(placed_boxes)
            orientations = self.get_orientations(item)
            chosen: Optional[Tuple[float, float, float, float, float, float, str, list]] = None

            for px, py, pz in candidate_points:
                for dx, dy, dz, rot_code in orientations:
                    ok, shares = can_place_box(
                        container,
                        item,
                        px,
                        py,
                        pz,
                        dx,
                        dy,
                        dz,
                        placed_boxes,
                        current_weight,
                    )
                    if ok:
                        chosen = (px, py, pz, dx, dy, dz, rot_code, shares)
                        break
                if chosen is not None:
                    break

            if chosen is None:
                unpacked.append(
                    UnpackedRecord(
                        object_id=item.id,
                        instance_index=instance_idx,
                        reason="No feasible 3D position satisfying bounds, collision, and stacking constraints.",
                    )
                )
                continue

            px, py, pz, dx, dy, dz, rot_code, shares = chosen
            placement = PlacementRecord(
                object_id=item.id,
                instance_index=instance_idx,
                x=px,
                y=py,
                z=pz,
                dim_x=dx,
                dim_y=dy,
                dim_z=dz,
                rotation=rot_code,
            )
            new_state = PlacedBoxState(placement=placement, item=item)
            for supporter, share in shares:
                supporter.supported_load += share
            placed_boxes.append(new_state)
            current_weight += item.weight

        space_pct, weight_pct = calculate_utilization(container, placed_boxes)
        elapsed_ms = round((time.perf_counter() - start) * 1000.0, 4)

        return PackingResult(
            algorithm=self.algorithm_id,
            placements=[s.placement for s in placed_boxes],
            unpacked=unpacked,
            space_utilization=space_pct,
            weight_utilization=weight_pct,
            execution_time_ms=elapsed_ms,
        )
