"""Starter ride workflow tests with mocked OSRM routing."""

from unittest.mock import AsyncMock, patch
from fastapi.testclient import TestClient

from tests.conftest import login_and_get_headers


def test_route_preview_with_mocked_osrm(client: TestClient) -> None:
    headers = login_and_get_headers(client, "passenger@rideflow.demo")
    mock_route = {
        "distance_km": 5.0,
        "duration_min": 14.0,
        "geometry": {
            "type": "LineString",
            "coordinates": [[77.2167, 28.6315], [77.2295, 28.6129]],
        },
        "source": "OSRM",
    }

    with patch("app.routers.rides.get_road_route", new=AsyncMock(return_value=mock_route)):
        response = client.post(
            "/api/rides/route-preview",
            headers=headers,
            json={
                "pickup_lat": 28.6315,
                "pickup_lng": 77.2167,
                "destination_lat": 28.6129,
                "destination_lng": 77.2295,
            },
        )

    assert response.status_code == 200
    data = response.json()
    assert data["distance_km"] == 5.0
    assert data["source"] == "OSRM"
    assert len(data["fares"]) == 3


def test_driver_accept_prevents_duplicate_assignment(client: TestClient) -> None:
    passenger_headers = login_and_get_headers(client, "passenger@rideflow.demo")
    driver1_headers = login_and_get_headers(client, "driver@rideflow.demo")
    driver2_headers = login_and_get_headers(client, "driver2@rideflow.demo")

    create_resp = client.post(
        "/api/rides",
        headers=passenger_headers,
        json={
            "pickup_name": "Connaught Place, New Delhi",
            "pickup_lat": 28.6315,
            "pickup_lng": 77.2167,
            "destination_name": "India Gate, New Delhi",
            "destination_lat": 28.6129,
            "destination_lng": 77.2295,
            "road_distance_km": 5.0,
            "estimated_duration_min": 14.0,
            "vehicle_type": "CAR",
        },
    )
    assert create_resp.status_code == 201
    ride_id = create_resp.json()["id"]

    accept1 = client.post(f"/api/rides/{ride_id}/accept", headers=driver1_headers)
    assert accept1.status_code == 200
    assert accept1.json()["status"] == "ACCEPTED"

    accept2 = client.post(f"/api/rides/{ride_id}/accept", headers=driver2_headers)
    assert accept2.status_code == 409
