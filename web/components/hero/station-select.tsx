"use client"

import { ChevronDown, MapPin } from "lucide-react"
import { cn } from "cn"

import type { Station } from "@/lib/stations"
import { getStationLabel } from "@/lib/stations"

type StationSelectProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  stations: readonly Station[]
  invalid?: boolean
  describedBy?: string
  className?: string
}

export function StationSelect({
  id,
  label,
  value,
  onChange,
  stations,
  invalid = false,
  describedBy,
  className,
}: StationSelectProps) {
  return (
    <div
      className={cn(
        "group relative flex min-w-0 flex-col gap-1 rounded-2xl px-4 py-3 transition-colors focus-within:bg-canvas/70 focus-within:ring-2 focus-within:ring-signal/40",
        invalid && "bg-danger-soft/50 ring-1 ring-danger/30",
        className
      )}
    >
      <label
        htmlFor={id}
        className="text-[11px] font-medium leading-none text-muted"
      >
        {label}
      </label>

      <div className="flex min-w-0 items-center gap-2">
        <MapPin
          className="size-4 shrink-0 text-signal"
          strokeWidth={1.9}
          aria-hidden="true"
        />
        <select
          id={id}
          name={id}
          value={value}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? describedBy : undefined}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 cursor-pointer appearance-none truncate bg-transparent pr-1 text-[15px] font-semibold text-ink outline-none"
        >
          <option value="" disabled>
            Select station
          </option>
          {stations.map((station) => (
            <option key={station.code} value={station.code}>
              {getStationLabel(station)}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none size-4 shrink-0 text-muted transition-colors group-focus-within:text-signal"
          strokeWidth={1.9}
          aria-hidden="true"
        />
      </div>
    </div>
  )
}
