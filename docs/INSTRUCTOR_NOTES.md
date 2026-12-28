# Instructor Notes — RideFlow Workshop

## Intended workshop challenges

The starter application intentionally contains three small, observable issues for the AI-assisted coding activity:

1. **Fare mismatch:** the route preview uses the shared fare service, while ride creation adds an extra INR 10 to the stored fare.
2. **Cancellation UI refresh:** the cancellation request updates the backend, but the passenger dashboard does not update the displayed ride row immediately.
3. **Ride history ordering:** the ride-history endpoint returns the oldest rides first rather than the newest rides first.

These are deliberately bounded exercises. Participants should investigate, propose a small plan, make one change at a time, and verify each fix.

## Map vehicle markers

The passenger map displays multiple Bike, Auto, and Car icons in nearby random positions. Their positions drift slightly every few seconds to create an Uber-style demonstration. These are simulated visual markers only; the application does not receive real driver GPS locations or provide live vehicle tracking.

## Workshop boundary

RideFlow is an educational local MVP. Do not present it as a production ride-hailing service. Public OpenStreetMap, Nominatim, and OSRM services are subject to usage policies, rate limits, and availability.
