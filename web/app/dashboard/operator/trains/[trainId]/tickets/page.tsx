import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Tickets — Railway Express",
  description: "View tickets booked for this train.",
}

export default function TrainTicketsPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-6">
        <p className="text-sm font-medium text-signal">Operations</p>
        <h1 className="mt-1 font-display text-[clamp(1.75rem,3vw,2.25rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-ink">
          Tickets
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Tickets booked for this train will appear here.
        </p>
      </div>
    </div>
  )
}
