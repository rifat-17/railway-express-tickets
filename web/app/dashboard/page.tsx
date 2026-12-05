import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CircleAlert,
  Mail,
  ShieldCheck,
  Ticket,
} from "lucide-react"
import { cn } from "cn"

import { UserAvatar } from "@/components/auth/user-avatar"
import { buttonVariants } from "@/components/ui/button"
import { getServerSession } from "@/lib/session"

export const metadata: Metadata = {
  title: "Your dashboard — Railway Express",
  description:
    "Your Railway Express account, journeys, and tickets in one place.",
}

const roleLabels: Record<string, string> = {
  passenger: "Passenger",
  operator: "Operator",
  admin: "Administrator",
}

function formatDate(value?: string): string {
  if (!value) {
    return "—"
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return "—"
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date)
}

export default async function DashboardPage() {
  const session = await getServerSession()

  if (!session) {
    redirect("/login")
  }

  const { user } = session
  const firstName = user.name.trim().split(/\s+/)[0] || "traveller"
  const role = roleLabels[user.role ?? "passenger"] ?? "Passenger"

  return (
    <main className="relative overflow-hidden pt-10 pb-20 sm:pt-14 lg:pt-16 lg:pb-28">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="flex flex-col gap-6 border-b border-line pb-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <UserAvatar
              name={user.name}
              image={user.image}
              size={64}
              className="border-2"
            />
            <div className="min-w-0">
              <p className="text-sm font-medium text-signal">Your dashboard</p>
              <h1 className="mt-1 font-display text-[clamp(1.9rem,3.4vw,2.6rem)] leading-[1.08] font-semibold tracking-[-0.04em] break-words text-ink">
                Welcome back, {firstName}.
              </h1>
              <p className="mt-1.5 truncate text-sm text-muted">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[13px] font-medium text-ink-soft">
              <ShieldCheck
                className="size-3.5 text-signal"
                strokeWidth={2}
                aria-hidden="true"
              />
              {role}
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium",
                user.emailVerified
                  ? "border-signal/20 bg-signal-soft text-signal"
                  : "border-brass/30 bg-brass-soft text-brass"
              )}
            >
              {user.emailVerified ? (
                <BadgeCheck
                  className="size-3.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              ) : (
                <CircleAlert
                  className="size-3.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              )}
              {user.emailVerified ? "Email verified" : "Email not verified"}
            </span>
          </div>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section
            aria-labelledby="account-heading"
            className="rounded-[24px] border border-line bg-surface p-6 shadow-[0_24px_60px_-52px_rgba(11,31,42,0.45)] sm:p-7"
          >
            <h2
              id="account-heading"
              className="font-display text-lg font-semibold tracking-[-0.02em] text-ink"
            >
              Account details
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              The details linked to your Railway Express account.
            </p>

            <dl className="mt-6 space-y-4 text-sm">
              <div className="flex items-start justify-between gap-6 border-b border-line pb-4">
                <dt className="text-muted">Full name</dt>
                <dd className="text-right font-medium break-words text-ink">
                  {user.name}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-6 border-b border-line pb-4">
                <dt className="shrink-0 text-muted">Email</dt>
                <dd className="min-w-0 text-right font-medium break-all text-ink">
                  {user.email}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-6 border-b border-line pb-4">
                <dt className="text-muted">Access level</dt>
                <dd className="text-right font-medium text-ink">{role}</dd>
              </div>
              <div className="flex items-start justify-between gap-6">
                <dt className="text-muted">Member since</dt>
                <dd className="text-right font-medium text-ink">
                  {formatDate(user.createdAt)}
                </dd>
              </div>
            </dl>
          </section>

          <section
            aria-labelledby="verification-heading"
            className="rounded-[24px] border border-line bg-surface p-6 shadow-[0_24px_60px_-52px_rgba(11,31,42,0.45)] sm:p-7"
          >
            <h2
              id="verification-heading"
              className="font-display text-lg font-semibold tracking-[-0.02em] text-ink"
            >
              Email verification
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Verification is required before you can hold seats or book
              tickets.
            </p>

            <div
              className={cn(
                "mt-6 flex items-start gap-3 rounded-2xl border px-4 py-4",
                user.emailVerified
                  ? "border-signal/20 bg-signal-soft"
                  : "border-brass/25 bg-brass-soft"
              )}
            >
              {user.emailVerified ? (
                <BadgeCheck
                  className="mt-0.5 size-5 shrink-0 text-signal"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              ) : (
                <Mail
                  className="mt-0.5 size-5 shrink-0 text-brass"
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
              )}
              <div>
                <p
                  className={cn(
                    "text-sm font-medium",
                    user.emailVerified ? "text-signal" : "text-brass"
                  )}
                >
                  {user.emailVerified
                    ? "Your email is verified."
                    : "Your email isn't verified yet."}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {user.emailVerified
                    ? "You can hold seats and book tickets."
                    : "Email delivery isn't connected yet, so verification emails can't be sent. Your account is still ready for browsing."}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2 text-sm text-muted">
              <CalendarDays
                className="size-4 shrink-0 text-ink-soft"
                strokeWidth={1.9}
                aria-hidden="true"
              />
              <span>
                Session active until{" "}
                <span className="font-medium text-ink">
                  {formatDate(session.session.expiresAt)}
                </span>
              </span>
            </div>
          </section>

          <section
            aria-labelledby="journeys-heading"
            className="rounded-[24px] border border-line bg-surface p-6 shadow-[0_24px_60px_-52px_rgba(11,31,42,0.45)] sm:p-7 lg:col-span-2"
          >
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-signal-soft text-signal">
                  <Ticket
                    className="size-5"
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />
                </span>
                <div>
                  <h2
                    id="journeys-heading"
                    className="font-display text-lg font-semibold tracking-[-0.02em] text-ink"
                  >
                    Your journeys
                  </h2>
                  <p className="mt-1.5 max-w-[52ch] text-sm leading-relaxed text-muted">
                    Bookings and tickets will appear here once you book your
                    first train.
                  </p>
                </div>
              </div>

              <Link
                href="/#search"
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "h-11 shrink-0 gap-2 rounded-full bg-signal px-5 text-sm font-medium text-primary-foreground shadow-[0_14px_30px_-16px_rgba(11,107,79,0.65)] hover:bg-signal-deep"
                )}
              >
                Find your train
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}
