"use client"

import { useState } from "react"
import { CreditCard, LoaderCircle } from "lucide-react"

import { Button } from "@/components/ui/button"

type PayNowButtonProps = {
  bookingId: string
}

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5001"

export function PayNowButton({ bookingId }: PayNowButtonProps) {
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handlePayNow() {
    if (loading) {
      return
    }

    setError(null)
    setLoading(true)

    try {
      const response = await fetch(`${apiUrl}/api/v1/payments/init`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId }),
      })

      const result = (await response.json()) as {
        success?: boolean
        url?: string
      }

      if (
        !response.ok ||
        result.success !== true ||
        typeof result.url !== "string" ||
        !result.url
      ) {
        setError("We couldn't start payment. Please try again.")
        return
      }

      window.location.assign(result.url)
    } catch {
      setError(
        "We couldn't reach the payment service. Check your connection and try again."
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-3">
      <Button
        type="button"
        size="lg"
        disabled={loading}
        aria-busy={loading}
        aria-label={`Pay now for booking ${bookingId}`}
        onClick={handlePayNow}
        className="h-11 w-full rounded-xl bg-signal px-6 text-sm font-medium text-primary-foreground hover:bg-signal-deep"
      >
        {loading ? (
          <>
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Starting payment…
          </>
        ) : (
          <>
            <CreditCard className="size-4" aria-hidden="true" />
            Pay now
          </>
        )}
      </Button>

      {error ? (
        <p role="alert" className="text-sm leading-relaxed text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}
