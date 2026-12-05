"""Optimization execution API endpoints (Phase 1 contract)."""

from fastapi import APIRouter, Depends

from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.common import PlaceholderNotice
from app.schemas.optimization import OptimizationRunRequest, OptimizationRunResponse
from app.services.optimization_service import OptimizationService

router = APIRouter(prefix="/optimization", tags=["Optimization"])
service = OptimizationService()


@router.get("/status", response_model=PlaceholderNotice)
async def optimization_engine_status() -> PlaceholderNotice:
    """Report Phase 1 optimization engine status."""
    return PlaceholderNotice(
        implemented=False,
        phase="Phase 2",
        message="3D packing solvers (FFD, BFD, Greedy, Backtracking) will be implemented in Phase 2.",
        details="Phase 1 establishes the solver contract, domain models, and API schemas.",
    )


@router.post("/run", response_model=OptimizationRunResponse)
async def run_optimization(
    request: OptimizationRunRequest,
    user: AuthenticatedUser = Depends(get_current_user),
):
    return service.run_optimization(user.id, request)
