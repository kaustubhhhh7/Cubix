"""3D Packing Constraint Validation Engine.

Coordinate system:
- X: [0, container.length]
- Y: [0, container.width]
- Z: [0, container.height] (Z = 0 is the container floor)

All geometric checks use a small floating-point tolerance (EPS) so touching
faces, edges, and corners are permitted while true overlaps are rejected.
"""

from dataclasses import dataclass
from typing import Dict, Iterable, List, Optional, Sequence, Tuple

from app.algorithms.base import BasePackingAlgorithm
from app.models.domain import ContainerSpec, ItemSpec, PackingResult, PlacementRecord

EPS = 1e-6
MIN_SUPPORT_RATIO = 0.5


@dataclass
class PlacedBoxState:
    """Tracks a placed object along with its item constraints and accumulated load."""

    placement: PlacementRecord
    item: ItemSpec
    supported_load: float = 0.0


def validate_inputs(container: ContainerSpec, items: Sequence[ItemSpec]) -> None:
    """Validate container and item specifications before packing."""
    if container.length <= 0 or container.width <= 0 or container.height <= 0:
        raise ValueError("Container dimensions (length, width, height) must be positive.")
    if container.max_weight <= 0:
        raise ValueError("Container max_weight must be positive.")

    for item in items:
        if item.length <= 0 or item.width <= 0 or item.height <= 0:
            raise ValueError(f"Item '{item.name}' dimensions must be positive.")
        if item.weight < 0:
            raise ValueError(f"Item '{item.name}' weight cannot be negative.")
        if item.quantity < 0:
            raise ValueError(f"Item '{item.name}' quantity cannot be negative.")
        if item.max_stack_weight is not None and item.max_stack_weight < 0:
            raise ValueError(f"Item '{item.name}' max_stack_weight cannot be negative.")


def expand_items(items: Sequence[ItemSpec]) -> List[Tuple[ItemSpec, int]]:
    """Expand item quantities into individual (ItemSpec, instance_index) units."""
    units: List[Tuple[ItemSpec, int]] = []
    for item in items:
        for idx in range(item.quantity):
            units.append((item, idx))
    return units


def is_within_bounds(
    container: ContainerSpec,
    x: float,
    y: float,
    z: float,
    dx: float,
    dy: float,
    dz: float,
) -> bool:
    """Return True if the box lies completely inside the container boundaries."""
    return (
        x >= -EPS
        and y >= -EPS
        and z >= -EPS
        and x + dx <= container.length + EPS
        and y + dy <= container.width + EPS
        and z + dz <= container.height + EPS
    )


def boxes_overlap(
    ax: float,
    ay: float,
    az: float,
    adx: float,
    ady: float,
    adz: float,
    bx: float,
    by: float,
    bz: float,
    bdx: float,
    bdy: float,
    bdz: float,
) -> bool:
    """Return True if two 3D AABBs strictly overlap (touching faces are allowed)."""
    overlap_x = (ax + adx > bx + EPS) and (bx + bdx > ax + EPS)
    overlap_y = (ay + ady > by + EPS) and (by + bdy > ay + EPS)
    overlap_z = (az + adz > bz + EPS) and (bz + bdz > az + EPS)
    return overlap_x and overlap_y and overlap_z


def has_collision(
    x: float,
    y: float,
    z: float,
    dx: float,
    dy: float,
    dz: float,
    placed_boxes: Sequence[PlacedBoxState],
) -> bool:
    """Return True if candidate box collides with any existing placement."""
    for state in placed_boxes:
        p = state.placement
        if boxes_overlap(x, y, z, dx, dy, dz, p.x, p.y, p.z, p.dim_x, p.dim_y, p.dim_z):
            return True
    return False


def check_weight_limit(
    container: ContainerSpec,
    current_weight: float,
    additional_weight: float,
) -> bool:
    """Return True if adding additional_weight stays within container.max_weight."""
    return current_weight + additional_weight <= container.max_weight + EPS


def _xy_overlap_area(
    ax: float,
    ay: float,
    adx: float,
    ady: float,
    bx: float,
    by: float,
    bdx: float,
    bdy: float,
) -> float:
    ox = min(ax + adx, bx + bdx) - max(ax, bx)
    oy = min(ay + ady, by + bdy) - max(ay, by)
    if ox <= EPS or oy <= EPS:
        return 0.0
    return ox * oy


def compute_supporters(
    x: float,
    y: float,
    z: float,
    dx: float,
    dy: float,
    placed_boxes: Sequence[PlacedBoxState],
) -> List[Tuple[PlacedBoxState, float]]:
    """Return list of (supporting_box, overlap_area) directly under z."""
    if z <= EPS:
        return []

    supporters: List[Tuple[PlacedBoxState, float]] = []
    for state in placed_boxes:
        p = state.placement
        top_z = p.z + p.dim_z
        if abs(top_z - z) <= EPS:
            area = _xy_overlap_area(x, y, dx, dy, p.x, p.y, p.dim_x, p.dim_y)
            if area > EPS:
                supporters.append((state, area))
    return supporters


def check_stacking_constraints(
    x: float,
    y: float,
    z: float,
    dx: float,
    dy: float,
    item_weight: float,
    placed_boxes: Sequence[PlacedBoxState],
    min_support_ratio: float = MIN_SUPPORT_RATIO,
) -> Tuple[bool, List[Tuple[PlacedBoxState, float]]]:
    """Validate physical support, fragility, and max_stack_weight constraints.

    Returns (is_valid, supporters_with_weight_shares).
    """
    if z <= EPS:
        return True, []

    base_area = dx * dy
    if base_area <= EPS:
        return False, []

    supporters = compute_supporters(x, y, z, dx, dy, placed_boxes)
    total_support_area = sum(area for _, area in supporters)
    if total_support_area + EPS < base_area * min_support_ratio:
        return False, []

    weight_shares: List[Tuple[PlacedBoxState, float]] = []
    for state, area in supporters:
        if state.item.is_fragile:
            return False, []
        share = item_weight * (area / total_support_area)
        if (
            state.item.max_stack_weight is not None
            and state.supported_load + share > state.item.max_stack_weight + EPS
        ):
            return False, []
        weight_shares.append((state, share))

    return True, weight_shares


def can_place_box(
    container: ContainerSpec,
    item: ItemSpec,
    x: float,
    y: float,
    z: float,
    dx: float,
    dy: float,
    dz: float,
    placed_boxes: Sequence[PlacedBoxState],
    current_weight: float,
) -> Tuple[bool, List[Tuple[PlacedBoxState, float]]]:
    """Run all hard constraints (bounds, weight, collision, stacking) for a candidate."""
    if not check_weight_limit(container, current_weight, item.weight):
        return False, []
    if not is_within_bounds(container, x, y, z, dx, dy, dz):
        return False, []
    if has_collision(x, y, z, dx, dy, dz, placed_boxes):
        return False, []
    return check_stacking_constraints(x, y, z, dx, dy, item.weight, placed_boxes)


def generate_candidate_points(placed_boxes: Sequence[PlacedBoxState]) -> List[Tuple[float, float, float]]:
    """Generate deterministic extreme-point candidate coordinates from placed boxes."""
    points = {(0.0, 0.0, 0.0)}
    for state in placed_boxes:
        p = state.placement
        points.add((p.x + p.dim_x, p.y, p.z))
        points.add((p.x, p.y + p.dim_y, p.z))
        points.add((p.x, p.y, p.z + p.dim_z))
    # Sort bottom-up (z), then back-to-front (y), then left-to-right (x)
    return sorted(points, key=lambda pt: (round(pt[2], 6), round(pt[1], 6), round(pt[0], 6)))


def calculate_utilization(
    container: ContainerSpec,
    placed_boxes: Sequence[PlacedBoxState],
) -> Tuple[float, float]:
    """Return (space_utilization_pct, weight_utilization_pct) clamped to [0, 100]."""
    packed_volume = sum(
        s.placement.dim_x * s.placement.dim_y * s.placement.dim_z for s in placed_boxes
    )
    packed_weight = sum(s.item.weight for s in placed_boxes)

    space_pct = (packed_volume / container.volume) * 100.0 if container.volume > 0 else 0.0
    weight_pct = (packed_weight / container.max_weight) * 100.0 if container.max_weight > 0 else 0.0
    return round(min(100.0, space_pct), 4), round(min(100.0, weight_pct), 4)


def validate_packing_result(
    container: ContainerSpec,
    items: Sequence[ItemSpec],
    result: PackingResult,
) -> List[str]:
    """Independent post-hoc invariant validator for any PackingResult.

    Returns a list of constraint violation descriptions (empty if completely valid).
    """
    violations: List[str] = []
    item_map: Dict[str, ItemSpec] = {item.id: item for item in items}

    total_weight = 0.0
    placed_states: List[PlacedBoxState] = []

    # Sort placements by Z ascending to verify physical support in stacking order
    ordered = sorted(result.placements, key=lambda p: (p.z, p.y, p.x))

    for placement in ordered:
        item = item_map.get(placement.object_id)
        if item is None:
            violations.append(f"Unknown object_id '{placement.object_id}' in placements.")
            continue

        valid_orientations = {
            (round(dx, 6), round(dy, 6), round(dz, 6), code)
            for dx, dy, dz, code in BasePackingAlgorithm.get_orientations(item)
        }
        orient_key = (
            round(placement.dim_x, 6),
            round(placement.dim_y, 6),
            round(placement.dim_z, 6),
            placement.rotation,
        )
        if orient_key not in valid_orientations:
            violations.append(
                f"Invalid orientation {orient_key} for item '{item.name}'."
            )

        if not is_within_bounds(
            container,
            placement.x,
            placement.y,
            placement.z,
            placement.dim_x,
            placement.dim_y,
            placement.dim_z,
        ):
            violations.append(
                f"Placement {placement.object_id}#{placement.instance_index} exceeds container bounds."
            )

        if has_collision(
            placement.x,
            placement.y,
            placement.z,
            placement.dim_x,
            placement.dim_y,
            placement.dim_z,
            placed_states,
        ):
            violations.append(
                f"Placement {placement.object_id}#{placement.instance_index} overlaps another box."
            )

        ok_stack, shares = check_stacking_constraints(
            placement.x,
            placement.y,
            placement.z,
            placement.dim_x,
            placement.dim_y,
            item.weight,
            placed_states,
        )
        if not ok_stack:
            violations.append(
                f"Placement {placement.object_id}#{placement.instance_index} violates stacking/support/fragility constraints."
            )

        total_weight += item.weight
        new_state = PlacedBoxState(placement=placement, item=item)
        for supporter, share in shares:
            supporter.supported_load += share
        placed_states.append(new_state)

    if total_weight > container.max_weight + EPS:
        violations.append(
            f"Total packed weight {total_weight:.2f} exceeds container max_weight {container.max_weight:.2f}."
        )

    return violations
