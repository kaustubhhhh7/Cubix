"""Top-level API router."""

from fastapi import APIRouter

from app.api.v1 import containers, health, objects, optimization, projects

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health.router)
api_router.include_router(projects.router)
api_router.include_router(containers.router)
api_router.include_router(objects.router)
api_router.include_router(optimization.router)
