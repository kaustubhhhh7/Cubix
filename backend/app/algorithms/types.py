"""Algorithm identifiers and shared constants."""

from enum import Enum


class AlgorithmId(str, Enum):
    FFD = "ffd"
    BFD = "bfd"
    GREEDY = "greedy"
    BACKTRACKING = "backtracking"
