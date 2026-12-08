import type { Metadata } from "next"
import Link from "next/link"
import { cookies } from "next/headers"
import {
  ArrowRight,
  CalendarDays,
  CircleAlert,
  Mail,
  Phone,
  Ticket,
  TrainFront,
  Users,
} from "lucide-react"
import { cn } from "cn"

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
import { getStation } from "@/lib/stations"

export const metadata: Metadata = {
  title: "My bookings — Railway Express",
  description: "View your Railway Express bookings and tickets.",
}

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5001"

const coachClassLabels: Record<string, string> = {
  SNIGDHA: "Snigdha (AC Chair)",
  AC_B: "AC Berth",
  AC_S: "AC Seat",
  S_CHAIR: "Shovon Chair",
  SHOVAN: "Shovon",
}

const genderLabels: Record<string, string> = {
  male: "Male",
  female: "Female",
  other: "Other",
}

const idTypeLabels: Record<string, string> = {
  nid: "National ID",
  passport: "Passport",
  birth_certificate: "Birth Certificate",
}

type BookingPassenger = {
  fullName: string
  age: number
  gender: string
  idType: string
  idNumber: string
}

type BookingRecord = {
  bookingId: string
  trainNumber: string | null
  trainName: string
  from: string
  to: string
  date: string | null
  coachClass: string
  contactEmail: string
  contactPhone: string
  specialRequests: string
  status: string
  passengers: BookingPassenger[]
  createdAt: string
}

function formatCreatedAt(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return ""
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date)
}

async function loadBookings(): Promise<{
  bookings: BookingRecord[]
  error: string | null
}> {
  const cookieStore = await cookies()

  try {
    const response = await fetch(`${apiUrl}/api/v1/bookings`, {
      headers: { cookie: cookieStore.toString() },
      cache: "no-store",
    })

    const payload = (await response.json()) as {
      success?: boolean
      data?: BookingRecord[]
      error?: { message?: string }
    }

    if (!response.ok || !payload.success || !payload.data) {
      return {
        bookings: [],
        error: payload.error?.message ?? "Unable to load your bookings.",
      }
    }

    return { bookings: payload.data, error: null }
  } catch {
    return {
      bookings: [],
      error: "Unable to reach the booking service right now.",
    }
  }
}

function BookingCard({ booking }: { booking: BookingRecord }) {
  const fromStation = getStation(booking.from)
  const toStation = getStation(booking.to)
  const fromLabel = fromStation
    ? `${fromStation.city} (${booking.from})`
    : booking.from
  const toLabel = toStation ? `${toStation.city} (${booking.to})` : booking.to
  const journeyDate = booking.date
    ? formatJourneyDate(booking.date)
    : "Date not specified"
  const coachLabel = coachClassLabels[booking.coachClass] ?? booking.coachClass
  const passengerCount = booking.passengers.length
  const isPaid = booking.status === "paid"

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {booking.trainNumber ? (
                <Badge variant="outline" className="font-mono uppercase">
                  #{booking.trainNumber}
                </Badge>
              ) : null}
              <CardTitle>{booking.trainName}</CardTitle>
            </div>
            <CardDescription>
              Booked on {formatCreatedAt(booking.createdAt) || "—"}
            </CardDescription>
          </div>
          <Badge
            variant={isPaid ? "default" : "warning"}
            className="capitalize"
          >
            {booking.status}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-border bg-canvas/60 px-4 py-3.5 text-sm text-ink-soft">
          <span className="inline-flex items-center gap-2 font-medium text-ink">
            <TrainFront className="size-4 text-signal" aria-hidden="true" />
            {fromLabel}
            <ArrowRight
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            {toLabel}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4 text-signal" aria-hidden="true" />
            {journeyDate}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Ticket className="size-4 text-signal" aria-hidden="true" />
            {coachLabel}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-4 text-signal" aria-hidden="true" />
            {passengerCount} {passengerCount === 1 ? "passenger" : "passengers"}
          </span>
        </div>

        <div>
          <p className="text-xs font-medium tracking-wide text-muted uppercase">
            Passengers
          </p>
          <ul className="mt-2 space-y-2">
            {booking.passengers.map((passenger, index) => (
              <li
                key={`${passenger.idNumber}-${index}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-canvas/40 px-3.5 py-2.5 text-sm"
              >
                <span className="font-medium text-ink">
                  {passenger.fullName}
                </span>
                <span className="text-xs text-muted">
                  {passenger.age} yrs ·{" "}
                  {genderLabels[passenger.gender] ?? passenger.gender} ·{" "}
                  {idTypeLabels[passenger.idType] ?? passenger.idType}:{" "}
                  <span className="font-mono text-ink-soft">
                    {passenger.idNumber}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid gap-2 text-sm sm:grid-cols-2">
          <p className="inline-flex items-center gap-2 text-ink-soft">
            <Mail className="size-4 text-signal" aria-hidden="true" />
            {booking.contactEmail}
          </p>
          <p className="inline-flex items-center gap-2 text-ink-soft">
            <Phone className="size-4 text-signal" aria-hidden="true" />
            {booking.contactPhone}
          </p>
        </div>

        {booking.specialRequests ? (
          <div className="rounded-xl border border-border bg-canvas/40 px-4 py-3 text-sm">
            <p className="text-xs font-medium tracking-wide text-muted uppercase">
              Special requests
            </p>
            <p className="mt-1 leading-relaxed text-ink-soft">
              {booking.specialRequests}
            </p>
          </div>
        ) : null}

        <div className="border-t border-border pt-4 text-xs text-muted">
          Booking ID:{" "}
          <span className="font-mono font-medium break-all text-ink-soft">
            {booking.bookingId}
          </span>
        </div>
      </CardContent>
    </Card>
  )
}

export default async function PassengerBookingsPage() {
  const { bookings, error } = await loadBookings()

  return (
    <div className="space-y-8">
      <div className="border-b border-line pb-8">
        <p className="text-sm font-medium text-signal">Passenger</p>
        <h1 className="mt-1 font-display text-[clamp(1.75rem,3vw,2.25rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-ink">
          My bookings
        </h1>
        <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-muted">
          Your booked journeys and tickets will appear here.
        </p>
      </div>

      {error ? (
        <Card>
          <CardContent className="px-6 py-14 text-center">
            <CircleAlert
              className="mx-auto size-6 text-destructive"
              aria-hidden="true"
            />
            <p className="mt-4 font-display text-base font-semibold text-ink">
              Unable to load bookings
            </p>
            <p className="mt-1 text-sm text-muted">{error}</p>
          </CardContent>
        </Card>
      ) : bookings.length === 0 ? (
        <section
          aria-label="Bookings"
          className="rounded-[24px] border border-line bg-surface px-6 py-14 text-center shadow-[0_24px_60px_-52px_rgba(11,31,42,0.45)]"
        >
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-signal-soft text-signal">
            <Ticket className="size-6" strokeWidth={1.9} aria-hidden="true" />
          </span>
          <p className="mt-4 font-display text-base font-semibold text-ink">
            No bookings yet
          </p>
          <p className="mx-auto mt-1 max-w-[44ch] text-sm leading-relaxed text-muted">
            When you book a train, your journey details and payment status will
            show up here.
          </p>
          <div className="mt-6">
            <Link
              href="/#search"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-11 gap-2 rounded-full bg-signal px-5 text-sm font-medium text-primary-foreground shadow-[0_14px_30px_-16px_rgba(11,107,79,0.65)] hover:bg-signal-deep"
              )}
            >
              Find your train
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : (
        <section aria-label="Your bookings" className="space-y-4">
          {bookings.map((booking) => (
            <BookingCard key={booking.bookingId} booking={booking} />
          ))}
        </section>
      )}
    </div>
  )
}
