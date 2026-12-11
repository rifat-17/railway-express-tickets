import {
  Armchair,
  ArrowRight,
  BadgeCheck,
  Banknote,
  CircleAlert,
  Ticket,
  TrainFront,
  Users,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export type AdminOverviewData = {
  totals: {
    users: number
    trains: number
    bookings: number
    passengers: number
    paidBookings: number
    unpaidBookings: number
  }
  revenue: {
    currency: string
    collected: number
    pending: number
    failed: number
    refunded: number
  }
  usersByRole: Array<{ role: string; count: number }>
  trainsByStatus: Array<{ status: string; count: number }>
  bookingsByStatus: Array<{
    status: string
    bookings: number
    passengers: number
  }>
  bookingsByCoachClass: Array<{
    coachClass: string
    bookings: number
    passengers: number
  }>
  topRoutes: Array<{
    from: string
    to: string
    bookings: number
    passengers: number
  }>
  paymentsByStatus: Array<{
    status: string
    attempts: number
    amount: number
  }>
  recentBookings: Array<{
    id: string
    userName: string | null
    trainNumber: string | null
    trainName: string
    from: string
    to: string
    date: string | null
    coachClass: string
    status: string
    passengerCount: number
    createdAt: string | null
  }>
}

type AdminOverviewProps = {
  data: AdminOverviewData | null
  error?: string | null
}

const numberFormat = new Intl.NumberFormat("en-US")

const currencyFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 0,
})

const coachClassLabels: Record<string, string> = {
  SNIGDHA: "Snigdha",
  AC_B: "AC Berth",
  AC_S: "AC Seat",
  S_CHAIR: "Shovan Chair",
  SHOVAN: "Shovan",
}

const bookingStatusLabels: Record<string, string> = {
  paid: "Paid",
  unpaid: "Awaiting payment",
}

const roleLabels: Record<string, string> = {
  passenger: "Passengers",
  operator: "Operators",
  admin: "Admins",
}

const toneClasses = {
  signal: "bg-signal-soft text-signal",
  brass: "bg-brass-soft text-brass",
  danger: "bg-danger-soft text-danger",
} as const

type Tone = keyof typeof toneClasses

function badgeTone(status: string): string {
  switch (status) {
    case "paid":
    case "success":
    case "active":
      return "border-signal/25 bg-signal-soft text-signal-deep"
    case "pending":
    case "processing":
    case "unpaid":
      return "border-brass/30 bg-brass-soft text-brass"
    case "failed":
    case "cancelled":
    case "inactive":
      return "border-danger/25 bg-danger-soft text-danger"
    default:
      return "border-line bg-canvas text-ink-soft"
  }
}

function formatNumber(value: number): string {
  return numberFormat.format(Number.isFinite(value) ? value : 0)
}

function formatMoney(value: number): string {
  return currencyFormat.format(Number.isFinite(value) ? value : 0)
}

function countLabel(count: number, singular: string, plural: string): string {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`
}

function formatDate(value: string | null): string {
  if (!value) {
    return "—"
  }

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

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "signal",
}: {
  label: string
  value: string
  hint: string
  icon: LucideIcon
  tone?: Tone
}) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-4 p-5 sm:p-6">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wider text-muted uppercase">
            {label}
          </p>
          <p className="mt-2 font-display text-[clamp(1.6rem,2.4vw,2rem)] leading-none font-semibold tracking-[-0.03em] text-ink">
            {value}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-muted">{hint}</p>
        </div>
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full",
            toneClasses[tone]
          )}
        >
          <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
        </span>
      </CardContent>
    </Card>
  )
}

function EmptyState({ children }: { children: string }) {
  return <p className="px-1 py-6 text-sm text-muted">{children}</p>
}

function CoachClassBreakdown({
  rows,
}: {
  rows: AdminOverviewData["bookingsByCoachClass"]
}) {
  const peak = Math.max(1, ...rows.map((row) => row.passengers))

  return (
    <ul className="space-y-4">
      {rows.map((row) => {
        const width = Math.round((row.passengers / peak) * 100)

        return (
          <li key={row.coachClass}>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium text-ink">
                {coachClassLabels[row.coachClass] ?? row.coachClass}
              </span>
              <span className="text-muted">
                {formatNumber(row.bookings)} bookings ·{" "}
                {formatNumber(row.passengers)} pax
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-canvas">
              <div
                className="h-full rounded-full bg-signal"
                style={{ width: `${width}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function AdminOverview({ data, error = null }: AdminOverviewProps) {
  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-6">
        <p className="text-sm font-medium text-signal">Administration</p>
        <h1 className="mt-1 font-display text-[clamp(1.75rem,3vw,2.25rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-ink">
          Platform overview
        </h1>
        <p className="mt-1.5 max-w-[62ch] text-sm leading-relaxed text-muted">
          Revenue, bookings, and account activity across the whole Railway
          Express network.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-danger/25 bg-danger-soft px-4 py-3.5 text-sm text-danger"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}

      {!data ? null : (
        <>
          {/* Headline numbers */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Accounts"
              value={formatNumber(data.totals.users)}
              hint={`${countLabel(
                data.usersByRole.find((row) => row.role === "passenger")?.count ??
                  0,
                "passenger",
                "passengers"
              )} · ${countLabel(
                data.usersByRole.find((row) => row.role === "operator")?.count ??
                  0,
                "operator",
                "operators"
              )}`}
              icon={Users}
            />
            <StatCard
              label="Trains"
              value={formatNumber(data.totals.trains)}
              hint={`${formatNumber(
                data.trainsByStatus.find((row) => row.status === "active")
                  ?.count ?? 0
              )} active`}
              icon={TrainFront}
              tone="brass"
            />
            <StatCard
              label="Bookings"
              value={formatNumber(data.totals.bookings)}
              hint={`${formatNumber(
                data.totals.paidBookings
              )} paid · ${formatNumber(data.totals.unpaidBookings)} unpaid`}
              icon={Ticket}
            />
            <StatCard
              label="Passengers"
              value={formatNumber(data.totals.passengers)}
              hint="Travellers across all bookings"
              icon={Armchair}
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {/* Revenue */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex items-center justify-between gap-3">
                  <CardTitle>Payments</CardTitle>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-signal-soft px-3 py-1 text-xs font-medium text-signal-deep">
                    <BadgeCheck
                      className="size-3.5"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    {data.revenue.currency}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-start gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-signal-soft text-signal">
                    <Banknote
                      className="size-5"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </span>
                  <div>
                    <p className="text-xs font-semibold tracking-wider text-muted uppercase">
                      Collected
                    </p>
                    <p className="mt-1 font-display text-[clamp(1.9rem,3vw,2.5rem)] leading-none font-semibold tracking-[-0.03em] text-ink">
                      {formatMoney(data.revenue.collected)}
                    </p>
                  </div>
                </div>

                <dl className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-3">
                  <div>
                    <dt className="text-xs font-semibold tracking-wider text-muted uppercase">
                      Pending
                    </dt>
                    <dd className="mt-1 text-lg font-semibold text-brass">
                      {formatMoney(data.revenue.pending)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold tracking-wider text-muted uppercase">
                      Failed
                    </dt>
                    <dd className="mt-1 text-lg font-semibold text-danger">
                      {formatMoney(data.revenue.failed)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold tracking-wider text-muted uppercase">
                      Refunded
                    </dt>
                    <dd className="mt-1 text-lg font-semibold text-ink-soft">
                      {formatMoney(data.revenue.refunded)}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>

            {/* Bookings by status */}
            <Card>
              <CardHeader>
                <CardTitle>Bookings by status</CardTitle>
              </CardHeader>
              <CardContent>
                {data.bookingsByStatus.length === 0 ? (
                  <EmptyState>No bookings have been created yet.</EmptyState>
                ) : (
                  <ul className="space-y-3">
                    {data.bookingsByStatus.map((row) => (
                      <li
                        key={row.status}
                        className="flex items-center justify-between gap-3"
                      >
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
                            badgeTone(row.status)
                          )}
                        >
                          {bookingStatusLabels[row.status] ?? row.status}
                        </span>
                        <span className="text-sm text-muted">
                          <span className="font-semibold text-ink">
                            {formatNumber(row.bookings)}
                          </span>{" "}
                          bookings · {formatNumber(row.passengers)} passengers
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {/* Coach class */}
            <Card>
              <CardHeader>
                <CardTitle>Coach class</CardTitle>
              </CardHeader>
              <CardContent>
                {data.bookingsByCoachClass.length === 0 ? (
                  <EmptyState>No coach class activity yet.</EmptyState>
                ) : (
                  <CoachClassBreakdown rows={data.bookingsByCoachClass} />
                )}
              </CardContent>
            </Card>

            {/* Top routes */}
            <Card>
              <CardHeader>
                <CardTitle>Top routes</CardTitle>
              </CardHeader>
              <CardContent>
                {data.topRoutes.length === 0 ? (
                  <EmptyState>No routes have been booked yet.</EmptyState>
                ) : (
                  <ol className="space-y-3">
                    {data.topRoutes.map((route) => (
                      <li
                        key={`${route.from}-${route.to}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas px-3 py-2.5"
                      >
                        <span className="flex min-w-0 items-center gap-1.5 text-sm font-medium text-ink">
                          <span className="truncate">{route.from}</span>
                          <ArrowRight
                            className="size-3.5 shrink-0 text-muted"
                            aria-hidden="true"
                          />
                          <span className="truncate">{route.to}</span>
                        </span>
                        <span className="shrink-0 text-xs text-muted">
                          {formatNumber(route.bookings)} ·{" "}
                          {formatNumber(route.passengers)} pax
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>

            {/* Inventory */}
            <Card>
              <CardHeader>
                <CardTitle>Network</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-muted uppercase">
                    Users by role
                  </p>
                  {data.usersByRole.length === 0 ? (
                    <EmptyState>No accounts yet.</EmptyState>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {data.usersByRole.map((row) => (
                        <li
                          key={row.role}
                          className="flex items-center justify-between gap-3 text-sm"
                        >
                          <span className="text-ink-soft">
                            {roleLabels[row.role] ?? row.role}
                          </span>
                          <span className="font-semibold text-ink">
                            {formatNumber(row.count)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="border-t border-line pt-4">
                  <p className="text-xs font-semibold tracking-wider text-muted uppercase">
                    Trains by status
                  </p>
                  {data.trainsByStatus.length === 0 ? (
                    <EmptyState>No trains registered yet.</EmptyState>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {data.trainsByStatus.map((row) => (
                        <li
                          key={row.status}
                          className="flex items-center justify-between gap-3 text-sm"
                        >
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
                              badgeTone(row.status)
                            )}
                          >
                            {row.status}
                          </span>
                          <span className="font-semibold text-ink">
                            {formatNumber(row.count)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent bookings */}
          <Card className="overflow-hidden">
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <CardTitle>Recent bookings</CardTitle>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-3 py-1 text-xs font-medium text-ink-soft">
                  Latest {data.recentBookings.length}
                </span>
              </div>
            </CardHeader>
            <CardContent className="px-0 pb-0 sm:px-0 sm:pb-0">
              {data.recentBookings.length === 0 ? (
                <div className="px-6 pb-6 sm:px-7">
                  <EmptyState>No bookings yet.</EmptyState>
                </div>
              ) : (
                <ul className="mt-4 divide-y divide-line border-t border-line">
                  {data.recentBookings.map((booking) => (
                    <li
                      key={booking.id}
                      className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {booking.trainName}
                          {booking.trainNumber
                            ? ` · ${booking.trainNumber}`
                            : ""}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                          <span>{booking.from}</span>
                          <ArrowRight
                            className="size-3 text-muted"
                            aria-hidden="true"
                          />
                          <span>{booking.to}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDate(booking.date)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{booking.userName ?? "Unknown user"}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                        <span className="inline-flex items-center rounded-full border border-line bg-canvas px-2.5 py-0.5 text-xs font-medium text-ink-soft">
                          {coachClassLabels[booking.coachClass] ??
                            booking.coachClass}
                        </span>
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
                            badgeTone(booking.status)
                          )}
                        >
                          {bookingStatusLabels[booking.status] ??
                            booking.status}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas px-2.5 py-0.5 text-xs font-medium text-ink-soft">
                          <Armchair
                            className="size-3"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                          {formatNumber(booking.passengerCount)}
                        </span>
                        <span className="text-xs text-muted">
                          {formatDate(booking.createdAt)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
