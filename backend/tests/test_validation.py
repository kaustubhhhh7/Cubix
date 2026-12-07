"""Unit tests for the 3D constraint validation engine."""

import pytest

from app.algorithms.base import BasePackingAlgorithm
from app.algorithms.validation import (
    PlacedBoxState,
    boxes_overlap,
    check_stacking_constraints,
    check_weight_limit,
    is_within_bounds,
    validate_inputs,
)
from app.models.domain import ContainerSpec, ItemSpec, PlacementRecord


def make_container() -> ContainerSpec:
    return ContainerSpec(id="c1", name="Test Box", length=100, width=100, height=100, max_weight=500)


def test_boundary_validation():
    c = make_container()
    assert is_within_bounds(c, 0, 0, 0, 100, 100, 100) is True
    assert is_within_bounds(c, 1, 0, 0, 100, 50, 50) is False
    assert is_within_bounds(c, -1, 0, 0, 10, 10, 10) is False


def test_aabb_collision_and_touching_allowed():
    # Side-by-side touching at x=50 is allowed
    assert boxes_overlap(0, 0, 0, 50, 50, 50, 50, 0, 0, 50, 50, 50) is False
    # Corner touching at (50, 50, 50) is allowed
    assert boxes_overlap(0, 0, 0, 50, 50, 50, 50, 50, 50, 20, 20, 20) is False
    # True 3D overlap is detected
    assert boxes_overlap(0, 0, 0, 50, 50, 50, 40, 40, 40, 20, 20, 20) is True


def test_weight_limit_validation():
    c = make_container()
    assert check_weight_limit(c, 400, 100) is True
    assert check_weight_limit(c, 400, 101) is False


def test_six_orientations_and_deduplication():
    rect = ItemSpec(id="i1", name="Rect", length=10, width=20, height=30, weight=5, allow_rotation=True)
    assert len(BasePackingAlgorithm.get_orientations(rect)) == 6

    cube = ItemSpec(id="i2", name="Cube", length=10, width=10, height=10, weight=5, allow_rotation=True)
    assert len(BasePackingAlgorithm.get_orientations(cube)) == 1

    locked = ItemSpec(id="i3", name="Locked", length=10, width=20, height=30, weight=5, allow_rotation=False)
    assert BasePackingAlgorithm.get_orientations(locked) == [(10, 20, 30, "LWH")]


def test_stacking_support_fragility_and_max_stack_weight():
    base_item = ItemSpec(
        id="b1",
        name="Base",
        length=50,
        width=50,
        height=20,
        weight=10,
        is_fragile=False,
        max_stack_weight=15,
    )
    base_state = PlacedBoxState(
        placement=PlacementRecord("b1", 0, 0, 0, 0, 50, 50, 20, "LWH"),
        item=base_item,
    )

    # Floating box at z=20 with no box beneath it fails
    ok_float, _ = check_stacking_constraints(60, 0, 20, 20, 20, 5, [base_state])
    assert ok_float is False

    # Supported box within max_stack_weight succeeds
    ok_stack, _ = check_stacking_constraints(0, 0, 20, 40, 40, 12, [base_state])
    assert ok_stack is True

    # Exceeding max_stack_weight fails
    ok_heavy, _ = check_stacking_constraints(0, 0, 20, 40, 40, 20, [base_state])
    assert ok_heavy is False

    # Fragile base forbids stacking on top
    fragile_item = ItemSpec(id="f1", name="Glass", length=50, width=50, height=20, weight=5, is_fragile=True)
    fragile_state = PlacedBoxState(
        placement=PlacementRecord("f1", 0, 0, 0, 0, 50, 50, 20, "LWH"),
        item=fragile_item,
    )
    ok_fragile, _ = check_stacking_constraints(0, 0, 20, 30, 30, 2, [fragile_state])
    assert ok_fragile is False


def test_invalid_inputs_raise_value_error():
    bad_container = ContainerSpec(id="c", name="Bad", length=0, width=10, height=10, max_weight=10)
    with pytest.raises(ValueError):
        validate_inputs(bad_container, [])

    good_container = make_container()
    bad_item = ItemSpec(id="i", name="BadItem", length=10, width=-5, height=10, weight=1)
    with pytest.raises(ValueError):
        validate_inputs(good_container, [bad_item])
