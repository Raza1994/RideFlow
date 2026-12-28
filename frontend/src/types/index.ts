export type UserRole = 'PASSENGER' | 'DRIVER' | 'ADMIN'

export type VehicleType = 'BIKE' | 'AUTO' | 'CAR'

export type RideStatus = 'REQUESTED' | 'ACCEPTED' | 'STARTED' | 'COMPLETED' | 'CANCELLED'

export interface User {
  id: number
  name: string
  email: string
  role: UserRole
  vehicle_type?: VehicleType | null
}

export interface LoginResponse {
  access_token: string
  token_type: string
  user: User
}

export interface LocationSuggestion {
  display_name: string
  short_name: string
  lat: number
  lng: number
  address_type?: string | null
}

export interface VehicleFareEstimate {
  vehicle_type: VehicleType
  multiplier: number
  fare: number
}

export interface GeoJsonLineString {
  type: 'LineString'
  coordinates: [number, number][]
}

export interface RoutePreviewResponse {
  distance_km: number
  duration_min: number
  geometry: GeoJsonLineString
  source: string
  fares: VehicleFareEstimate[]
}

export interface Ride {
  id: number
  passenger_id: number
  driver_id: number | null
  passenger_name: string | null
  passenger_email: string | null
  driver_name: string | null
  driver_email: string | null
  pickup_name: string
  pickup_lat: number
  pickup_lng: number
  destination_name: string
  destination_lat: number
  destination_lng: number
  road_distance_km: number
  estimated_duration_min: number
  vehicle_type: VehicleType
  fare: number
  status: RideStatus
  created_at: string
  updated_at: string
}

export interface AdminStatusCounts {
  requested: number
  accepted: number
  started: number
  completed: number
  cancelled: number
}

export interface AdminDashboardResponse {
  total_rides: number
  status_counts: AdminStatusCounts
  recent_rides: Ride[]
}
