"""Algorithm registry mapping AlgorithmId enum values to solver instances."""

from typing import Callable, Dict, List

from app.algorithms.backtracking import BacktrackingPackingAlgorithm
from app.algorithms.base import BasePackingAlgorithm
from app.algorithms.bfd import BestFitDecreasingAlgorithm
from app.algorithms.ffd import FirstFitDecreasingAlgorithm
from app.algorithms.greedy import GreedyPackingAlgorithm
from app.algorithms.types import AlgorithmId

_ALGORITHM_FACTORIES: Dict[AlgorithmId, Callable[[], BasePackingAlgorithm]] = {
    AlgorithmId.FFD: FirstFitDecreasingAlgorithm,
    AlgorithmId.BFD: BestFitDecreasingAlgorithm,
    AlgorithmId.GREEDY: GreedyPackingAlgorithm,
    AlgorithmId.BACKTRACKING: BacktrackingPackingAlgorithm,
}


def get_algorithm(algorithm_id: AlgorithmId) -> BasePackingAlgorithm:
    """Instantiate and return the registered packing algorithm."""
    factory = _ALGORITHM_FACTORIES.get(algorithm_id)
    if factory is None:
        raise ValueError(f"Unsupported packing algorithm: '{algorithm_id}'.")
    return factory()


def list_algorithms() -> List[AlgorithmId]:
    """Return all registered algorithm identifiers."""
    return list(_ALGORITHM_FACTORIES.keys())
