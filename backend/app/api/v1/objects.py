"""Object item API endpoints."""

from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, status

from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.object_item import ObjectItemCreate, ObjectItemRead
from app.services.object_service import ObjectService

router = APIRouter(prefix="/objects", tags=["Objects"])
service = ObjectService()


@router.get("/project/{project_id}", response_model=List[ObjectItemRead])
async def list_project_objects(
    project_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
):
    return service.list_objects(user.id, project_id)


@router.post("", response_model=ObjectItemRead, status_code=status.HTTP_201_CREATED)
async def create_object(
    payload: ObjectItemCreate,
    user: AuthenticatedUser = Depends(get_current_user),
):
    return service.create_object(user.id, payload)
