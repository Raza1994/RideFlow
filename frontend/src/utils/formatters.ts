import type { RideStatus, VehicleType } from '../types'

export function formatCurrency(amount: number): string {
  return `₹${amount.toFixed(2)}`
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

export const VEHICLE_META: Record<
  VehicleType,
  { label: string; subtitle: string; capacity: string; etaNote: string }
> = {
  BIKE: {
    label: 'Bike',
    subtitle: 'Quick solo commute',
    capacity: '1 seat',
    etaNote: 'Fastest in traffic',
  },
  AUTO: {
    label: 'Auto',
    subtitle: 'Everyday city rides',
    capacity: '3 seats',
    etaNote: 'Affordable & open-air',
  },
  CAR: {
    label: 'Car',
    subtitle: 'AC sedan comfort',
    capacity: '4 seats',
    etaNote: 'Comfortable cabin',
  },
}

export const STATUS_STYLES: Record<RideStatus, { bg: string; text: string; dot: string; label: string }> = {
  REQUESTED: {
    bg: 'bg-neutral-100',
    text: 'text-neutral-800',
    dot: 'bg-neutral-500',
    label: 'Requested',
  },
  ACCEPTED: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    dot: 'bg-emerald-500',
    label: 'Accepted',
  },
  STARTED: {
    bg: 'bg-emerald-100',
    text: 'text-emerald-800',
    dot: 'bg-emerald-600',
    label: 'In Progress',
  },
  COMPLETED: {
    bg: 'bg-neutral-900',
    text: 'text-white',
    dot: 'bg-emerald-400',
    label: 'Completed',
  },
  CANCELLED: {
    bg: 'bg-red-50',
    text: 'text-red-700',
    dot: 'bg-red-500',
    label: 'Cancelled',
  },
}

export function sortRidesNewestFirst<T extends { created_at?: string | null }>(
  rides: T[]
): T[] {
  return rides
    .map((ride, index) => ({
      ride,
      index,
      timestamp: ride.created_at ? Date.parse(ride.created_at) : NaN,
    }))
    .sort((a, b) => {
      const aValid = Number.isFinite(a.timestamp)
      const bValid = Number.isFinite(b.timestamp)

      // Valid dates always appear before missing or invalid dates.
      if (aValid && !bValid) return -1
      if (!aValid && bValid) return 1

      // Preserve original order when both dates are invalid.
      if (!aValid && !bValid) return a.index - b.index

      // Newest date first.
      return b.timestamp - a.timestamp || a.index - b.index
    })
    .map((item) => item.ride)
}