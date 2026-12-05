import { cn } from "cn"

/**
 * The mark draws an R as a continuous rail: a vertical stem, a loop,
 * and a diagonal leg, with two brass station dots at the line ends.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex size-9 shrink-0 items-center justify-center rounded-[11px] bg-signal text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]",
        className
      )}
    >
      <svg viewBox="0 0 24 24" fill="none" className="size-[21px]">
        <path
          d="M7.25 19.25V5.5A1.5 1.5 0 0 1 8.75 4h3.9a3.75 3.75 0 0 1 0 7.5h-5.4"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.1 11.5l4.8 7.75"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <circle cx="7.25" cy="19.25" r="1.15" className="fill-brass" />
        <circle cx="16.9" cy="19.25" r="1.15" className="fill-brass" />
      </svg>
    </span>
  )
}
