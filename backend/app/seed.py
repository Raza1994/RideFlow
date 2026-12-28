"""Seed demo users and sample Delhi rides for local development."""

from sqlalchemy.orm import Session

from app.auth import hash_password
from app.models import Ride, RideStatus, User, UserRole, VehicleType


DEMO_USERS = [
    {
        "name": "Aarav Sharma",
        "email": "passenger@rideflow.demo",
        "password": "rideflow123",
        "role": UserRole.PASSENGER.value,
        "vehicle_type": None,
    },
    {
        "name": "Vikram Singh",
        "email": "driver@rideflow.demo",
        "password": "rideflow123",
        "role": UserRole.DRIVER.value,
        "vehicle_type": VehicleType.CAR.value,
    },
    {
        "name": "Rohan Verma",
        "email": "driver2@rideflow.demo",
        "password": "rideflow123",
        "role": UserRole.DRIVER.value,
        "vehicle_type": VehicleType.AUTO.value,
    },
    {
        "name": "Priya Nair",
        "email": "admin@rideflow.demo",
        "password": "rideflow123",
        "role": UserRole.ADMIN.value,
        "vehicle_type": None,
    },
]


def seed_database(db: Session) -> None:
    """Populate demo accounts and initial sample rides if the database is empty."""
    existing_users = {user.email: user for user in db.query(User).all()}

    for entry in DEMO_USERS:
        if entry["email"] not in existing_users:
            user = User(
                name=entry["name"],
                email=entry["email"],
                password_hash=hash_password(entry["password"]),
                role=entry["role"],
                vehicle_type=entry["vehicle_type"],
            )
            db.add(user)
            db.flush()
            existing_users[entry["email"]] = user

    db.commit()

    if db.query(Ride).count() == 0:
        passenger = existing_users["passenger@rideflow.demo"]
        driver1 = existing_users["driver@rideflow.demo"]
        driver2 = existing_users["driver2@rideflow.demo"]

        sample_rides = [
            Ride(
                passenger_id=passenger.id,
                driver_id=driver1.id,
                pickup_name="Connaught Place, New Delhi",
                pickup_lat=28.6315,
                pickup_lng=77.2167,
                destination_name="India Gate, New Delhi",
                destination_lat=28.6129,
                destination_lng=77.2295,
                road_distance_km=3.4,
                estimated_duration_min=11.0,
                vehicle_type=VehicleType.CAR.value,
                fare=92.6,
                status=RideStatus.COMPLETED.value,
            ),
            Ride(
                passenger_id=passenger.id,
                driver_id=driver2.id,
                pickup_name="Hauz Khas Village, New Delhi",
                pickup_lat=28.5535,
                pickup_lng=77.1944,
                destination_name="Qutub Minar, Mehrauli, New Delhi",
                destination_lat=28.5245,
                destination_lng=77.1855,
                road_distance_km=4.8,
                estimated_duration_min=14.5,
                vehicle_type=VehicleType.AUTO.value,
                fare=95.37,
                status=RideStatus.COMPLETED.value,
            ),
            Ride(
                passenger_id=passenger.id,
                driver_id=None,
                pickup_name="Karol Bagh Metro Station, New Delhi",
                pickup_lat=28.6440,
                pickup_lng=77.1887,
                destination_name="Chandni Chowk, Old Delhi",
                destination_lat=28.6506,
                destination_lng=77.2303,
                road_distance_km=5.2,
                estimated_duration_min=18.0,
                vehicle_type=VehicleType.BIKE.value,
                fare=82.46,
                status=RideStatus.REQUESTED.value,
            ),
            Ride(
                passenger_id=passenger.id,
                driver_id=None,
                pickup_name="Nehru Place, New Delhi",
                pickup_lat=28.5494,
                pickup_lng=77.2519,
                destination_name="Lotus Temple, Kalkaji, New Delhi",
                destination_lat=28.5535,
                destination_lng=77.2588,
                road_distance_km=1.6,
                estimated_duration_min=6.5,
                vehicle_type=VehicleType.CAR.value,
                fare=67.4,
                status=RideStatus.CANCELLED.value,
            ),
        ]
        db.add_all(sample_rides)
        db.commit()
