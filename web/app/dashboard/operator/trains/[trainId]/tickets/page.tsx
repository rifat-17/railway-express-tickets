import type { Metadata } from "next"
import { cookies } from "next/headers"
import { CircleAlert, Ticket, Users } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { formatJourneyDate } from "@/lib/dates"
import { getStation } from "@/lib/stations"

export const metadata: Metadata = {
  title: "Tickets — Railway Express",
  description: "View tickets booked for this train.",
}

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5001"

const coachClassLabels: Record<string, string> = {
  SNIGDHA: "Snigdha (AC Chair)",
  AC_B: "AC Berth",
  AC_S: "AC Seat",
  S_CHAIR: "Shovon Chair",
  SHOVAN: "Shovon",
}

type BookingPassenger = {
  fullName: string
  age: number
  gender: string
  idType: string
  idNumber: string
}

type TrainBooking = {
  bookingId: string
  trainNumber: string | null
  trainName: string
  from: string
  to: string
  date: string | null
  coachClass: string
  contactEmail: string
  contactPhone: string
  passengers: BookingPassenger[]
  status: string
  createdAt: string
}

type TrainTicketsPageProps = {
  params: Promise<{
    trainId: string
  }>
}

function stationLabel(code: string): string {
  const station = getStation(code)
  return station ? `${station.city} (${code})` : code
}

function formatDate(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return "—"
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date)
}

async function getTrainBookings(trainId: string): Promise<{
  bookings: TrainBooking[]
  error: string | null
}> {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()

  try {
    const response = await fetch(
      `${apiUrl}/api/v1/bookings/train/${encodeURIComponent(trainId)}`,
      {
        headers: cookieHeader ? { cookie: cookieHeader } : undefined,
        cache: "no-store",
      }
    )

    const payload = (await response.json()) as {
      success?: boolean
      data?: TrainBooking[]
      error?: { message?: string }
    }

    if (!response.ok || !payload.success || !payload.data) {
      return {
        bookings: [],
        error:
          payload.error?.message ?? "Unable to load bookings for this train.",
      }
    }

    return { bookings: payload.data, error: null }
  } catch {
    return {
      bookings: [],
      error:
        "Unable to reach the API server. Make sure the backend is running.",
    }
  }
}

export default async function TrainTicketsPage({
  params,
}: TrainTicketsPageProps) {
  const { trainId } = await params
  const { bookings, error } = await getTrainBookings(trainId)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-signal">Operations</p>
          <h1 className="mt-1 font-display text-[clamp(1.75rem,3vw,2.25rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-ink">
            Tickets
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Passenger bookings made for this train.
          </p>
        </div>

        <span className="inline-flex items-center gap-2 self-start rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm font-medium text-ink-soft sm:self-auto">
          <Ticket
            className="size-4 text-signal"
            strokeWidth={1.9}
            aria-hidden="true"
          />
          <span>{bookings.length} bookings</span>
        </span>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-danger/25 bg-danger-soft px-4 py-3.5 text-sm text-danger"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      ) : bookings.length === 0 ? (
        <section
          aria-label="Train tickets"
          className="rounded-[24px] border border-line bg-surface px-6 py-14 text-center shadow-[0_24px_60px_-52px_rgba(11,31,42,0.45)]"
        >
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-signal-soft text-signal">
            <Ticket className="size-6" strokeWidth={1.9} aria-hidden="true" />
          </span>
          <p className="mt-4 font-display text-base font-semibold text-ink">
            No bookings yet
          </p>
          <p className="mx-auto mt-1 max-w-[44ch] text-sm leading-relaxed text-muted">
            Tickets booked for this train will appear here.
          </p>
        </section>
      ) : (
        <section
          aria-label="Train bookings"
          className="overflow-hidden rounded-[24px] border border-line bg-surface shadow-[0_24px_60px_-52px_rgba(11,31,42,0.45)]"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-line bg-canvas/60 text-xs font-medium tracking-wide text-muted uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Passenger
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Journey
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Coach
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Contact
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Booked
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {bookings.map((booking) => {
                  const passengerCount = booking.passengers.length
                  const coachLabel =
                    coachClassLabels[booking.coachClass] ?? booking.coachClass
                  const isPaid = booking.status === "paid"

                  return (
                    <tr
                      key={booking.bookingId}
                      className="align-top transition-colors hover:bg-canvas/40"
                    >
                      <td className="px-4 py-4">
                        <p className="font-medium text-ink">
                          {booking.passengers
                            .map((passenger) => passenger.fullName)
                            .join(", ") || "—"}
                        </p>
                        <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted">
                          <Users className="size-3.5" aria-hidden="true" />
                          {passengerCount}{" "}
                          {passengerCount === 1 ? "passenger" : "passengers"}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-ink">
                          {stationLabel(booking.from)} →{" "}
                          {stationLabel(booking.to)}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {booking.date
                            ? formatJourneyDate(booking.date)
                            : "Date not specified"}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-ink-soft">{coachLabel}</td>
                      <td className="px-4 py-4">
                        <p className="break-all text-ink-soft">
                          {booking.contactEmail}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {booking.contactPhone}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <Badge
                          variant={isPaid ? "default" : "warning"}
                          className="capitalize"
                        >
                          {booking.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-4 text-ink-soft">
                        {formatDate(booking.createdAt)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
