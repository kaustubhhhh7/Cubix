"""Greedy Heuristic 3D Bin Packing Algorithm."""

import heapq
import time
from typing import List, Tuple

from app.algorithms.base import BasePackingAlgorithm
from app.algorithms.types import AlgorithmId
from app.algorithms.validation import (
    EPS,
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


class GreedyPackingAlgorithm(BasePackingAlgorithm):
    """Dynamically selects the highest-scoring (item, position, orientation) at each step."""

    algorithm_id = AlgorithmId.GREEDY.value
    display_name = "Greedy Heuristic"

    @staticmethod
    def _contact_score(
        container: ContainerSpec,
        x: float,
        y: float,
        z: float,
        dx: float,
        dy: float,
        dz: float,
        placed_boxes: List[PlacedBoxState],
    ) -> int:
        """Count flush wall/floor/box contacts to reward stable, compact placements."""
        contacts = 0
        if x <= EPS:
            contacts += 1
        if y <= EPS:
            contacts += 1
        if z <= EPS:
            contacts += 1
        if abs((x + dx) - container.length) <= EPS:
            contacts += 1
        if abs((y + dy) - container.width) <= EPS:
            contacts += 1

        for state in placed_boxes:
            p = state.placement
            if abs((p.x + p.dim_x) - x) <= EPS or abs((x + dx) - p.x) <= EPS:
                contacts += 1
            if abs((p.y + p.dim_y) - y) <= EPS or abs((y + dy) - p.y) <= EPS:
                contacts += 1
            if abs((p.z + p.dim_z) - z) <= EPS:
                contacts += 1
        return contacts

    def pack(self, container: ContainerSpec, items: List[ItemSpec]) -> PackingResult:
        start = time.perf_counter()
        validate_inputs(container, items)

        remaining = expand_items(items)
        # Deterministic base ordering for tie-breaking
        remaining.sort(key=lambda u: (-u[0].priority, -u[0].volume, u[0].id, u[1]))

        placed_boxes: List[PlacedBoxState] = []
        unpacked: List[UnpackedRecord] = []
        current_weight = 0.0

        while remaining:
            candidate_points = generate_candidate_points(placed_boxes)
            # Max-heap via negated priority score:
            # (-score, unit_idx, px, py, pz, dx, dy, dz, rot_code, shares)
            heap: List[Tuple[float, int, float, float, float, float, float, float, str, list]] = []

            still_feasible: List[Tuple[ItemSpec, int]] = []
            for item, instance_idx in remaining:
                if not check_weight_limit(container, current_weight, item.weight):
                    unpacked.append(
                        UnpackedRecord(
                            object_id=item.id,
                            instance_index=instance_idx,
                            reason="Exceeds container maximum weight limit.",
                        )
                    )
                    continue
                still_feasible.append((item, instance_idx))

            remaining = still_feasible
            if not remaining:
                break

            for unit_idx, (item, _inst) in enumerate(remaining):
                orientations = self.get_orientations(item)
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

                        contacts = self._contact_score(
                            container, px, py, pz, dx, dy, dz, placed_boxes
                        )
                        vol_ratio = item.volume / container.volume
                        height_penalty = (pz + dz) / container.height
                        score = (
                            (item.priority * 2.0)
                            + (vol_ratio * 10.0)
                            + (contacts * 0.35)
                            - (height_penalty * 1.5)
                        )
                        heapq.heappush(
                            heap,
                            (-round(score, 6), unit_idx, px, py, pz, dx, dy, dz, rot_code, shares),
                        )

            if not heap:
                for item, instance_idx in remaining:
                    unpacked.append(
                        UnpackedRecord(
                            object_id=item.id,
                            instance_index=instance_idx,
                            reason="No feasible 3D position satisfying bounds, collision, and stacking constraints.",
                        )
                    )
                break

            _, chosen_idx, px, py, pz, dx, dy, dz, rot_code, shares = heapq.heappop(heap)
            chosen_item, chosen_inst = remaining.pop(chosen_idx)

            placement = PlacementRecord(
                object_id=chosen_item.id,
                instance_index=chosen_inst,
                x=px,
                y=py,
                z=pz,
                dim_x=dx,
                dim_y=dy,
                dim_z=dz,
                rotation=rot_code,
            )
            new_state = PlacedBoxState(placement=placement, item=chosen_item)
            for supporter, share in shares:
                supporter.supported_load += share
            placed_boxes.append(new_state)
            current_weight += chosen_item.weight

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
