import type { Metadata } from "next"
import { MailCheck, ShieldCheck, Ticket, TrainFront } from "lucide-react"

import { AuthModeSwitch } from "@/components/auth/auth-mode-switch"
import { LoginForm } from "@/components/auth/login-form"
import { getSafeNextPath } from "@/lib/redirects"

export const metadata: Metadata = {
  title: "Sign in — Railway Express",
  description:
    "Sign in to your Railway Express account to manage your journeys, bookings, and tickets.",
}

type LoginPageProps = {
  searchParams: Promise<{
    next?: string | string[]
  }>
}

function pickSingle(value?: string | string[]): string | undefined {
  return typeof value === "string" ? value : undefined
}

const benefits = [
  {
    icon: Ticket,
    title: "Your journeys in one place",
    description:
      "Keep every booking and ticket together, ready when you travel.",
  },
  {
    icon: ShieldCheck,
    title: "A secure session",
    description:
      "Your account is protected by a private session that stays signed in for 30 days.",
  },
  {
    icon: MailCheck,
    title: "Tickets by email",
    description:
      "Booking updates and confirmed tickets are sent to your account email.",
  },
]

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams
  const next = getSafeNextPath(pickSingle(params.next))

  return (
    <main className="relative overflow-hidden pt-10 pb-20 sm:pt-14 lg:pt-20 lg:pb-28">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-20">
          <section className="max-w-[620px] min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] font-medium text-ink-soft">
              <TrainFront
                className="size-4 text-signal"
                strokeWidth={1.9}
                aria-hidden="true"
              />
              Welcome back
            </span>

            <h1 className="mt-6 max-w-[13ch] font-display text-[clamp(2.4rem,4.8vw,3.7rem)] leading-[1.03] font-semibold tracking-[-0.045em] text-ink">
              Pick up where you left off.
            </h1>

            <p className="mt-5 max-w-[48ch] text-[17px] leading-[1.7] text-muted sm:text-[18px]">
              Sign in to see your dashboard, keep track of your journeys, and
              book your next train.
            </p>

            <div className="mt-9 space-y-5">
              <AuthModeSwitch active="signin" next={next} />
              <LoginForm next={next} />
            </div>
          </section>

          <aside className="lg:sticky lg:top-28">
            <div className="relative overflow-hidden rounded-[28px] bg-ink p-7 text-white sm:p-9">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-20 size-64 rounded-full border border-white/10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-8 size-40 rounded-full border border-white/10"
              />

              <p className="relative text-sm font-medium text-white/60">
                Your account at a glance
              </p>

              <ul className="relative mt-7 space-y-6">
                {benefits.map(({ icon: Icon, ...benefit }) => (
                  <li key={benefit.title} className="flex gap-4">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-brass">
                      <Icon
                        className="size-4"
                        strokeWidth={1.9}
                        aria-hidden="true"
                      />
                    </span>
                    <div className="pt-1">
                      <p className="font-medium text-white">{benefit.title}</p>
                      <p className="mt-1 text-sm leading-relaxed text-white/60">
                        {benefit.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="relative mt-9 rounded-2xl border border-white/10 bg-white/5 p-5">
                <p className="text-sm leading-relaxed text-white/70">
                  Every account starts with passenger access. Operator and admin
                  access is assigned by an administrator.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  )
}
