"use client"

import { useState, type FormEvent } from "react"
import {
  CheckCircle2,
  CircleAlert,
  Info,
  LoaderCircle,
  RotateCcw,
  TrainFront,
} from "lucide-react"
import { cn } from "cn"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type TrainStatus = "active" | "inactive"

export type TrainFormValues = {
  number: string
  name: string
  seatCapacity: number
  status: TrainStatus
}

type FieldErrors = Partial<Record<"number" | "name", string>>

const TRAIN_NUMBER_PATTERN = /^[A-Z0-9]{1,20}$/
const FIXED_SEAT_CAPACITY = 100
const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5001"

function validateTrainForm(values: TrainFormValues): FieldErrors {
  const errors: FieldErrors = {}
  const normalizedNumber = values.number.trim().toUpperCase()
  const trimmedName = values.name.trim()

  if (!normalizedNumber) {
    errors.number = "Enter a train number."
  } else if (!TRAIN_NUMBER_PATTERN.test(normalizedNumber)) {
    errors.number =
      "Use 1 to 20 uppercase letters or numbers without spaces (e.g. 701)."
  }

  if (!trimmedName) {
    errors.name = "Enter a train name."
  } else if (trimmedName.length > 120) {
    errors.name = "Train name must be 120 characters or fewer."
  }

  return errors
}

export function CreateTrainForm() {
  const [number, setNumber] = useState("")
  const [name, setName] = useState("")
  const [status, setStatus] = useState<TrainStatus>("active")
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [savedTrain, setSavedTrain] = useState<TrainFormValues | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (submitting) {
      return
    }

    const candidate: TrainFormValues = {
      number: number.trim().toUpperCase(),
      name: name.trim(),
      seatCapacity: FIXED_SEAT_CAPACITY,
      status,
    }

    const nextErrors = validateTrainForm(candidate)
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setSubmitError(null)
      setSavedTrain(null)
      return
    }

    setErrors({})
    setSubmitError(null)
    setSavedTrain(null)
    setSubmitting(true)

    try {
      const response = await fetch(`${apiUrl}/api/v1/operator/trains`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          number: candidate.number,
          name: candidate.name,
          status: candidate.status,
        }),
      })

      const payload = (await response.json()) as {
        success?: boolean
        data?: TrainFormValues & { id?: string }
        error?: {
          message?: string
          details?: Array<{ field?: string; message?: string }>
        }
      }

      if (!response.ok || !payload.success || !payload.data) {
        if (payload.error?.details) {
          const fieldErrors: FieldErrors = {}
          for (const detail of payload.error.details) {
            if (detail.field === "number" && detail.message) {
              fieldErrors.number = detail.message
            }
            if (detail.field === "name" && detail.message) {
              fieldErrors.name = detail.message
            }
          }
          if (Object.keys(fieldErrors).length > 0) {
            setErrors(fieldErrors)
          }
        }

        setSubmitError(
          payload.error?.message ?? "Unable to save train right now."
        )
        return
      }

      setSavedTrain(payload.data)
      setNumber("")
      setName("")
      setStatus("active")
    } catch {
      setSubmitError(
        "Unable to reach the server. Check your connection and try again."
      )
    } finally {
      setSubmitting(false)
    }
  }

  function handleReset() {
    setNumber("")
    setName("")
    setStatus("active")
    setErrors({})
    setSubmitError(null)
    setSavedTrain(null)
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-signal">Operations</p>
          <h1 className="mt-1 font-display text-[clamp(1.75rem,3vw,2.25rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-ink">
            Trains
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Register a train service before defining its route stops and
            scheduled trips.
          </p>
        </div>

        <Badge variant="outline" className="self-start sm:self-auto">
          <TrainFront className="size-3.5 text-signal" aria-hidden="true" />
          100-seat MVP layout
        </Badge>
      </div>

      {/* Form card */}
      <Card>
        <CardHeader>
          <CardTitle>Add a new train</CardTitle>
          <CardDescription>
            Enter the train number, display name, and operational status.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="train-number">Train number</Label>
                <Input
                  id="train-number"
                  name="number"
                  value={number}
                  onChange={(event) => {
                    setNumber(event.target.value.toUpperCase())
                    if (errors.number) {
                      setErrors((prev) => ({ ...prev, number: undefined }))
                    }
                  }}
                  placeholder="e.g. 701"
                  maxLength={20}
                  autoComplete="off"
                  aria-invalid={Boolean(errors.number)}
                  aria-describedby={
                    errors.number ? "train-number-error" : "train-number-hint"
                  }
                />
                {errors.number ? (
                  <p
                    id="train-number-error"
                    role="alert"
                    className="text-xs font-medium text-destructive"
                  >
                    {errors.number}
                  </p>
                ) : (
                  <p
                    id="train-number-hint"
                    className="text-xs text-muted-foreground"
                  >
                    Unique code, 1–20 uppercase letters or digits.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="train-name">Train name</Label>
                <Input
                  id="train-name"
                  name="name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    if (errors.name) {
                      setErrors((prev) => ({ ...prev, name: undefined }))
                    }
                  }}
                  placeholder="e.g. Subarna Express"
                  maxLength={120}
                  autoComplete="off"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={
                    errors.name ? "train-name-error" : "train-name-hint"
                  }
                />
                {errors.name ? (
                  <p
                    id="train-name-error"
                    role="alert"
                    className="text-xs font-medium text-destructive"
                  >
                    {errors.name}
                  </p>
                ) : (
                  <p
                    id="train-name-hint"
                    className="text-xs text-muted-foreground"
                  >
                    Passenger-facing service name (max 120 characters).
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="train-capacity">Seat capacity</Label>
                <Input
                  id="train-capacity"
                  name="seatCapacity"
                  type="number"
                  value={FIXED_SEAT_CAPACITY}
                  readOnly
                  disabled
                  aria-describedby="train-capacity-hint"
                />
                <p
                  id="train-capacity-hint"
                  className="flex items-center gap-1.5 text-xs text-muted-foreground"
                >
                  <Info className="size-3.5 shrink-0" aria-hidden="true" />
                  Fixed to 100 seats per train in the MVP (no coaches or
                  classes).
                </p>
              </div>

              <div className="space-y-2">
                <span className="block text-sm leading-none font-medium text-ink">
                  Operational status
                </span>
                <div
                  role="radiogroup"
                  aria-label="Operational status"
                  className="grid grid-cols-2 gap-2"
                >
                  {(["active", "inactive"] as const).map((option) => {
                    const selected = status === option

                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setStatus(option)}
                        className={cn(
                          "flex h-11 items-center justify-center rounded-xl border text-sm font-medium capitalize transition-colors focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none",
                          selected
                            ? "border-signal/35 bg-signal-soft text-signal-deep"
                            : "border-input bg-canvas/60 text-ink-soft hover:border-line-strong hover:text-ink"
                        )}
                      >
                        {option}
                      </button>
                    )
                  })}
                </div>
                <p className="text-xs text-muted-foreground">
                  Inactive trains cannot be scheduled on new trips.
                </p>
              </div>
            </div>

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-destructive/25 bg-danger-soft px-4 py-3.5 text-sm text-destructive"
              >
                <CircleAlert
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <p>{submitError}</p>
              </div>
            )}

            {savedTrain && (
              <div
                role="status"
                className="flex items-start gap-3 rounded-2xl border border-signal/25 bg-signal-soft px-4 py-3.5 text-sm text-signal-deep"
              >
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0 text-signal"
                  aria-hidden="true"
                />
                <div className="min-w-0 space-y-1">
                  <p className="font-medium">Train saved to database.</p>
                  <p className="text-xs text-ink-soft">
                    Number:{" "}
                    <span className="font-semibold text-ink">
                      {savedTrain.number}
                    </span>{" "}
                    · Name:{" "}
                    <span className="font-semibold text-ink">
                      {savedTrain.name}
                    </span>{" "}
                    · Capacity:{" "}
                    <span className="font-semibold text-ink">
                      {savedTrain.seatCapacity} seats
                    </span>{" "}
                    · Status:{" "}
                    <span className="font-semibold capitalize text-ink">
                      {savedTrain.status}
                    </span>
                  </p>
                </div>
              </div>
            )}
          </CardContent>

          <CardFooter>
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={submitting}
              onClick={handleReset}
              className="h-10 rounded-xl px-4"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Reset
            </Button>
            <Button
              type="submit"
              size="lg"
              disabled={submitting}
              className="h-10 rounded-xl bg-signal px-5 text-primary-foreground hover:bg-signal-deep"
            >
              {submitting ? (
                <>
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                  Saving...
                </>
              ) : (
                "Save train"
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
