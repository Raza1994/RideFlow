import axios from 'axios'
import type {
  AdminDashboardResponse,
  LocationSuggestion,
  LoginResponse,
  Ride,
  RoutePreviewResponse,
  User,
  VehicleType,
} from '../types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

export const TOKEN_STORAGE_KEY = 'rideflow_token'
export const USER_STORAGE_KEY = 'rideflow_user'

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
})

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string' && detail.trim()) {
      return detail
    }
    if (Array.isArray(detail) && detail.length > 0) {
      return detail.map((d) => d.msg || String(d)).join(', ')
    }
    if (error.message) {
      return error.message
    }
  }
  if (error instanceof Error && error.message) {
    return error.message
  }
  return fallback
}

export const authApi = {
  async login(email: string, password: string): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>('/api/auth/login', { email, password })
    return data
  },
  async me(): Promise<User> {
    const { data } = await apiClient.get<User>('/api/auth/me')
    return data
  },
}

export const locationsApi = {
  async search(query: string): Promise<LocationSuggestion[]> {
    const { data } = await apiClient.get<LocationSuggestion[]>('/api/locations/search', {
      params: { q: query },
    })
    return data
  },
}

export const ridesApi = {
  async routePreview(payload: {
    pickup_lat: number
    pickup_lng: number
    destination_lat: number
    destination_lng: number
  }): Promise<RoutePreviewResponse> {
    const { data } = await apiClient.post<RoutePreviewResponse>('/api/rides/route-preview', payload)
    return data
  },
  async createRide(payload: {
    pickup_name: string
    pickup_lat: number
    pickup_lng: number
    destination_name: string
    destination_lat: number
    destination_lng: number
    road_distance_km: number
    estimated_duration_min: number
    vehicle_type: VehicleType
  }): Promise<Ride> {
    const { data } = await apiClient.post<Ride>('/api/rides', payload)
    return data
  },
  async getMyRides(): Promise<Ride[]> {
    const { data } = await apiClient.get<Ride[]>('/api/rides/my-rides')
    return data
  },
  async getAvailableRides(): Promise<Ride[]> {
    const { data } = await apiClient.get<Ride[]>('/api/rides/available')
    return data
  },
  async acceptRide(rideId: number): Promise<Ride> {
    const { data } = await apiClient.post<Ride>(`/api/rides/${rideId}/accept`)
    return data
  },
  async startRide(rideId: number): Promise<Ride> {
    const { data } = await apiClient.post<Ride>(`/api/rides/${rideId}/start`)
    return data
  },
  async completeRide(rideId: number): Promise<Ride> {
    const { data } = await apiClient.post<Ride>(`/api/rides/${rideId}/complete`)
    return data
  },
  async cancelRide(rideId: number): Promise<Ride> {
    const { data } = await apiClient.post<Ride>(`/api/rides/${rideId}/cancel`)
    return data
  },
}

export const adminApi = {
  async getDashboard(): Promise<AdminDashboardResponse> {
    const { data } = await apiClient.get<AdminDashboardResponse>('/api/admin/dashboard')
    return data
  },
}
