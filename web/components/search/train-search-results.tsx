"use client"

import { useState } from "react"
import {
  Armchair,
  ArrowRight,
  CalendarDays,
  Check,
  CircleAlert,
  TrainFront,
  Users,
} from "lucide-react"
import { cn } from "cn"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { formatJourneyDate } from "@/lib/dates"
import { getStation } from "@/lib/stations"

export type PublicTrain = {
  id: string
  number: string
  name: string
  seatCapacity: number
  status: "active" | "inactive"
}

type TrainSearchResultsProps = {
  trains: PublicTrain[]
  total: number
  error: string | null
  from: string
  to: string
  date: string | null
  passengers: number
}

export function TrainSearchResults({
  trains,
  total,
  error,
  from,
  to,
  date,
  passengers,
}: TrainSearchResultsProps) {
  const [selectedTrainId, setSelectedTrainId] = useState<string | null>(null)

  const fromStation = getStation(from)
  const toStation = getStation(to)
  const fromLabel = fromStation ? `${fromStation.city} (${from})` : from
  const toLabel = toStation ? `${toStation.city} (${to})` : to
  const formattedDate = date ? formatJourneyDate(date) : "Tomorrow"

  const selectedTrain =
    trains.find((train) => train.id === selectedTrainId) ?? null

  return (
    <section aria-labelledby="trains-count-heading" className="mt-10 space-y-6">
      {/* Results header + total count */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h1
            id="trains-count-heading"
            className="font-display text-xl font-semibold tracking-[-0.02em] text-ink sm:text-2xl"
          >
            Available trains
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {fromLabel} → {toLabel} · {formattedDate} · {passengers}{" "}
            {passengers === 1 ? "passenger" : "passengers"}
          </p>
        </div>

        <Badge variant="default" className="px-3.5 py-1.5 text-sm">
          <TrainFront className="size-4" aria-hidden="true" />
          <span>
            Total trains: <strong className="font-semibold">{total}</strong>
          </span>
        </Badge>
      </div>

      {/* Selected train confirmation banner */}
      {selectedTrain && (
        <Card className="border-signal/35 bg-signal-soft/50">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default">
                  <Check className="size-3.5" aria-hidden="true" />
                  Selected train
                </Badge>
                <span className="font-mono text-xs font-semibold text-signal-deep uppercase">
                  #{selectedTrain.number}
                </span>
                <span className="font-display text-base font-semibold text-ink">
                  {selectedTrain.name}
                </span>
              </div>
              <p className="text-sm text-ink-soft">
                {fromLabel} → {toLabel} · {formattedDate} · {passengers}{" "}
                {passengers === 1 ? "passenger" : "passengers"} ·{" "}
                {selectedTrain.seatCapacity} seats total
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedTrainId(null)}
                className="h-9 rounded-xl px-3.5"
              >
                Clear
              </Button>
              <Button
                type="button"
                size="sm"
                disabled
                title="Seat selection will be enabled once trips and seat maps are connected"
                className="h-9 gap-1.5 rounded-xl bg-signal px-4 text-primary-foreground"
              >
                Continue to seats
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-destructive/25 bg-danger-soft px-4 py-3.5 text-sm text-destructive"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      ) : trains.length === 0 ? (
        <Card>
          <CardContent className="px-6 py-12 text-center">
            <p className="font-display text-base font-semibold text-ink">
              No trains available
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              No active trains matched your search criteria.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {trains.map((train) => {
            const isSelected = train.id === selectedTrainId

            return (
              <Card
                key={train.id}
                className={cn(
                  "transition-all",
                  isSelected
                    ? "border-signal ring-2 ring-signal/20"
                    : "hover:border-line-strong"
                )}
              >
                <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
                    <span
                      className={cn(
                        "flex size-11 shrink-0 items-center justify-center rounded-xl",
                        isSelected
                          ? "bg-signal text-primary-foreground"
                          : "bg-signal-soft text-signal"
                      )}
                    >
                      <TrainFront
                        className="size-5"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    </span>

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold tracking-wide text-signal-deep uppercase">
                          #{train.number}
                        </span>
                        <h2 className="truncate font-display text-base font-semibold text-ink sm:text-lg">
                          {train.name}
                        </h2>
                        <Badge
                          variant={
                            train.status === "active" ? "default" : "warning"
                          }
                          className="capitalize"
                        >
                          {train.status}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground sm:text-sm">
                        <span className="inline-flex items-center gap-1.5">
                          <ArrowRight className="size-3.5 text-signal" aria-hidden="true" />
                          {fromLabel} → {toLabel}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="size-3.5 text-signal" aria-hidden="true" />
                          {formattedDate}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Armchair className="size-3.5 text-signal" aria-hidden="true" />
                          {train.seatCapacity} seats
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="size-3.5 text-signal" aria-hidden="true" />
                          {passengers}{" "}
                          {passengers === 1 ? "passenger" : "passengers"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <Button
                      type="button"
                      variant={isSelected ? "secondary" : "default"}
                      size="lg"
                      onClick={() =>
                        setSelectedTrainId(isSelected ? null : train.id)
                      }
                      aria-pressed={isSelected}
                      className={cn(
                        "h-10 gap-1.5 rounded-xl px-4 text-sm font-medium",
                        !isSelected &&
                          "bg-signal text-primary-foreground hover:bg-signal-deep"
                      )}
                    >
                      {isSelected ? (
                        <>
                          <Check className="size-4" aria-hidden="true" />
                          Selected
                        </>
                      ) : (
                        <>
                          Select train
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </section>
  )
}
