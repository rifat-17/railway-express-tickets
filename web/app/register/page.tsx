import type { Metadata } from "next"
import { Armchair, ArrowRight, MailCheck, TrainFront } from "lucide-react"

import { AuthModeSwitch } from "@/components/auth/auth-mode-switch"
import { RegisterForm } from "@/components/auth/register-form"
import { getSafeNextPath } from "@/lib/redirects"

export const metadata: Metadata = {
  title: "Create your account — Railway Express",
  description:
    "Create a Railway Express passenger account to hold seats, pay securely, and keep every journey in one place.",
}

type RegisterPageProps = {
  searchParams: Promise<{
    next?: string | string[]
  }>
}

function pickSingle(value?: string | string[]): string | undefined {
  return typeof value === "string" ? value : undefined
}

const steps = [
  {
    icon: TrainFront,
    title: "Create your account",
    description:
      "Name, email, and a password. Every new account starts as a passenger.",
  },
  {
    icon: Armchair,
    title: "Hold your seat",
    description:
      "Choose your seat and keep it reserved for ten minutes while you fill in the details.",
  },
  {
    icon: MailCheck,
    title: "Carry your ticket",
    description:
      "Pay securely and receive a confirmed ticket with your PNR by email.",
  },
]

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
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
              Passenger account
            </span>

            <h1 className="mt-6 max-w-[13ch] font-display text-[clamp(2.4rem,4.8vw,3.7rem)] leading-[1.03] font-semibold tracking-[-0.045em] text-ink">
              Step aboard with one account.
            </h1>

            <p className="mt-5 max-w-[48ch] text-[17px] leading-[1.7] text-muted sm:text-[18px]">
              Hold your seat while you decide, pay securely, and keep every
              journey in one place. Every new account starts as a passenger.
            </p>

            <div className="mt-9 space-y-5">
              <AuthModeSwitch active="signup" next={next} />
              <RegisterForm next={next} />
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
                What your account gives you
              </p>

              <ol className="relative mt-7 space-y-6 before:absolute before:top-3 before:bottom-3 before:left-[19px] before:w-px before:bg-white/15">
                {steps.map(({ icon: Icon, ...step }) => (
                  <li key={step.title} className="relative flex gap-4">
                    <span className="relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-brass">
                      <Icon
                        className="size-4"
                        strokeWidth={1.9}
                        aria-hidden="true"
                      />
                    </span>
                    <div className="pt-1">
                      <p className="font-medium text-white">{step.title}</p>
                      <p className="mt-1 text-sm leading-relaxed text-white/60">
                        {step.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="relative mt-9 -rotate-[2deg] rounded-2xl bg-surface p-5 text-ink shadow-[0_24px_48px_-28px_rgba(0,0,0,0.65)]">
                <span
                  aria-hidden="true"
                  className="absolute top-[56%] -left-2 size-4 rounded-full bg-ink"
                />
                <span
                  aria-hidden="true"
                  className="absolute top-[56%] -right-2 size-4 rounded-full bg-ink"
                />

                <div className="flex items-center justify-between gap-4 border-b border-dashed border-line pb-3">
                  <span className="font-display text-sm font-semibold">
                    Railway Express
                  </span>
                  <span className="text-[10px] font-medium tracking-[0.16em] text-muted">
                    PASSENGER PASS
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <p className="text-[10px] font-medium tracking-[0.14em] text-muted">
                      FROM
                    </p>
                    <p className="font-display text-2xl leading-tight font-semibold">
                      DAC
                    </p>
                    <p className="text-xs text-muted">Dhaka</p>
                  </div>

                  <ArrowRight
                    className="size-4 shrink-0 text-brass"
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />

                  <div className="text-right">
                    <p className="text-[10px] font-medium tracking-[0.14em] text-muted">
                      TO
                    </p>
                    <p className="font-display text-2xl leading-tight font-semibold">
                      CTG
                    </p>
                    <p className="text-xs text-muted">Chattogram</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 border-t border-dashed border-line pt-3 text-xs">
                  <div>
                    <p className="text-[10px] font-medium tracking-[0.14em] text-muted">
                      PASSENGER
                    </p>
                    <p className="mt-0.5 font-medium">You</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-medium tracking-[0.14em] text-muted">
                      SEAT
                    </p>
                    <p className="mt-0.5 font-medium">Window</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-medium tracking-[0.14em] text-muted">
                      DATE
                    </p>
                    <p className="mt-0.5 font-medium">Any journey</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-4">
                  <span className="font-mono text-[10px] tracking-[0.18em] text-muted">
                    RE · PASSENGER
                  </span>
                  <span
                    aria-hidden="true"
                    className="flex h-5 items-end gap-[2px]"
                  >
                    {[1, 3, 2, 4, 1, 2, 3, 2, 4, 1, 3, 2, 4, 1].map(
                      (height, index) => (
                        <span
                          key={index}
                          className="w-[2px] rounded-full bg-ink/70"
                          style={{ height: `${height * 4}px` }}
                        />
                      )
                    )}
                  </span>
                </div>
              </div>
            </div>

            <p className="mt-4 px-2 text-sm leading-relaxed text-muted">
              Operator and admin access is assigned by an administrator later.
              You can book as a passenger from day one.
            </p>
          </aside>
        </div>
      </div>
    </main>
  )
}
