"""Container API endpoints."""

from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.container import ContainerCreate, ContainerRead, ContainerUpdate
from app.services.container_service import ContainerService

router = APIRouter(prefix="/containers", tags=["Containers"])
service = ContainerService()


@router.get("", response_model=List[ContainerRead])
async def list_containers(user: AuthenticatedUser = Depends(get_current_user)):
    return service.list_containers(user.id)


@router.post("", response_model=ContainerRead, status_code=status.HTTP_201_CREATED)
async def create_container(
    payload: ContainerCreate,
    user: AuthenticatedUser = Depends(get_current_user),
):
    return service.create_container(user.id, payload)


@router.delete("/{container_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_container(
    container_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
):
    deleted = service.delete_container(user.id, container_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Container not found.")


@router.patch("/{container_id}", response_model=ContainerRead)
async def update_container(
    container_id: UUID,
    payload: ContainerUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
):
    updated = service.update_container(user.id, container_id, payload)
    if updated is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Container not found.")
    return updated
