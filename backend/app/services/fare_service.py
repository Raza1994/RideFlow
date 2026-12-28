"""Fare calculation service using the RideFlow educational pricing model."""

BASE_FARE_INR = 45.0
PER_KM_RATE_INR = 14.0

VEHICLE_MULTIPLIERS: dict[str, float] = {
    "BIKE": 0.70,
    "AUTO": 0.85,
    "CAR": 1.00,
}


def calculate_fare(distance_km: float, vehicle_type: str) -> float:
    """Calculate estimated fare in INR for a given road distance and vehicle type."""
    normalized_type = vehicle_type.upper()
    if normalized_type not in VEHICLE_MULTIPLIERS:
        raise ValueError(f"Unsupported vehicle type: {vehicle_type}")

    multiplier = VEHICLE_MULTIPLIERS[normalized_type]
    raw_fare = (BASE_FARE_INR + distance_km * PER_KM_RATE_INR) * multiplier
    return round(raw_fare, 2)


def calculate_all_vehicle_fares(distance_km: float) -> list[dict[str, float | str]]:
    """Return fare estimates for all supported vehicle categories."""
    return [
        {
            "vehicle_type": vehicle_type,
            "multiplier": multiplier,
            "fare": calculate_fare(distance_km, vehicle_type),
        }
        for vehicle_type, multiplier in VEHICLE_MULTIPLIERS.items()
    ]
