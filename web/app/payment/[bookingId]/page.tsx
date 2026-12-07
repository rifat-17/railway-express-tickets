import type { Metadata } from "next"
import Link from "next/link"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import {
  ArrowLeft,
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

import { PayNowButton } from "@/components/payment/pay-now-button"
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
  title: "Payment — Railway Express",
  description: "Review your saved booking before paying.",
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
  nid: "National ID (NID)",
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
}

type PaymentPageProps = {
  params: Promise<{
    bookingId: string
  }>
}

async function loadBooking(bookingId: string): Promise<{
  booking: BookingRecord | null
  error: string | null
}> {
  const cookieStore = await cookies()

  try {
    const response = await fetch(
      `${apiUrl}/api/v1/bookings/${encodeURIComponent(bookingId)}`,
      {
        headers: { cookie: cookieStore.toString() },
        cache: "no-store",
      }
    )

    const payload = (await response.json()) as {
      success?: boolean
      data?: BookingRecord
      error?: { message?: string }
    }

    if (!response.ok || !payload.success || !payload.data) {
      return {
        booking: null,
        error: payload.error?.message ?? "Unable to load this booking.",
      }
    }

    return { booking: payload.data, error: null }
  } catch {
    return {
      booking: null,
      error: "Unable to reach the booking service right now.",
    }
  }
}

export default async function PaymentPage({ params }: PaymentPageProps) {
  const { bookingId } = await params
  const session = await getServerSession()

  if (!session) {
    redirect(`/login?next=${encodeURIComponent(`/payment/${bookingId}`)}`)
  }

  const { booking, error } = await loadBooking(bookingId)

  if (!booking) {
    return (
      <main className="mx-auto max-w-[1240px] px-5 pt-10 pb-20 sm:px-8 lg:pt-12">
        <div className="space-y-6">
          <Link
            href="/search"
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "gap-1.5 px-2.5 text-ink-soft hover:text-ink"
            )}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to search
          </Link>

          <Card>
            <CardContent className="px-6 py-12 text-center">
              <CircleAlert
                className="mx-auto size-6 text-destructive"
                aria-hidden="true"
              />
              <p className="mt-4 font-display text-base font-semibold text-ink">
                Booking unavailable
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {error ?? "We couldn't find this booking."}
              </p>
              <div className="mt-5">
                <Link
                  href="/search"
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
        </div>
      </main>
    )
  }

  const fromStation = getStation(booking.from)
  const toStation = getStation(booking.to)
  const fromLabel = fromStation
    ? `${fromStation.city} (${booking.from})`
    : booking.from
  const toLabel = toStation ? `${toStation.city} (${booking.to})` : booking.to
  const formattedDate = booking.date
    ? formatJourneyDate(booking.date)
    : "Date not specified"
  const coachLabel = coachClassLabels[booking.coachClass] ?? booking.coachClass
  const passengerCount = booking.passengers.length
  const backToSearchQuery = new URLSearchParams({
    from: booking.from,
    to: booking.to,
    passengers: String(passengerCount),
  })
  if (booking.date) {
    backToSearchQuery.set("date", booking.date)
  }
  const backToSearchHref = `/search?${backToSearchQuery.toString()}`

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
          <p className="text-sm font-medium text-signal">Payment</p>
          <h1 className="mt-1 font-display text-[clamp(1.75rem,3vw,2.25rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-ink">
            Review and pay
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Your booking is saved. Review the details below before paying.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  {booking.trainNumber ? (
                    <Badge variant="default" className="font-mono uppercase">
                      #{booking.trainNumber}
                    </Badge>
                  ) : null}
                  <CardTitle>{booking.trainName}</CardTitle>
                </div>
                <CardDescription>Your selected journey</CardDescription>
              </CardHeader>

              <CardContent>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-border bg-canvas/60 px-4 py-3.5 text-sm text-ink-soft">
                  <span className="inline-flex items-center gap-2 font-medium text-ink">
                    <TrainFront
                      className="size-4 text-signal"
                      aria-hidden="true"
                    />
                    {fromLabel}
                    <ArrowRight
                      className="size-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                    {toLabel}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays
                      className="size-4 text-signal"
                      aria-hidden="true"
                    />
                    {formattedDate}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="size-4 text-signal" aria-hidden="true" />
                    {passengerCount}{" "}
                    {passengerCount === 1 ? "passenger" : "passengers"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Ticket className="size-4 text-signal" aria-hidden="true" />
                    {coachLabel}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Passengers</CardTitle>
                <CardDescription>
                  Travellers on this booking request.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3">
                {booking.passengers.map((passenger, index) => (
                  <div
                    key={`${passenger.idNumber}-${index}`}
                    className="rounded-2xl border border-border bg-canvas/40 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium text-ink">
                        {passenger.fullName}
                      </p>
                      <span className="text-xs font-medium text-muted">
                        Passenger {index + 1}
                        {index === 0 ? " (Primary)" : ""}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {passenger.age} years old ·{" "}
                      {genderLabels[passenger.gender] ?? passenger.gender}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {idTypeLabels[passenger.idType] ?? passenger.idType}:{" "}
                      <span className="font-mono text-ink-soft">
                        {passenger.idNumber}
                      </span>
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Contact &amp; requests</CardTitle>
                <CardDescription>
                  We will send your ticket and journey updates here.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3 text-sm">
                <p className="inline-flex items-center gap-2 text-ink">
                  <Mail className="size-4 text-signal" aria-hidden="true" />
                  {booking.contactEmail}
                </p>
                <p className="inline-flex items-center gap-2 text-ink">
                  <Phone className="size-4 text-signal" aria-hidden="true" />
                  {booking.contactPhone}
                </p>
                <div className="rounded-2xl border border-border bg-canvas/40 px-4 py-3 text-sm text-muted">
                  <p className="text-xs font-medium tracking-wide text-muted uppercase">
                    Special requests
                  </p>
                  <p className="mt-1 leading-relaxed text-ink-soft">
                    {booking.specialRequests || "None"}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <aside className="lg:sticky lg:top-28 lg:self-start">
            <Card>
              <CardHeader>
                <CardTitle>Booking summary</CardTitle>
                <CardDescription>Status and payment</CardDescription>
              </CardHeader>

              <CardContent className="space-y-4 text-sm">
                <div className="flex items-start justify-between gap-4">
                  <span className="text-muted">Booking ID</span>
                  <span className="text-right font-mono text-xs font-semibold break-all text-ink">
                    {booking.bookingId}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted">Status</span>
                  <Badge variant="warning" className="capitalize">
                    {booking.status}
                  </Badge>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <span className="text-muted">Coach</span>
                  <span className="text-right font-medium text-ink">
                    {coachLabel}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <span className="text-muted">Passengers</span>
                  <span className="text-right font-medium text-ink">
                    {passengerCount}
                  </span>
                </div>

                <div className="border-t border-border pt-4">
                  <PayNowButton bookingId={booking.bookingId} />
                </div>
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>
    </main>
  )
}
