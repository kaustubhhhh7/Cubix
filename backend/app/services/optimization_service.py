"""Optimization orchestration service."""

from typing import List, Optional, Tuple
from uuid import UUID

from fastapi import HTTPException, status

from app.algorithms.registry import get_algorithm
from app.database.supabase_client import get_supabase_client
from app.models.domain import ContainerSpec, ItemSpec, PackingResult
from app.schemas.optimization import (
    ObjectPlacementSchema,
    OptimizationRunRequest,
    OptimizationRunResponse,
    UnpackedObjectSchema,
)


class OptimizationService:
    """Coordinates 3D packing execution via the algorithm registry."""

    @staticmethod
    def _build_inline_specs(request: OptimizationRunRequest) -> Tuple[ContainerSpec, List[ItemSpec]]:
        assert request.container is not None
        c = request.container
        container = ContainerSpec(
            id=str(c.id or request.project_id),
            name=c.name,
            length=c.length,
            width=c.width,
            height=c.height,
            max_weight=c.max_weight,
            unit=c.unit,
            weight_unit=c.weight_unit,
        )
        items = [
            ItemSpec(
                id=str(obj.id),
                name=obj.name,
                length=obj.length,
                width=obj.width,
                height=obj.height,
                weight=obj.weight,
                quantity=obj.quantity,
                allow_rotation=obj.allow_rotation,
                is_fragile=obj.is_fragile,
                max_stack_weight=obj.max_stack_weight,
                priority=obj.priority,
            )
            for obj in (request.objects or [])
        ]
        return container, items

    @staticmethod
    def _load_supabase_specs(user_id: str, project_id: UUID) -> Tuple[ContainerSpec, List[ItemSpec]]:
        client = get_supabase_client()
        if client is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=(
                    "Supabase is not configured. Provide inline container & objects in the "
                    "request or configure SUPABASE_URL and SUPABASE_SECRET_KEY."
                ),
            )

        project_resp = (
            client.table("optimization_projects")
            .select("*")
            .eq("id", str(project_id))
            .eq("user_id", user_id)
            .execute()
        )
        if not project_resp.data:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

        project = project_resp.data[0]
        container_id = project.get("container_id")
        if not container_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Project does not have an assigned container.",
            )

        container_resp = (
            client.table("containers")
            .select("*")
            .eq("id", str(container_id))
            .eq("user_id", user_id)
            .execute()
        )
        if not container_resp.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Assigned container not found.",
            )

        c = container_resp.data[0]
        container = ContainerSpec(
            id=str(c["id"]),
            name=c["name"],
            length=float(c["length"]),
            width=float(c["width"]),
            height=float(c["height"]),
            max_weight=float(c["max_weight"]),
            unit=c.get("unit", "cm"),
            weight_unit=c.get("weight_unit", "kg"),
        )

        objects_resp = (
            client.table("objects")
            .select("*")
            .eq("project_id", str(project_id))
            .eq("user_id", user_id)
            .execute()
        )
        items = [
            ItemSpec(
                id=str(obj["id"]),
                name=obj["name"],
                length=float(obj["length"]),
                width=float(obj["width"]),
                height=float(obj["height"]),
                weight=float(obj["weight"]),
                quantity=int(obj.get("quantity", 1)),
                allow_rotation=bool(obj.get("allow_rotation", True)),
                is_fragile=bool(obj.get("is_fragile", False)),
                max_stack_weight=(
                    float(obj["max_stack_weight"])
                    if obj.get("max_stack_weight") is not None
                    else None
                ),
                priority=int(obj.get("priority", 1)),
            )
            for obj in (objects_resp.data or [])
        ]
        return container, items

    @staticmethod
    def _persist_result(
        user_id: str,
        project_id: UUID,
        container_id: Optional[str],
        request: OptimizationRunRequest,
        result: PackingResult,
        total_weight: float,
    ) -> Optional[UUID]:
        client = get_supabase_client()
        if client is None:
            return None

        result_payload = {
            "user_id": user_id,
            "project_id": str(project_id),
            "container_id": container_id,
            "algorithm": request.algorithm.value,
            "space_utilization": result.space_utilization,
            "weight_utilization": result.weight_utilization,
            "packed_count": result.packed_count,
            "unpacked_count": result.unpacked_count,
            "total_weight": total_weight,
            "execution_time_ms": result.execution_time_ms,
            "status": "completed",
            "unpacked_items": [
                {
                    "object_id": u.object_id,
                    "instance_index": u.instance_index,
                    "reason": u.reason,
                }
                for u in result.unpacked
            ],
        }
        res = client.table("optimization_results").insert(result_payload).execute()
        if not res.data:
            raise HTTPException(status_code=500, detail="Failed to save optimization result.")
        result_id = str(res.data[0]["id"])

        if result.placements:
            placement_rows = [
                {
                    "user_id": user_id,
                    "result_id": result_id,
                    "object_id": p.object_id,
                    "instance_index": p.instance_index,
                    "pos_x": p.x,
                    "pos_y": p.y,
                    "pos_z": p.z,
                    "dim_x": p.dim_x,
                    "dim_y": p.dim_y,
                    "dim_z": p.dim_z,
                    "rotation": p.rotation,
                    "step_order": idx,
                }
                for idx, p in enumerate(result.placements)
            ]
            try:
                client.table("object_placements").insert(placement_rows).execute()
            except Exception as exc:
                # Roll back parent optimization_results row to avoid partial saves
                client.table("optimization_results").delete().eq("id", result_id).eq(
                    "user_id", user_id
                ).execute()
                raise HTTPException(
                    status_code=500, detail="Failed to save object placements; rolled back result."
                ) from exc

        return UUID(result_id)

    @staticmethod
    def _to_response(
        project_id: UUID,
        request: OptimizationRunRequest,
        result: PackingResult,
        result_id: Optional[UUID] = None,
    ) -> OptimizationRunResponse:
        return OptimizationRunResponse(
            result_id=result_id,
            project_id=project_id,
            algorithm=request.algorithm,
            space_utilization=result.space_utilization,
            weight_utilization=result.weight_utilization,
            packed_count=result.packed_count,
            unpacked_count=result.unpacked_count,
            packed_objects=[
                ObjectPlacementSchema(
                    object_id=UUID(p.object_id),
                    instance_index=p.instance_index,
                    x=p.x,
                    y=p.y,
                    z=p.z,
                    dim_x=p.dim_x,
                    dim_y=p.dim_y,
                    dim_z=p.dim_z,
                    rotation=p.rotation,
                )
                for p in result.placements
            ],
            unpacked_objects=[
                UnpackedObjectSchema(
                    object_id=UUID(u.object_id),
                    instance_index=u.instance_index,
                    reason=u.reason,
                )
                for u in result.unpacked
            ],
            execution_time_ms=result.execution_time_ms,
        )

    def run_optimization(
        self,
        user_id: str,
        request: OptimizationRunRequest,
    ) -> OptimizationRunResponse:
        if request.container is not None:
            container, items = self._build_inline_specs(request)
        else:
            container, items = self._load_supabase_specs(user_id, request.project_id)

        try:
            solver = get_algorithm(request.algorithm)
            result = solver.pack(container, items)
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=str(exc),
            ) from exc

        saved_id: Optional[UUID] = None
        if request.save_result:
            item_weights = {item.id: item.weight for item in items}
            total_weight = sum(item_weights.get(p.object_id, 0.0) for p in result.placements)
            container_id = (
                str(request.container.id)
                if request.container and request.container.id
                else (None if request.container else container.id)
            )
            saved_id = self._persist_result(
                user_id, request.project_id, container_id, request, result, total_weight
            )

        return self._to_response(request.project_id, request, result, result_id=saved_id)
