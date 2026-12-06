"use client"

import { useSyncExternalStore, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowLeftRight,
  Check,
  CircleAlert,
  Search,
} from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { DateField } from "@/components/hero/date-field"
import { PassengerStepper } from "@/components/hero/passenger-stepper"
import { PopularRoutes } from "@/components/hero/popular-routes"
import { StationSelect } from "@/components/hero/station-select"
import { formatJourneyDate, getDateInDhaka } from "@/lib/dates"
import { getStation, stations } from "@/lib/stations"

type SearchStatus =
  | { kind: "error"; message: string }
  | { kind: "success" }
  | null

const STATUS_ID = "search-status"

const subscribeToClient = () => () => {}
const getClientSnapshot = () => true
const getServerSnapshot = () => false

type SearchExperienceProps = {
  initialFrom?: string
  initialTo?: string
  initialDate?: string | null
  initialPassengers?: number
  showPopularRoutes?: boolean
}

export function SearchExperience({
  initialFrom = "DHK",
  initialTo = "CTG",
  initialDate = null,
  initialPassengers = 1,
  showPopularRoutes = true,
}: SearchExperienceProps = {}) {
  const router = useRouter()
  const [from, setFrom] = useState(initialFrom)
  const [to, setTo] = useState(initialTo)
  const [date, setDate] = useState<string | null>(initialDate)
  const [passengers, setPassengers] = useState(
    Math.min(100, Math.max(1, initialPassengers))
  )
  const [status, setStatus] = useState<SearchStatus>(null)
  const [errorField, setErrorField] = useState<string | null>(null)

  const isClient = useSyncExternalStore(
    subscribeToClient,
    getClientSnapshot,
    getServerSnapshot
  )

  const fromStation = getStation(from)
  const toStation = getStation(to)
  const minDate = isClient ? getDateInDhaka(0) : ""
  const selectedDate = date ?? (isClient ? getDateInDhaka(1) : "")

  function clearFeedback() {
    setStatus(null)
    setErrorField(null)
  }

  function updateFrom(value: string) {
    setFrom(value)
    clearFeedback()
  }

  function updateTo(value: string) {
    setTo(value)
    clearFeedback()
  }

  function updateDate(value: string) {
    setDate(value)
    clearFeedback()
  }

  function updatePassengers(value: number) {
    setPassengers(Math.min(100, Math.max(1, value)))
    clearFeedback()
  }

  function swapStations() {
    setFrom(to)
    setTo(from)
    clearFeedback()
  }

  function focusField(id: string) {
    document.getElementById(id)?.focus()
  }

  function applyRoute(nextFrom: string, nextTo: string) {
    setFrom(nextFrom)
    setTo(nextTo)
    clearFeedback()

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches

    document.getElementById("search")?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "center",
    })
    document.getElementById("from-station")?.focus({ preventScroll: true })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!from || !to) {
      setErrorField(!from ? "from-station" : "to-station")
      setStatus({
        kind: "error",
        message: "Choose both an origin and a destination.",
      })
      focusField(!from ? "from-station" : "to-station")
      return
    }

    if (from === to) {
      setErrorField("to-station")
      setStatus({
        kind: "error",
        message: "Choose a different destination station.",
      })
      focusField("to-station")
      return
    }

    if (!selectedDate) {
      setErrorField("journey-date")
      setStatus({ kind: "error", message: "Choose a journey date." })
      focusField("journey-date")
      return
    }

    if (minDate && selectedDate < minDate) {
      setErrorField("journey-date")
      setStatus({
        kind: "error",
        message: "Choose today or a later journey date.",
      })
      focusField("journey-date")
      return
    }

    if (!Number.isInteger(passengers) || passengers < 1 || passengers > 100) {
      setErrorField("passengers")
      setStatus({
        kind: "error",
        message: "Choose between 1 and 100 passengers.",
      })
      return
    }

    setErrorField(null)

    const params = new URLSearchParams({
      from,
      to,
      date: selectedDate,
      passengers: String(passengers),
    })

    router.push(`/search?${params.toString()}`)
  }

  return (
    <div id="search" className="scroll-mt-28">
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-labelledby="search-heading"
        className="rounded-[26px] border border-line bg-surface p-2 shadow-[0_30px_80px_-40px_rgba(11,31,42,0.4)]"
      >
        <h2 id="search-heading" className="sr-only">
          Search trains
        </h2>

        <div className="flex flex-col gap-1 lg:flex-row lg:items-stretch">
          <div className="relative grid gap-1 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_2.75rem_minmax(0,1fr)] lg:items-stretch">
            <StationSelect
              id="from-station"
              label="From"
              value={from}
              onChange={updateFrom}
              stations={stations}
              invalid={errorField === "from-station"}
              describedBy={STATUS_ID}
              className="lg:pr-3"
            />

            <div className="hidden lg:flex lg:items-center lg:justify-center">
              <SwapButton onClick={swapStations} />
            </div>

            <StationSelect
              id="to-station"
              label="To"
              value={to}
              onChange={updateTo}
              stations={stations}
              invalid={errorField === "to-station"}
              describedBy={STATUS_ID}
              className="lg:pl-3"
            />

            <div className="absolute right-4 top-1/2 -translate-y-1/2 lg:hidden">
              <SwapButton onClick={swapStations} />
            </div>
          </div>

          <div className="lg:w-[176px] lg:border-l lg:border-line xl:w-[190px]">
            <DateField
              id="journey-date"
              value={selectedDate}
              min={minDate}
              onChange={updateDate}
              invalid={errorField === "journey-date"}
              describedBy={STATUS_ID}
            />
          </div>

          <div className="lg:w-[156px] lg:border-l lg:border-line xl:w-[170px]">
            <PassengerStepper
              value={passengers}
              onChange={updatePassengers}
              invalid={errorField === "passengers"}
              describedBy={STATUS_ID}
            />
          </div>

          <div className="lg:flex lg:items-stretch lg:p-1.5 lg:pl-2">
            <Button
              type="submit"
              className="h-14 w-full gap-2 rounded-2xl bg-signal px-6 text-[15px] font-semibold text-primary-foreground shadow-[0_12px_26px_-16px_rgba(11,107,79,0.65)] hover:bg-signal-deep lg:h-full lg:min-h-[66px] lg:px-5 xl:px-6"
            >
              <Search className="size-4" strokeWidth={2} aria-hidden="true" />
              Search trains
            </Button>
          </div>
        </div>
      </form>

      {status?.kind === "error" ? (
        <div
          id={STATUS_ID}
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-2xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          <CircleAlert
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <p>{status.message}</p>
        </div>
      ) : null}

      {status?.kind === "success" ? (
        <div
          id={STATUS_ID}
          role="status"
          aria-live="polite"
          className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border border-signal/20 bg-signal-soft px-4 py-3 text-sm text-signal-deep"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <Check className="size-4" aria-hidden="true" />
            Search ready
          </span>
          <span className="text-signal-deep/80">
            {fromStation?.city} to {toStation?.city}
          </span>
          <span className="text-signal-deep/80">
            {formatJourneyDate(selectedDate)}
          </span>
          <span className="text-signal-deep/80">
            {passengers} {passengers === 1 ? "passenger" : "passengers"}
          </span>
          <span className="text-signal-deep/70">
            Live train results will appear here.
          </span>
        </div>
      ) : null}

      {showPopularRoutes ? <PopularRoutes onSelect={applyRoute} /> : null}
    </div>
  )
}

function SwapButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Swap origin and destination"
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-full border border-line bg-surface text-ink-soft shadow-sm transition-colors hover:border-signal/40 hover:text-signal"
      )}
    >
      <ArrowLeftRight className="size-3.5" aria-hidden="true" />
    </button>
  )
}
