"use client"

import { useState, type FormEvent } from "react"
import {
  CheckCircle2,
  CircleAlert,
  Mail,
  Phone,
  RotateCcw,
  Ticket,
  UserCheck,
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

export type CoachClass =
  | "SNIGDHA"
  | "AC_B"
  | "AC_S"
  | "S_CHAIR"
  | "SHOVAN"

export type PassengerGender = "male" | "female" | "other"

export type PassengerIdType = "nid" | "passport" | "birth_certificate"

export type BookingPassengerInput = {
  fullName: string
  age: string
  gender: PassengerGender
  idType: PassengerIdType
  idNumber: string
}

export type BookingFormPayload = {
  trainId: string
  trainNumber?: string
  trainName: string
  from: string
  to: string
  date?: string
  coachClass: CoachClass
  contactEmail: string
  contactPhone: string
  specialRequests: string
  passengers: Array<{
    fullName: string
    age: number
    gender: PassengerGender
    idType: PassengerIdType
    idNumber: string
  }>
}

type BookingFormProps = {
  trainId: string
  trainNumber?: string
  trainName: string
  from: string
  to: string
  date?: string
  passengers: number
  initialPassengerName?: string
}

type PassengerFieldErrors = Partial<
  Record<"fullName" | "age" | "idNumber", string>
>

type FormErrors = {
  contactEmail?: string
  contactPhone?: string
  passengers?: Record<number, PassengerFieldErrors>
}

const COACH_CLASS_OPTIONS: Array<{ value: CoachClass; label: string }> = [
  { value: "SNIGDHA", label: "Snigdha (AC Chair)" },
  { value: "AC_B", label: "AC Berth" },
  { value: "AC_S", label: "AC Seat" },
  { value: "S_CHAIR", label: "Shovon Chair" },
  { value: "SHOVAN", label: "Shovon" },
]

const SELECT_CLASS_NAME =
  "flex h-11 w-full rounded-xl border border-input bg-canvas/60 px-3.5 py-2 text-sm text-foreground transition-colors outline-none focus:bg-surface focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/15"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^[+\d\s()-]{8,20}$/

function createInitialPassengers(
  count: number,
  initialName = ""
): BookingPassengerInput[] {
  return Array.from({ length: count }, (_, index) => ({
    fullName: index === 0 ? initialName : "",
    age: "",
    gender: "male",
    idType: "nid",
    idNumber: "",
  }))
}

function validateBookingForm(
  contactEmail: string,
  contactPhone: string,
  passengerInputs: BookingPassengerInput[]
): FormErrors {
  const errors: FormErrors = {}
  const trimmedEmail = contactEmail.trim()
  const trimmedPhone = contactPhone.trim()

  if (!trimmedEmail) {
    errors.contactEmail = "Enter a contact email address."
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.contactEmail = "Enter a valid email address."
  }

  if (!trimmedPhone) {
    errors.contactPhone = "Enter a contact phone number."
  } else if (!PHONE_PATTERN.test(trimmedPhone)) {
    errors.contactPhone = "Enter a valid phone number (8–20 digits)."
  }

  const passengerErrors: Record<number, PassengerFieldErrors> = {}
  passengerInputs.forEach((passenger, index) => {
    const itemErrors: PassengerFieldErrors = {}
    if (!passenger.fullName.trim()) {
      itemErrors.fullName = "Enter passenger full name."
    }

    const parsedAge = Number.parseInt(passenger.age, 10)
    if (!passenger.age.trim()) {
      itemErrors.age = "Enter age."
    } else if (!Number.isFinite(parsedAge) || parsedAge < 1 || parsedAge > 120) {
      itemErrors.age = "Enter an age between 1 and 120."
    }

    if (!passenger.idNumber.trim()) {
      itemErrors.idNumber = "Enter ID number."
    }

    if (Object.keys(itemErrors).length > 0) {
      passengerErrors[index] = itemErrors
    }
  })

  if (Object.keys(passengerErrors).length > 0) {
    errors.passengers = passengerErrors
  }

  return errors
}

function hasValidationErrors(errors: FormErrors): boolean {
  return Boolean(
    errors.contactEmail ||
      errors.contactPhone ||
      (errors.passengers && Object.keys(errors.passengers).length > 0)
  )
}

export function BookingForm({
  trainId,
  trainNumber,
  trainName,
  from,
  to,
  date,
  passengers: passengerCount,
  initialPassengerName = "",
}: BookingFormProps) {
  const [coachClass, setCoachClass] = useState<CoachClass>("SNIGDHA")
  const [contactEmail, setContactEmail] = useState("")
  const [contactPhone, setContactPhone] = useState("")
  const [specialRequests, setSpecialRequests] = useState("")
  const [passengerInputs, setPassengerInputs] = useState<BookingPassengerInput[]>(
    () => createInitialPassengers(passengerCount, initialPassengerName)
  )
  const [errors, setErrors] = useState<FormErrors>({})
  const [submittedBooking, setSubmittedBooking] =
    useState<BookingFormPayload | null>(null)

  function updatePassenger(
    index: number,
    patch: Partial<BookingPassengerInput>
  ) {
    setPassengerInputs((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item
      )
    )

    setErrors((current) => {
      const existing = current.passengers?.[index]
      if (!existing) {
        return current
      }

      const nextItemErrors: PassengerFieldErrors = { ...existing }
      if ("fullName" in patch) delete nextItemErrors.fullName
      if ("age" in patch) delete nextItemErrors.age
      if ("idNumber" in patch) delete nextItemErrors.idNumber

      const nextPassengers = { ...current.passengers }
      if (Object.keys(nextItemErrors).length === 0) {
        delete nextPassengers[index]
      } else {
        nextPassengers[index] = nextItemErrors
      }

      return { ...current, passengers: nextPassengers }
    })
  }

  function handleReset() {
    setCoachClass("SNIGDHA")
    setContactEmail("")
    setContactPhone("")
    setSpecialRequests("")
    setPassengerInputs(
      createInitialPassengers(passengerCount, initialPassengerName)
    )
    setErrors({})
    setSubmittedBooking(null)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const validationErrors = validateBookingForm(
      contactEmail,
      contactPhone,
      passengerInputs
    )

    if (hasValidationErrors(validationErrors)) {
      setErrors(validationErrors)
      setSubmittedBooking(null)
      return
    }

    const payload: BookingFormPayload = {
      trainId,
      trainNumber,
      trainName,
      from,
      to,
      date,
      coachClass,
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
      specialRequests: specialRequests.trim(),
      passengers: passengerInputs.map((passenger) => ({
        fullName: passenger.fullName.trim(),
        age: Number.parseInt(passenger.age, 10),
        gender: passenger.gender,
        idType: passenger.idType,
        idNumber: passenger.idNumber.trim(),
      })),
    }

    setErrors({})
    setSubmittedBooking(payload)
    console.log("Booking form submitted:", payload)
  }

  const coachLabel =
    COACH_CLASS_OPTIONS.find((option) => option.value === coachClass)?.label ??
    coachClass

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {submittedBooking ? (
        <div
          role="status"
          className="rounded-2xl border border-signal/30 bg-signal-soft px-5 py-4 text-sm text-ink"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 size-5 shrink-0 text-signal"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-semibold text-ink">
                Booking details captured (preview only — not saved to server yet)
              </p>
              <p className="text-ink-soft">
                Contact:{" "}
                <span className="font-medium text-ink">
                  {submittedBooking.contactEmail}
                </span>{" "}
                · {submittedBooking.contactPhone} · Coach:{" "}
                <span className="font-medium text-ink">{coachLabel}</span> ·{" "}
                {submittedBooking.passengers.length}{" "}
                {submittedBooking.passengers.length === 1
                  ? "passenger"
                  : "passengers"}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {hasValidationErrors(errors) ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-destructive/25 bg-danger-soft px-4 py-3.5 text-sm text-destructive"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>Please fix the highlighted fields before continuing.</span>
        </div>
      ) : null}

      {/* Contact & Travel Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Ticket className="size-4 text-signal" aria-hidden="true" />
            Contact &amp; Travel Preferences
          </CardTitle>
          <CardDescription>
            We will send your e-ticket and journey updates to these contact
            details.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="contactEmail">Contact Email</Label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="contactEmail"
                name="contactEmail"
                type="email"
                autoComplete="email"
                placeholder="passenger@example.com"
                value={contactEmail}
                onChange={(event) => {
                  setContactEmail(event.target.value)
                  if (errors.contactEmail) {
                    setErrors((prev) => ({ ...prev, contactEmail: undefined }))
                  }
                }}
                aria-invalid={Boolean(errors.contactEmail)}
                className="pl-10"
                required
              />
            </div>
            {errors.contactEmail ? (
              <p className="text-xs text-destructive">{errors.contactEmail}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="contactPhone">Contact Phone</Label>
            <div className="relative">
              <Phone
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="contactPhone"
                name="contactPhone"
                type="tel"
                autoComplete="tel"
                placeholder="+880 1711-000000"
                value={contactPhone}
                onChange={(event) => {
                  setContactPhone(event.target.value)
                  if (errors.contactPhone) {
                    setErrors((prev) => ({ ...prev, contactPhone: undefined }))
                  }
                }}
                aria-invalid={Boolean(errors.contactPhone)}
                className="pl-10"
                required
              />
            </div>
            {errors.contactPhone ? (
              <p className="text-xs text-destructive">{errors.contactPhone}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="coachClass">Preferred Coach Class</Label>
            <select
              id="coachClass"
              name="coachClass"
              value={coachClass}
              onChange={(event) =>
                setCoachClass(event.target.value as CoachClass)
              }
              className={SELECT_CLASS_NAME}
            >
              {COACH_CLASS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="specialRequests">
              Special Requests <span className="text-muted-foreground">(optional)</span>
            </Label>
            <textarea
              id="specialRequests"
              name="specialRequests"
              rows={3}
              placeholder="Any seat preference, wheelchair assistance, or boarding notes..."
              value={specialRequests}
              onChange={(event) => setSpecialRequests(event.target.value)}
              className={cn(
                "w-full rounded-xl border border-input bg-canvas/60 px-3.5 py-2.5 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground/70 focus:bg-surface focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
              )}
            />
          </div>
        </CardContent>
      </Card>

      {/* Passenger Details */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <UserCheck className="size-4 text-signal" aria-hidden="true" />
                Passenger Information
              </CardTitle>
              <CardDescription className="mt-1">
                Enter government-issued ID details for each traveler.
              </CardDescription>
            </div>
            <Badge variant="default">
              {passengerCount}{" "}
              {passengerCount === 1 ? "Passenger" : "Passengers"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {passengerInputs.map((passenger, index) => {
            const pErrors = errors.passengers?.[index]
            const prefix = `passenger-${index}`

            return (
              <div
                key={prefix}
                className="space-y-4 rounded-2xl border border-border bg-canvas/40 p-4 sm:p-5"
              >
                <div className="flex items-center justify-between border-b border-border/70 pb-3">
                  <h3 className="font-display text-sm font-semibold text-ink">
                    Passenger {index + 1}
                    {index === 0 ? " (Primary)" : ""}
                  </h3>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-2 sm:col-span-2 lg:col-span-2">
                    <Label htmlFor={`${prefix}-fullName`}>Full Name</Label>
                    <Input
                      id={`${prefix}-fullName`}
                      name={`${prefix}-fullName`}
                      type="text"
                      placeholder="As printed on NID / Passport"
                      value={passenger.fullName}
                      onChange={(event) =>
                        updatePassenger(index, { fullName: event.target.value })
                      }
                      aria-invalid={Boolean(pErrors?.fullName)}
                      required
                    />
                    {index === 0 && initialPassengerName ? (
                      <p className="text-xs text-muted-foreground">
                        Prefilled from your account. Change it if someone else
                        is travelling as the first passenger.
                      </p>
                    ) : null}
                    {pErrors?.fullName ? (
                      <p className="text-xs text-destructive">
                        {pErrors.fullName}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`${prefix}-age`}>Age</Label>
                    <Input
                      id={`${prefix}-age`}
                      name={`${prefix}-age`}
                      type="number"
                      min={1}
                      max={120}
                      placeholder="e.g. 28"
                      value={passenger.age}
                      onChange={(event) =>
                        updatePassenger(index, { age: event.target.value })
                      }
                      aria-invalid={Boolean(pErrors?.age)}
                      required
                    />
                    {pErrors?.age ? (
                      <p className="text-xs text-destructive">{pErrors.age}</p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`${prefix}-gender`}>Gender</Label>
                    <select
                      id={`${prefix}-gender`}
                      name={`${prefix}-gender`}
                      value={passenger.gender}
                      onChange={(event) =>
                        updatePassenger(index, {
                          gender: event.target.value as PassengerGender,
                        })
                      }
                      className={SELECT_CLASS_NAME}
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`${prefix}-idType`}>ID Document Type</Label>
                    <select
                      id={`${prefix}-idType`}
                      name={`${prefix}-idType`}
                      value={passenger.idType}
                      onChange={(event) =>
                        updatePassenger(index, {
                          idType: event.target.value as PassengerIdType,
                        })
                      }
                      className={SELECT_CLASS_NAME}
                    >
                      <option value="nid">National ID (NID)</option>
                      <option value="passport">Passport</option>
                      <option value="birth_certificate">
                        Birth Certificate
                      </option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`${prefix}-idNumber`}>ID Number</Label>
                    <Input
                      id={`${prefix}-idNumber`}
                      name={`${prefix}-idNumber`}
                      type="text"
                      placeholder="Enter document number"
                      value={passenger.idNumber}
                      onChange={(event) =>
                        updatePassenger(index, { idNumber: event.target.value })
                      }
                      aria-invalid={Boolean(pErrors?.idNumber)}
                      required
                    />
                    {pErrors?.idNumber ? (
                      <p className="text-xs text-destructive">
                        {pErrors.idNumber}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            )
          })}
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-canvas/30 pt-5">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            className="gap-1.5"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Reset form
          </Button>
          <Button
            type="submit"
            size="lg"
            className="h-11 rounded-xl bg-signal px-6 text-sm font-medium text-primary-foreground hover:bg-signal-deep"
          >
            Continue booking
          </Button>
        </CardFooter>
      </Card>
    </form>
  )
}
