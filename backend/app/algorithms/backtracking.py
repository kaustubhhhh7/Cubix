"""Bounded Backtracking Search 3D Bin Packing Algorithm."""

import time
from typing import List, Tuple

from app.algorithms.base import BasePackingAlgorithm
from app.algorithms.types import AlgorithmId
from app.algorithms.validation import (
    EPS,
    PlacedBoxState,
    calculate_utilization,
    can_place_box,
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


class BacktrackingPackingAlgorithm(BasePackingAlgorithm):
    """Exact/pruned backtracking search with configurable node and time budgets."""

    algorithm_id = AlgorithmId.BACKTRACKING.value
    display_name = "Backtracking Search"

    def __init__(self, max_nodes: int = 2500, max_time_seconds: float = 1.5) -> None:
        if max_nodes <= 0:
            raise ValueError("max_nodes must be positive.")
        if max_time_seconds <= 0:
            raise ValueError("max_time_seconds must be positive.")
        self.max_nodes = max_nodes
        self.max_time_seconds = max_time_seconds

    def pack(self, container: ContainerSpec, items: List[ItemSpec]) -> PackingResult:
        start = time.perf_counter()
        validate_inputs(container, items)

        units = expand_items(items)
        units.sort(
            key=lambda u: (
                -u[0].volume,
                -u[0].priority,
                u[0].id,
                u[1],
            )
        )

        n = len(units)
        suffix_volume = [0.0] * (n + 1)
        for i in range(n - 1, -1, -1):
            suffix_volume[i] = suffix_volume[i + 1] + units[i][0].volume

        best_volume = -1.0
        best_count = -1
        best_placements: List[PlacementRecord] = []
        best_unpacked: List[UnpackedRecord] = []
        nodes_visited = 0
        budget_exhausted = False

        placed_boxes: List[PlacedBoxState] = []
        skipped: List[UnpackedRecord] = []

        def snapshot_best(packed_vol: float) -> None:
            nonlocal best_volume, best_count, best_placements, best_unpacked
            count = len(placed_boxes)
            if packed_vol > best_volume + EPS or (
                abs(packed_vol - best_volume) <= EPS and count > best_count
            ):
                best_volume = packed_vol
                best_count = count
                best_placements = [s.placement for s in placed_boxes]
                best_unpacked = list(skipped)

        def dfs(idx: int, current_weight: float, current_volume: float) -> None:
            nonlocal nodes_visited, budget_exhausted

            if budget_exhausted:
                return

            nodes_visited += 1
            if nodes_visited >= self.max_nodes or (
                time.perf_counter() - start
            ) >= self.max_time_seconds:
                budget_exhausted = True
                snapshot_best(current_volume)
                return

            # Upper-bound pruning: even packing all remaining items cannot beat best_volume
            if current_volume + suffix_volume[idx] <= best_volume + EPS:
                return

            if idx == n:
                snapshot_best(current_volume)
                return

            item, instance_idx = units[idx]
            candidate_points = generate_candidate_points(placed_boxes)
            orientations = self.get_orientations(item)

            placed_any_branch = False
            # Try limited top candidate positions per node to keep branching factor bounded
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

                    placed_any_branch = True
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

                    dfs(idx + 1, current_weight + item.weight, current_volume + item.volume)

                    placed_boxes.pop()
                    for supporter, share in shares:
                        supporter.supported_load -= share

                    if budget_exhausted:
                        return

            # Skip branch: allows skipping an item to test if later items yield higher utilization
            reason = (
                "Skipped during backtracking search for higher-utilization arrangement."
                if placed_any_branch
                else "No feasible 3D position or weight capacity remaining."
            )
            skipped.append(
                UnpackedRecord(
                    object_id=item.id,
                    instance_index=instance_idx,
                    reason=reason,
                )
            )
            dfs(idx + 1, current_weight, current_volume)
            skipped.pop()

        dfs(0, 0.0, 0.0)

        # Recompute utilization from best_placements
        unit_lookup = {(item.id, idx): item for item, idx in units}
        best_states = [
            PlacedBoxState(placement=p, item=unit_lookup[(p.object_id, p.instance_index)])
            for p in best_placements
        ]
        space_pct, weight_pct = calculate_utilization(container, best_states)
        elapsed_ms = round((time.perf_counter() - start) * 1000.0, 4)

        return PackingResult(
            algorithm=self.algorithm_id,
            placements=best_placements,
            unpacked=best_unpacked,
            space_utilization=space_pct,
            weight_utilization=weight_pct,
            execution_time_ms=elapsed_ms,
        )
