import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, CheckCircle2, Search } from "lucide-react"
import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"

export const metadata: Metadata = {
  title: "Payment successful — Railway Express",
  description: "Your Railway Express payment was completed successfully.",
}

export default function PaymentSuccessPage() {
  return (
    <main className="mx-auto max-w-[1240px] px-5 pt-10 pb-20 sm:px-8 lg:pt-12">
      <div className="mx-auto max-w-xl">
        <div className="rounded-[24px] border border-line bg-surface px-6 py-12 text-center shadow-[0_24px_60px_-52px_rgba(11,31,42,0.45)] sm:px-10">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-signal-soft text-signal">
            <CheckCircle2
              className="size-7"
              strokeWidth={1.9}
              aria-hidden="true"
            />
          </span>

          <p className="mt-5 text-sm font-medium text-signal">Payment</p>
          <h1 className="mt-1 font-display text-[clamp(1.6rem,3vw,2rem)] leading-[1.15] font-semibold tracking-[-0.03em] text-ink">
            Payment successful
          </h1>
          <p className="mx-auto mt-2 max-w-[46ch] text-sm leading-relaxed text-muted">
            Thank you. Your payment has been received and your booking is being
            confirmed. You can find your journey details in your dashboard.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/dashboard"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-11 gap-2 rounded-xl bg-signal px-5 text-sm font-medium text-primary-foreground hover:bg-signal-deep"
              )}
            >
              Go to dashboard
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/search"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-11 gap-2 rounded-xl px-5 text-sm font-medium"
              )}
            >
              <Search className="size-4" aria-hidden="true" />
              Book another journey
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
