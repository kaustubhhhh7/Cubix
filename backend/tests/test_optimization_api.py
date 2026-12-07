"""FastAPI endpoint tests for POST /api/v1/optimization/run."""

from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.algorithms.types import AlgorithmId
from app.core.security import AuthenticatedUser, get_current_user
from app.main import app


@pytest.fixture(autouse=True)
def override_auth():
    app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
        id=str(uuid4()), email="engineer@cubix.local"
    )
    yield
    app.dependency_overrides.clear()


client = TestClient(app)


@pytest.mark.parametrize("algo", [a.value for a in AlgorithmId])
def test_run_optimization_endpoint_all_algorithms(algo: str):
    payload = {
        "project_id": str(uuid4()),
        "algorithm": algo,
        "container": {
            "name": "Standard 100",
            "length": 100,
            "width": 100,
            "height": 100,
            "max_weight": 500,
        },
        "objects": [
            {
                "id": str(uuid4()),
                "name": "Crate A",
                "length": 50,
                "width": 50,
                "height": 50,
                "weight": 20,
                "quantity": 2,
                "allow_rotation": True,
            },
            {
                "id": str(uuid4()),
                "name": "Oversized Crate",
                "length": 150,
                "width": 20,
                "height": 20,
                "weight": 5,
                "quantity": 1,
            },
        ],
    }

    response = client.post("/api/v1/optimization/run", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["algorithm"] == algo
    assert data["packed_count"] == 2
    assert data["unpacked_count"] == 1
    assert len(data["packed_objects"]) == 2
    assert len(data["unpacked_objects"]) == 1
    assert data["space_utilization"] == pytest.approx(25.0, abs=1e-2)
    assert data["weight_utilization"] == pytest.approx(8.0, abs=1e-2)
    assert data["execution_time_ms"] >= 0.0


def test_run_optimization_invalid_dimensions_returns_422():
    payload = {
        "project_id": str(uuid4()),
        "algorithm": "ffd",
        "container": {
            "name": "Invalid",
            "length": -10,
            "width": 50,
            "height": 50,
            "max_weight": 100,
        },
        "objects": [],
    }
    response = client.post("/api/v1/optimization/run", json=payload)
    assert response.status_code == 422
