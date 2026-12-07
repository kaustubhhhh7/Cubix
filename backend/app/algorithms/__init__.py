"""DSA Algorithms package (independent of FastAPI routes)."""
from app.algorithms.backtracking import BacktrackingPackingAlgorithm
from app.algorithms.backtracking import BacktrackingPackingAlgorithm
from app.algorithms.base import BasePackingAlgorithm, Orientation
from app.algorithms.bfd import BestFitDecreasingAlgorithm
from app.algorithms.ffd import FirstFitDecreasingAlgorithm
from app.algorithms.greedy import GreedyPackingAlgorithm
from app.algorithms.registry import get_algorithm, list_algorithms
from app.algorithms.types import AlgorithmId

__all__ = [
    "AlgorithmId",
    "BacktrackingPackingAlgorithm",
    "BasePackingAlgorithm",
    "BestFitDecreasingAlgorithm",
    "FirstFitDecreasingAlgorithm",
    "GreedyPackingAlgorithm",
    "Orientation",
    "get_algorithm",
    "list_algorithms",
]
