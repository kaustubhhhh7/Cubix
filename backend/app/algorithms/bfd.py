"""Best Fit Decreasing (BFD) 3D Bin Packing Algorithm."""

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


class BestFitDecreasingAlgorithm(BasePackingAlgorithm):
    """Evaluates all feasible placements per item and selects the tightest spatial fit."""

    algorithm_id = AlgorithmId.BFD.value
    display_name = "Best Fit Decreasing"

    @staticmethod
    def _score_candidate(
        container: ContainerSpec,
        current_bbox: Tuple[float, float, float],
        x: float,
        y: float,
        z: float,
        dx: float,
        dy: float,
        dz: float,
    ) -> Tuple[float, float, float, float]:
        """Lower score is better: minimize bounding-box expansion and leftover gaps."""
        max_x, max_y, max_z = current_bbox
        old_bbox_vol = max_x * max_y * max_z
        new_max_x = max(max_x, x + dx)
        new_max_y = max(max_y, y + dy)
        new_max_z = max(max_z, z + dz)
        new_bbox_vol = new_max_x * new_max_y * new_max_z

        bbox_growth = new_bbox_vol - old_bbox_vol
        # Prefer tight fit against container walls or existing envelope
        residual_gap = min(
            abs(container.length - (x + dx)),
            abs(container.width - (y + dy)),
            abs(container.height - (z + dz)),
        )
        return (round(bbox_growth, 6), round(z, 6), round(residual_gap, 6), round(y + x, 6))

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
        current_bbox = (0.0, 0.0, 0.0)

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

            best_score: Optional[Tuple[float, float, float, float]] = None
            best_choice: Optional[Tuple[float, float, float, float, float, float, str, list]] = None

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
                    if not ok:
                        continue

                    score = self._score_candidate(
                        container, current_bbox, px, py, pz, dx, dy, dz
                    )
                    if best_score is None or score < best_score:
                        best_score = score
                        best_choice = (px, py, pz, dx, dy, dz, rot_code, shares)

            if best_choice is None:
                unpacked.append(
                    UnpackedRecord(
                        object_id=item.id,
                        instance_index=instance_idx,
                        reason="No feasible 3D position satisfying bounds, collision, and stacking constraints.",
                    )
                )
                continue

            px, py, pz, dx, dy, dz, rot_code, shares = best_choice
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
            current_bbox = (
                max(current_bbox[0], px + dx),
                max(current_bbox[1], py + dy),
                max(current_bbox[2], pz + dz),
            )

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
