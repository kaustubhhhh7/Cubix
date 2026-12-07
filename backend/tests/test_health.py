"""Basic API smoke tests."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_endpoint():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["app_name"] == "Cubix API"
    assert "supabase_configured" in payload


def test_optimization_status_active():
    response = client.get("/api/v1/optimization/status")
    assert response.status_code == 200
    payload = response.json()
    assert payload["implemented"] is True
    assert payload["phase"] == "Phase 2"
