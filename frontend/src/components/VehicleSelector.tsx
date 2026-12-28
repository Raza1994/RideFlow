import { Bike, Car, CheckCircle2, Truck } from 'lucide-react'
import type { VehicleFareEstimate, VehicleType } from '../types'
import { VEHICLE_META, formatCurrency } from '../utils/formatters'

interface VehicleSelectorProps {
  fares: VehicleFareEstimate[]
  selected: VehicleType
  onSelect: (vehicle: VehicleType) => void
}

function VehicleIcon({ type }: { type: VehicleType }) {
  if (type === 'BIKE') return <Bike className="h-5 w-5" />
  if (type === 'AUTO') return <Truck className="h-5 w-5" />
  return <Car className="h-5 w-5" />
}

export function VehicleSelector({ fares, selected, onSelect }: VehicleSelectorProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
          Choose Ride
        </span>
        <span className="text-xs text-emerald-700 font-medium">All categories available</span>
      </div>

      <div className="grid grid-cols-1 gap-2">
        {fares.map((item) => {
          const meta = VEHICLE_META[item.vehicle_type]
          const isSelected = selected === item.vehicle_type
          return (
            <button
              key={item.vehicle_type}
              type="button"
              onClick={() => onSelect(item.vehicle_type)}
              className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                isSelected
                  ? 'border-emerald-600 bg-emerald-50/60 ring-1 ring-emerald-600'
                  : 'border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    isSelected ? 'bg-emerald-600 text-white' : 'bg-neutral-100 text-neutral-800'
                  }`}
                >
                  <VehicleIcon type={item.vehicle_type} />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-neutral-950">{meta.label}</span>
                    <span className="text-xs text-neutral-500">· {meta.capacity}</span>
                  </div>
                  <p className="text-xs text-neutral-500">{meta.subtitle}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-neutral-950">
                  {formatCurrency(item.fare)}
                </span>
                {isSelected && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
