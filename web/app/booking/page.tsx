import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  TrainFront,
  Users,
} from "lucide-react"
import { cn } from "cn"

import { BookingForm } from "@/components/booking/booking-form"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatJourneyDate } from "@/lib/dates"
import { getServerSession } from "@/lib/session"
import { getStation } from "@/lib/stations"

export const metadata: Metadata = {
  title: "Booking — Railway Express",
  description: "Review your selected train and continue your booking.",
}

type BookingPageProps = {
  searchParams: Promise<{
    trainId?: string | string[]
    trainNumber?: string | string[]
    trainName?: string | string[]
    from?: string | string[]
    to?: string | string[]
    date?: string | string[]
    passengers?: string | string[]
  }>
}

function pickSingle(value?: string | string[]): string | undefined {
  return typeof value === "string" ? value : undefined
}

export default async function BookingPage({ searchParams }: BookingPageProps) {
  const params = await searchParams
  const trainId = pickSingle(params.trainId)
  const trainNumber = pickSingle(params.trainNumber)
  const trainName = pickSingle(params.trainName)
  const from = pickSingle(params.from)?.toUpperCase() ?? "DHK"
  const to = pickSingle(params.to)?.toUpperCase() ?? "CTG"
  const date = pickSingle(params.date)
  const rawPassengers = pickSingle(params.passengers)
  const parsedPassengers = rawPassengers
    ? Number.parseInt(rawPassengers, 10)
    : 1
  const passengers =
    Number.isFinite(parsedPassengers) &&
    parsedPassengers >= 1 &&
    parsedPassengers <= 100
      ? parsedPassengers
      : 1

  const searchQuery = new URLSearchParams({
    from,
    to,
    passengers: String(passengers),
  })
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    searchQuery.set("date", date)
  }
  const backToSearchHref = `/search?${searchQuery.toString()}`

  const bookingQuery = new URLSearchParams({
    from,
    to,
    passengers: String(passengers),
  })
  if (trainId) {
    bookingQuery.set("trainId", trainId)
  }
  if (trainNumber) {
    bookingQuery.set("trainNumber", trainNumber)
  }
  if (trainName) {
    bookingQuery.set("trainName", trainName)
  }
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    bookingQuery.set("date", date)
  }
  const bookingHref = `/booking?${bookingQuery.toString()}`

  const requiresSignIn = Boolean(trainId && trainName)
  const session = requiresSignIn ? await getServerSession() : null

  if (requiresSignIn && !session) {
    redirect(`/login?next=${encodeURIComponent(bookingHref)}`)
  }

  const fromStation = getStation(from)
  const toStation = getStation(to)
  const fromLabel = fromStation ? `${fromStation.city} (${from})` : from
  const toLabel = toStation ? `${toStation.city} (${to})` : to
  const formattedDate =
    date && /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? formatJourneyDate(date)
      : "Tomorrow"

  return (
    <main className="mx-auto max-w-[1240px] px-5 pt-10 pb-20 sm:px-8 lg:pt-12">
      <div className="space-y-6">
        <div>
          <Link
            href={backToSearchHref}
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "gap-1.5 px-2.5 text-ink-soft hover:text-ink"
            )}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to search
          </Link>
        </div>

        <div className="border-b border-border pb-6">
          <p className="text-sm font-medium text-signal">Booking</p>
          <h1 className="mt-1 font-display text-[clamp(1.75rem,3vw,2.25rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-ink">
            Complete your booking
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Review your selected train and journey details before choosing
            seats.
          </p>
        </div>

        {trainId && trainName ? (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  {trainNumber ? (
                    <Badge variant="default" className="font-mono uppercase">
                      #{trainNumber}
                    </Badge>
                  ) : null}
                  <CardTitle>{trainName}</CardTitle>
                </div>
                <CardDescription>
                  Selected train for your upcoming journey
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-border bg-canvas/60 px-4 py-3.5 text-sm text-ink-soft">
                  <span className="inline-flex items-center gap-2 font-medium text-ink">
                    <TrainFront className="size-4 text-signal" aria-hidden="true" />
                    {fromLabel}
                    <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    {toLabel}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-4 text-signal" aria-hidden="true" />
                    {formattedDate}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="size-4 text-signal" aria-hidden="true" />
                    {passengers} {passengers === 1 ? "passenger" : "passengers"}
                  </span>
                </div>
              </CardContent>
            </Card>

            <BookingForm
              key={`${trainId}-${passengers}`}
              trainId={trainId}
              trainNumber={trainNumber}
              trainName={trainName}
              from={from}
              to={to}
              date={date}
              passengers={passengers}
              initialPassengerName={session?.user.name ?? ""}
            />
          </div>
        ) : (
          <Card>
            <CardContent className="px-6 py-12 text-center">
              <p className="font-display text-base font-semibold text-ink">
                No train selected
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Return to search to choose a train for your journey.
              </p>
              <div className="mt-5">
                <Link
                  href={backToSearchHref}
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "h-10 gap-1.5 rounded-xl bg-signal px-4 text-sm font-medium text-primary-foreground hover:bg-signal-deep"
                  )}
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  Back to search
                </Link>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  )
}
