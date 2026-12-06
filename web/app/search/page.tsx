import type { Metadata } from "next"
import { CircleAlert, TrainFront } from "lucide-react"

import { SearchExperience } from "@/components/hero/search-experience"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { getStation } from "@/lib/stations"

export const metadata: Metadata = {
  title: "Search trains — Railway Express",
  description:
    "Search available trains across Bangladesh by origin, destination, date, and passengers.",
}

type PublicTrain = {
  id: string
  number: string
  name: string
  seatCapacity: number
  status: "active" | "inactive"
}

type SearchPageProps = {
  searchParams: Promise<{
    from?: string | string[]
    to?: string | string[]
    date?: string | string[]
    passengers?: string | string[]
  }>
}

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5001"

function pickSingle(value?: string | string[]): string | undefined {
  return typeof value === "string" ? value : undefined
}

async function getAllTrains(): Promise<{
  trains: PublicTrain[]
  total: number
  error: string | null
}> {
  try {
    const response = await fetch(`${apiUrl}/api/v1/trains`, {
      cache: "no-store",
    })

    const payload = (await response.json()) as {
      success?: boolean
      data?: PublicTrain[]
      meta?: { total?: number }
      error?: { message?: string }
    }

    if (!response.ok || !payload.success || !payload.data) {
      return {
        trains: [],
        total: 0,
        error: payload.error?.message ?? "Unable to load trains right now.",
      }
    }

    return {
      trains: payload.data,
      total: payload.meta?.total ?? payload.data.length,
      error: null,
    }
  } catch {
    return {
      trains: [],
      total: 0,
      error: "Unable to reach the API server. Make sure the backend is running.",
    }
  }
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams
  const rawFrom = pickSingle(params.from)?.toUpperCase()
  const rawTo = pickSingle(params.to)?.toUpperCase()
  const rawDate = pickSingle(params.date)
  const rawPassengers = pickSingle(params.passengers)

  const initialFrom = rawFrom && getStation(rawFrom) ? rawFrom : "DHK"
  const initialTo = rawTo && getStation(rawTo) ? rawTo : "CTG"
  const initialDate =
    rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : null
  const parsedPassengers = rawPassengers
    ? Number.parseInt(rawPassengers, 10)
    : 1
  const initialPassengers =
    Number.isFinite(parsedPassengers) &&
    parsedPassengers >= 1 &&
    parsedPassengers <= 100
      ? parsedPassengers
      : 1

  const { trains, total, error } = await getAllTrains()

  return (
    <main className="mx-auto max-w-[1240px] px-5 pt-10 pb-20 sm:px-8 lg:pt-12">
      <SearchExperience
        key={`${initialFrom}-${initialTo}-${initialDate ?? "default"}-${initialPassengers}`}
        initialFrom={initialFrom}
        initialTo={initialTo}
        initialDate={initialDate}
        initialPassengers={initialPassengers}
        showPopularRoutes={false}
      />

      <section aria-labelledby="trains-count-heading" className="mt-10 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h1
              id="trains-count-heading"
              className="font-display text-xl font-semibold tracking-[-0.02em] text-ink sm:text-2xl"
            >
              All trains
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Showing all registered trains (search filters not applied yet).
            </p>
          </div>

          <Badge variant="default" className="px-3.5 py-1.5 text-sm">
            <TrainFront className="size-4" aria-hidden="true" />
            <span>
              Total trains: <strong className="font-semibold">{total}</strong>
            </span>
          </Badge>
        </div>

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
                No trains have been registered yet.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {trains.map((train) => (
              <Card key={train.id}>
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div className="min-w-0 space-y-1">
                    <p className="font-mono text-xs font-semibold tracking-wide text-signal-deep uppercase">
                      #{train.number}
                    </p>
                    <h2 className="truncate font-display text-base font-semibold text-ink">
                      {train.name}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {train.seatCapacity} seats
                    </p>
                  </div>

                  <Badge
                    variant={train.status === "active" ? "default" : "warning"}
                    className="shrink-0 capitalize"
                  >
                    {train.status}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
