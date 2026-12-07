"""Comprehensive algorithm & invariant tests across all four 3D packing solvers."""

import pytest

from app.algorithms.backtracking import BacktrackingPackingAlgorithm
from app.algorithms.registry import get_algorithm, list_algorithms
from app.algorithms.types import AlgorithmId
from app.algorithms.validation import validate_packing_result
from app.models.domain import ContainerSpec, ItemSpec

ALL_ALGORITHMS = list_algorithms()


def assert_invariants(container: ContainerSpec, items: list[ItemSpec], result):
    violations = validate_packing_result(container, items, result)
    assert violations == [], f"Invariant violations for {result.algorithm}: {violations}"
    assert 0.0 <= result.space_utilization <= 100.0
    assert 0.0 <= result.weight_utilization <= 100.0
    assert result.execution_time_ms >= 0.0


@pytest.mark.parametrize("algo_id", ALL_ALGORITHMS)
def test_empty_input(algo_id: AlgorithmId):
    container = ContainerSpec(id="c1", name="Standard", length=100, width=100, height=100, max_weight=100)
    solver = get_algorithm(algo_id)
    result = solver.pack(container, [])
    assert result.packed_count == 0
    assert result.unpacked_count == 0
    assert result.space_utilization == 0.0
    assert_invariants(container, [], result)


@pytest.mark.parametrize("algo_id", ALL_ALGORITHMS)
def test_single_exact_fit_object(algo_id: AlgorithmId):
    container = ContainerSpec(id="c1", name="Exact", length=50, width=40, height=30, max_weight=100)
    items = [ItemSpec(id="obj1", name="ExactBox", length=50, width=40, height=30, weight=25)]
    result = get_algorithm(algo_id).pack(container, items)
    assert result.packed_count == 1
    assert result.unpacked_count == 0
    assert result.space_utilization == pytest.approx(100.0, abs=1e-3)
    assert result.weight_utilization == pytest.approx(25.0, abs=1e-3)
    assert_invariants(container, items, result)


@pytest.mark.parametrize("algo_id", ALL_ALGORITHMS)
def test_multiple_objects_and_quantities(algo_id: AlgorithmId):
    container = ContainerSpec(id="c1", name="Multi", length=100, width=100, height=100, max_weight=500)
    items = [
        ItemSpec(id="a", name="Large", length=50, width=50, height=50, weight=20, quantity=4),
        ItemSpec(id="b", name="Medium", length=50, width=50, height=25, weight=10, quantity=4),
    ]
    result = get_algorithm(algo_id).pack(container, items)
    assert result.packed_count == 8
    assert result.unpacked_count == 0
    assert result.space_utilization == pytest.approx(75.0, abs=1e-3)
    assert_invariants(container, items, result)


@pytest.mark.parametrize("algo_id", ALL_ALGORITHMS)
def test_rotation_required_to_fit(algo_id: AlgorithmId):
    container = ContainerSpec(id="c1", name="Narrow", length=20, width=50, height=30, max_weight=100)
    # Fits only if rotated so length=50 aligns with container.width=50
    rotatable = [ItemSpec(id="r1", name="Long", length=50, width=20, height=30, weight=10, allow_rotation=True)]
    res_rot = get_algorithm(algo_id).pack(container, rotatable)
    assert res_rot.packed_count == 1
    assert_invariants(container, rotatable, res_rot)

    locked = [ItemSpec(id="r2", name="Locked", length=50, width=20, height=30, weight=10, allow_rotation=False)]
    res_locked = get_algorithm(algo_id).pack(container, locked)
    assert res_locked.packed_count == 0
    assert res_locked.unpacked_count == 1
    assert_invariants(container, locked, res_locked)


@pytest.mark.parametrize("algo_id", ALL_ALGORITHMS)
def test_unpackable_oversized_and_weight_limit(algo_id: AlgorithmId):
    container = ContainerSpec(id="c1", name="Light", length=100, width=100, height=100, max_weight=30)
    items = [
        ItemSpec(id="huge", name="TooBig", length=120, width=20, height=20, weight=5),
        ItemSpec(id="heavy1", name="Heavy1", length=20, width=20, height=20, weight=20),
        ItemSpec(id="heavy2", name="Heavy2", length=20, width=20, height=20, weight=20),
    ]
    result = get_algorithm(algo_id).pack(container, items)
    assert result.packed_count == 1
    assert result.unpacked_count == 2
    assert_invariants(container, items, result)


@pytest.mark.parametrize("algo_id", ALL_ALGORITHMS)
def test_fragile_and_stacking_constraints(algo_id: AlgorithmId):
    container = ContainerSpec(id="c1", name="Stack", length=40, width=40, height=80, max_weight=100)
    items = [
        ItemSpec(id="frag", name="Fragile", length=40, width=40, height=40, weight=5, is_fragile=True),
        ItemSpec(id="solid", name="Solid", length=40, width=40, height=40, weight=5, is_fragile=False),
    ]
    result = get_algorithm(algo_id).pack(container, items)
    assert_invariants(container, items, result)


@pytest.mark.parametrize("algo_id", ALL_ALGORITHMS)
def test_determinism(algo_id: AlgorithmId):
    container = ContainerSpec(id="c1", name="Det", length=80, width=60, height=60, max_weight=200)
    items = [
        ItemSpec(id="x1", name="Box1", length=40, width=30, height=30, weight=10, quantity=3),
        ItemSpec(id="x2", name="Box2", length=25, width=25, height=25, weight=5, quantity=4),
    ]
    r1 = get_algorithm(algo_id).pack(container, items)
    r2 = get_algorithm(algo_id).pack(container, items)
    assert r1.placements == r2.placements
    assert r1.space_utilization == r2.space_utilization


def test_backtracking_search_limits():
    container = ContainerSpec(id="c1", name="Small", length=100, width=100, height=100, max_weight=500)
    items = [ItemSpec(id="m", name="Unit", length=20, width=20, height=20, weight=2, quantity=12)]
    solver = BacktrackingPackingAlgorithm(max_nodes=50, max_time_seconds=0.5)
    result = solver.pack(container, items)
    assert result.execution_time_ms < 1000.0
    assert result.packed_count >= 1
    assert_invariants(container, items, result)


@pytest.mark.parametrize("algo_id", ALL_ALGORITHMS)
def test_invalid_dimensions_rejected(algo_id: AlgorithmId):
    container = ContainerSpec(id="c1", name="Valid", length=100, width=100, height=100, max_weight=100)
    bad = [ItemSpec(id="bad", name="Zero", length=0, width=10, height=10, weight=1)]
    with pytest.raises(ValueError):
        get_algorithm(algo_id).pack(container, bad)
