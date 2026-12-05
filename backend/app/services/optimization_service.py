"""Optimization orchestration service (Phase 1 placeholder)."""

from fastapi import HTTPException, status

from app.schemas.optimization import OptimizationRunRequest


class OptimizationService:
    """Coordinates 3D packing execution and result persistence.

    Concrete DSA solvers (FFD, BFD, Greedy, Backtracking) will be wired in Phase 2.
    """

    def run_optimization(self, user_id: str, request: OptimizationRunRequest) -> None:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail=(
                f"Optimization solver '{request.algorithm.value}' is scheduled for Phase 2. "
                "Phase 1 provides the API contract without returning mock packing results."
            ),
        )
