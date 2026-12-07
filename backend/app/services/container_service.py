"""Container management service (Phase 1 Supabase-backed scaffold)."""

from typing import Any, Dict, List, Optional
from uuid import UUID

from fastapi import HTTPException, status

from app.database.supabase_client import get_supabase_client
from app.schemas.container import ContainerCreate, ContainerUpdate


class ContainerService:
    """Handles CRUD operations for 3D storage containers."""

    TABLE = "containers"

    @staticmethod
    def _require_client():
        client = get_supabase_client()
        if client is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Supabase is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY.",
            )
        return client

    def list_containers(self, user_id: str) -> List[Dict[str, Any]]:
        client = self._require_client()
        response = (
            client.table(self.TABLE)
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .execute()
        )
        return response.data or []

    def create_container(self, user_id: str, payload: ContainerCreate) -> Dict[str, Any]:
        client = self._require_client()
        data = payload.model_dump(mode="json")
        data["user_id"] = user_id
        response = client.table(self.TABLE).insert(data).execute()
        if not response.data:
            raise HTTPException(status_code=400, detail="Failed to create container.")
        return response.data[0]

    def delete_container(self, user_id: str, container_id: UUID) -> bool:
        client = self._require_client()
        response = (
            client.table(self.TABLE)
            .delete()
            .eq("id", str(container_id))
            .eq("user_id", user_id)
            .execute()
        )
        return bool(response.data)

    def update_container(
        self, user_id: str, container_id: UUID, payload: ContainerUpdate
    ) -> Optional[Dict[str, Any]]:
        client = self._require_client()
        data = payload.model_dump(mode="json", exclude_unset=True)
        if not data:
            raise HTTPException(status_code=400, detail="No fields provided for update.")
        response = (
            client.table(self.TABLE)
            .update(data)
            .eq("id", str(container_id))
            .eq("user_id", user_id)
            .execute()
        )
        return response.data[0] if response.data else None
