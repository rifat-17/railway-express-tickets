import type { Metadata } from "next"

import { SearchExperience } from "@/components/hero/search-experience"
import {
  TrainSearchResults,
  type PublicTrain,
} from "@/components/search/train-search-results"
import { getStation } from "@/lib/stations"

export const metadata: Metadata = {
  title: "Search trains — Railway Express",
  description:
    "Search available trains across Bangladesh by origin, destination, date, and passengers.",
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

async function getFilteredTrains(filters: {
  from: string
  to: string
  date: string | null
  passengers: number
}): Promise<{
  trains: PublicTrain[]
  total: number
  error: string | null
}> {
  const query = new URLSearchParams({
    from: filters.from,
    to: filters.to,
    passengers: String(filters.passengers),
  })
  if (filters.date) {
    query.set("date", filters.date)
  }

  try {
    const response = await fetch(`${apiUrl}/api/v1/trains?${query.toString()}`, {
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

  const { trains, total, error } = await getFilteredTrains({
    from: initialFrom,
    to: initialTo,
    date: initialDate,
    passengers: initialPassengers,
  })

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

      <TrainSearchResults
        trains={trains}
        total={total}
        error={error}
        from={initialFrom}
        to={initialTo}
        date={initialDate}
        passengers={initialPassengers}
      />
    </main>
  )
}
