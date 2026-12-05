"""Project API endpoints."""

from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.project import ProjectCreate, ProjectRead, ProjectUpdate
from app.services.project_service import ProjectService

router = APIRouter(prefix="/projects", tags=["Projects"])
service = ProjectService()


@router.get("", response_model=List[ProjectRead])
async def list_projects(user: AuthenticatedUser = Depends(get_current_user)):
    return service.list_projects(user.id)


@router.post("", response_model=ProjectRead, status_code=status.HTTP_201_CREATED)
async def create_project(
    payload: ProjectCreate,
    user: AuthenticatedUser = Depends(get_current_user),
):
    return service.create_project(user.id, payload)


@router.patch("/{project_id}", response_model=ProjectRead)
async def update_project(
    project_id: UUID,
    payload: ProjectUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
):
    updated = service.update_project(user.id, project_id, payload)
    if updated is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    return updated
