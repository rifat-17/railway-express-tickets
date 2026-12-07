"use client"

import { useState } from "react"
import { CreditCard } from "lucide-react"

import { Button } from "@/components/ui/button"

type PayNowButtonProps = {
  bookingId: string
}

export function PayNowButton({ bookingId }: PayNowButtonProps) {
  const [notice, setNotice] = useState<string | null>(null)

  return (
    <div className="space-y-3">
      <Button
        type="button"
        size="lg"
        aria-label={`Pay now for booking ${bookingId}`}
        onClick={() => setNotice("Online payment is not connected yet.")}
        className="h-11 w-full rounded-xl bg-signal px-6 text-sm font-medium text-primary-foreground hover:bg-signal-deep"
      >
        <CreditCard className="size-4" aria-hidden="true" />
        Pay now
      </Button>

      {notice ? (
        <p role="status" className="text-sm leading-relaxed text-muted">
          {notice}
        </p>
      ) : null}
    </div>
  )
}
