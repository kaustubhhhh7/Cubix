"""Optimization execution API endpoints."""

from fastapi import APIRouter, Depends

from app.algorithms.registry import list_algorithms
from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.common import PlaceholderNotice
from app.schemas.optimization import OptimizationRunRequest, OptimizationRunResponse
from app.services.optimization_service import OptimizationService

router = APIRouter(prefix="/optimization", tags=["Optimization"])
service = OptimizationService()


@router.get("/status", response_model=PlaceholderNotice)
async def optimization_engine_status() -> PlaceholderNotice:
    """Report optimization engine readiness and available algorithms."""
    algos = ", ".join(a.value for a in list_algorithms())
    return PlaceholderNotice(
        implemented=True,
        phase="Phase 2",
        message=f"3D packing engine active. Registered algorithms: {algos}.",
        details="Supports boundary, AABB collision, weight, 6-orientation rotation, and stacking validation.",
    )


@router.post("/run", response_model=OptimizationRunResponse)
async def run_optimization(
    request: OptimizationRunRequest,
    user: AuthenticatedUser = Depends(get_current_user),
) -> OptimizationRunResponse:
    return service.run_optimization(user.id, request)
