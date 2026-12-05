"use client"

import { ArrowRight } from "lucide-react"

import { getStation, popularRoutes } from "@/lib/stations"

type PopularRoutesProps = {
  onSelect: (from: string, to: string) => void
}

export function PopularRoutes({ onSelect }: PopularRoutesProps) {
  return (
    <div id="routes" className="mt-8 scroll-mt-28">
      <div className="flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm font-medium text-ink">Popular routes</p>

        <div className="flex flex-wrap gap-2">
          {popularRoutes.map((route) => {
            const origin = getStation(route.from)
            const destination = getStation(route.to)

            if (!origin || !destination) {
              return null
            }

            return (
              <button
                key={`${route.from}-${route.to}`}
                type="button"
                onClick={() => onSelect(route.from, route.to)}
                className="group inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-[13px] font-medium text-ink-soft transition-colors hover:border-signal/40 hover:text-signal"
              >
                <span>{origin.city}</span>
                <ArrowRight
                  className="size-3.5 text-muted transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
                <span>{destination.city}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
