import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Ticket } from "lucide-react"
import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"

export const metadata: Metadata = {
  title: "My bookings — Railway Express",
  description: "View your Railway Express bookings and tickets.",
}

export default function PassengerBookingsPage() {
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
    </div>
  )
}
