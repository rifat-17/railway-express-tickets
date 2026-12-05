"use client"

import { useId } from "react"
import { Minus, Plus, Users } from "lucide-react"
import { cn } from "cn"

type PassengerStepperProps = {
  value: number
  onChange: (value: number) => void
  invalid?: boolean
  describedBy?: string
  className?: string
}

export function PassengerStepper({
  value,
  onChange,
  invalid = false,
  describedBy,
  className,
}: PassengerStepperProps) {
  const labelId = useId()

  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-1 rounded-2xl px-4 py-3 transition-colors",
        invalid && "bg-danger-soft/50 ring-1 ring-danger/30",
        className
      )}
    >
      <span
        id={labelId}
        className="text-[11px] font-medium leading-none text-muted"
      >
        Passengers
      </span>

      <div
        role="group"
        aria-labelledby={labelId}
        aria-describedby={invalid ? describedBy : undefined}
        className="flex min-w-0 items-center gap-2"
      >
        <Users
          className="size-4 shrink-0 text-signal"
          strokeWidth={1.9}
          aria-hidden="true"
        />

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            aria-label="Remove a passenger"
            disabled={value <= 1}
            onClick={() => onChange(value - 1)}
            className="inline-flex size-7 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition-colors hover:border-signal/40 hover:text-signal disabled:pointer-events-none disabled:opacity-40"
          >
            <Minus className="size-3.5" aria-hidden="true" />
          </button>

          <span
            aria-live="polite"
            className="w-6 text-center text-[15px] font-semibold tabular-nums text-ink"
          >
            {value}
          </span>

          <button
            type="button"
            aria-label="Add a passenger"
            disabled={value >= 100}
            onClick={() => onChange(value + 1)}
            className="inline-flex size-7 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition-colors hover:border-signal/40 hover:text-signal disabled:pointer-events-none disabled:opacity-40"
          >
            <Plus className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}
