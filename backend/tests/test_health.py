"""Starter health-check and authentication tests."""

from fastapi.testclient import TestClient


def test_health_check(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_demo_passenger_login(client: TestClient) -> None:
    response = client.post(
        "/api/auth/login",
        json={"email": "passenger@rideflow.demo", "password": "rideflow123"},
    )
    assert response.status_code == 200
    body = response.json()
    assert "access_token" in body
    assert body["user"]["role"] == "PASSENGER"


def test_invalid_login_rejected(client: TestClient) -> None:
    response = client.post(
        "/api/auth/login",
        json={"email": "passenger@rideflow.demo", "password": "wrong-password"},
    )
    assert response.status_code == 401
