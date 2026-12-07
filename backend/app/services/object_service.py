"""Object management service (Phase 1 Supabase-backed scaffold)."""

from typing import Any, Dict, List, Optional
from uuid import UUID

from fastapi import HTTPException, status

from app.database.supabase_client import get_supabase_client
from app.schemas.object_item import ObjectItemCreate, ObjectItemUpdate


class ObjectService:
    """Handles CRUD operations for packable 3D objects."""

    TABLE = "objects"

    @staticmethod
    def _require_client():
        client = get_supabase_client()
        if client is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Supabase is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY.",
            )
        return client

    def list_objects(self, user_id: str, project_id: UUID) -> List[Dict[str, Any]]:
        client = self._require_client()
        response = (
            client.table(self.TABLE)
            .select("*")
            .eq("user_id", user_id)
            .eq("project_id", str(project_id))
            .order("created_at", desc=False)
            .execute()
        )
        return response.data or []

    def create_object(self, user_id: str, payload: ObjectItemCreate) -> Dict[str, Any]:
        client = self._require_client()
        data = payload.model_dump(mode="json")
        data["user_id"] = user_id
        response = client.table(self.TABLE).insert(data).execute()
        if not response.data:
            raise HTTPException(status_code=400, detail="Failed to create object.")
        return response.data[0]

    def update_object(
        self, user_id: str, object_id: UUID, payload: ObjectItemUpdate
    ) -> Optional[Dict[str, Any]]:
        client = self._require_client()
        data = payload.model_dump(mode="json", exclude_unset=True)
        if not data:
            raise HTTPException(status_code=400, detail="No fields provided for update.")
        response = (
            client.table(self.TABLE)
            .update(data)
            .eq("id", str(object_id))
            .eq("user_id", user_id)
            .execute()
        )
        return response.data[0] if response.data else None

    def delete_object(self, user_id: str, object_id: UUID) -> bool:
        client = self._require_client()
        response = (
            client.table(self.TABLE)
            .delete()
            .eq("id", str(object_id))
            .eq("user_id", user_id)
            .execute()
        )
        return bool(response.data)
