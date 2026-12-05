"use client"

import { CalendarDays } from "lucide-react"
import { cn } from "cn"

type DateFieldProps = {
  id: string
  value: string
  min: string
  onChange: (value: string) => void
  invalid?: boolean
  describedBy?: string
  className?: string
}

export function DateField({
  id,
  value,
  min,
  onChange,
  invalid = false,
  describedBy,
  className,
}: DateFieldProps) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-1 rounded-2xl px-4 py-3 transition-colors focus-within:bg-canvas/70 focus-within:ring-2 focus-within:ring-signal/40",
        invalid && "bg-danger-soft/50 ring-1 ring-danger/30",
        className
      )}
    >
      <label
        htmlFor={id}
        className="text-[11px] font-medium leading-none text-muted"
      >
        Journey date
      </label>

      <div className="flex min-w-0 items-center gap-2">
        <CalendarDays
          className="size-4 shrink-0 text-signal"
          strokeWidth={1.9}
          aria-hidden="true"
        />
        <input
          id={id}
          name={id}
          type="date"
          value={value}
          min={min || undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? describedBy : undefined}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 bg-transparent text-[15px] font-semibold text-ink outline-none [color-scheme:light] [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-60 dark:[color-scheme:dark]"
        />
      </div>
    </div>
  )
}
