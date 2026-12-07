"""Object item API endpoints."""

from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.object_item import ObjectItemCreate, ObjectItemRead, ObjectItemUpdate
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


@router.patch("/{object_id}", response_model=ObjectItemRead)
async def update_object(
    object_id: UUID,
    payload: ObjectItemUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
):
    updated = service.update_object(user.id, object_id, payload)
    if updated is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Object not found.")
    return updated


@router.delete("/{object_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_object(
    object_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
):
    deleted = service.delete_object(user.id, object_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Object not found.")
