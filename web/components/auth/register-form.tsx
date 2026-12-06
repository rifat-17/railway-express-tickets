"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowRight,
  Check,
  CircleAlert,
  Eye,
  EyeOff,
  LoaderCircle,
  MailCheck,
} from "lucide-react"
import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"
import { authPageHref } from "@/lib/redirects"

type FormValues = {
  name: string
  email: string
  password: string
  confirmPassword: string
}

type FieldName = keyof FormValues
type FieldErrors = Partial<Record<FieldName | "form", string>>

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const passwordChecks = [
  {
    label: "8–128 characters",
    met: (password: string) => password.length >= 8 && password.length <= 128,
  },
  {
    label: "Upper and lower case",
    met: (password: string) => /[a-z]/.test(password) && /[A-Z]/.test(password),
  },
  {
    label: "A number and a symbol",
    met: (password: string) =>
      /\d/.test(password) && /[^A-Za-z0-9]/.test(password),
  },
]

function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {}
  const name = values.name.trim()
  const email = values.email.trim()

  if (!name) {
    errors.name = "Enter your full name."
  } else if (name.length > 120) {
    errors.name = "Use 120 characters or fewer."
  }

  if (!email) {
    errors.email = "Enter your email address."
  } else if (email.length > 254 || !emailPattern.test(email)) {
    errors.email = "Enter a valid email address."
  }

  if (!values.password) {
    errors.password = "Create a password."
  } else if (values.password.length < 8) {
    errors.password = "Use at least 8 characters."
  } else if (values.password.length > 128) {
    errors.password = "Use 128 characters or fewer."
  } else if (!/[a-z]/.test(values.password) || !/[A-Z]/.test(values.password)) {
    errors.password = "Include both uppercase and lowercase letters."
  } else if (
    !/\d/.test(values.password) ||
    !/[^A-Za-z0-9]/.test(values.password)
  ) {
    errors.password = "Include at least one number and one symbol."
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Repeat your password."
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match."
  }

  return errors
}

function getSignUpErrorMessage(error: {
  code?: string
  message?: string
}): string {
  switch (error.code) {
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists. Try signing in instead."
    case "INVALID_EMAIL":
      return "Enter a valid email address."
    case "PASSWORD_TOO_SHORT":
      return "Use at least 8 characters for your password."
    case "PASSWORD_TOO_LONG":
      return "Use 128 characters or fewer for your password."
    default:
      return (
        error.message || "We couldn't create your account. Please try again."
      )
  }
}

function inputClass(hasError: boolean): string {
  return cn(
    "h-12 w-full rounded-xl border bg-canvas/60 px-4 text-[15px] text-ink transition-colors outline-none placeholder:text-muted/60 focus:bg-surface focus-visible:ring-3",
    hasError
      ? "border-danger focus-visible:border-danger focus-visible:ring-danger/15"
      : "border-line hover:border-line-strong focus-visible:border-signal focus-visible:ring-signal/15"
  )
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) {
    return null
  }

  return (
    <p id={id} role="alert" className="mt-1.5 text-xs font-medium text-danger">
      {message}
    </p>
  )
}

type RegisterFormProps = {
  next?: string
}

export function RegisterForm({ next }: RegisterFormProps) {
  const router = useRouter()
  const [values, setValues] = useState<FormValues>({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [pending, setPending] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [created, setCreated] = useState<{
    name: string
    email: string
  } | null>(null)
  const successHeadingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (created) {
      successHeadingRef.current?.focus()
    }
  }, [created])

  function updateField(field: FieldName, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field] && !current.form) {
        return current
      }

      const next = { ...current }
      delete next[field]
      delete next.form
      return next
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (pending) {
      return
    }

    const nextErrors = validate(values)
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setErrors({})
    setPending(true)

    try {
      const { data, error } = await authClient.signUp.email({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        callbackURL: next
          ? `${window.location.origin}${next}`
          : `${window.location.origin}/`,
      })

      if (error) {
        console.error("Error creating account", error)
        setErrors({ form: getSignUpErrorMessage(error) })
        return
      }

      if (!data?.user) {
        setErrors({
          form: "Your account was created, but we couldn't confirm the session. Please try signing in.",
        })
        return
      }

      if (next) {
        router.replace(next)
        router.refresh()
        return
      }

      setCreated({ name: data.user.name, email: data.user.email })
    } catch (error) {
      console.error("Error creating account", error)
      setErrors({
        form: "We couldn't reach the account service. Check your connection and try again.",
      })
    } finally {
      setPending(false)
    }
  }

  if (created) {
    const firstName = created.name.trim().split(/\s+/)[0] || "traveller"

    return (
      <section
        aria-labelledby="registration-success"
        className="rounded-[26px] border border-line bg-surface p-6 shadow-[0_24px_60px_-48px_rgba(11,31,42,0.45)] sm:p-8"
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-signal-soft text-signal">
          <Check className="size-5" strokeWidth={2.4} aria-hidden="true" />
        </span>

        <h2
          ref={successHeadingRef}
          id="registration-success"
          tabIndex={-1}
          className="mt-5 font-display text-[26px] leading-tight font-semibold tracking-[-0.03em] break-words text-ink outline-none"
        >
          You&apos;re on board, {firstName}.
        </h2>

        <p className="mt-3 max-w-[44ch] text-[15px] leading-relaxed text-muted">
          Your passenger account is ready and you&apos;re signed in as{" "}
          <span className="font-medium break-all text-ink">
            {created.email}
          </span>
          . Every journey you book will stay together here.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            href="/#search"
            className={cn(
              buttonVariants({ variant: "default" }),
              "h-12 gap-2 rounded-full bg-signal px-6 text-[15px] font-medium text-primary-foreground shadow-[0_14px_30px_-16px_rgba(11,107,79,0.65)] hover:bg-signal-deep"
            )}
          >
            Find your first train
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>

          <Link
            href="/"
            className="inline-flex h-12 items-center justify-center rounded-full border border-line px-6 text-[15px] font-medium text-ink transition-colors hover:border-line-strong hover:bg-canvas"
          >
            Back to home
          </Link>
        </div>

        <div className="mt-7 flex items-start gap-3 border-t border-line pt-5 text-sm leading-relaxed text-muted">
          <MailCheck
            className="mt-0.5 size-4 shrink-0 text-signal"
            strokeWidth={1.9}
            aria-hidden="true"
          />
          <p>
            Booking updates and your ticket will be sent to the email address
            you used.
          </p>
        </div>
      </section>
    )
  }

  return (
    <section
      aria-labelledby="register-heading"
      className="rounded-[26px] border border-line bg-surface p-5 shadow-[0_24px_60px_-48px_rgba(11,31,42,0.45)] sm:p-7"
    >
      <h2
        id="register-heading"
        className="font-display text-xl font-semibold tracking-[-0.02em] text-ink sm:text-[22px]"
      >
        Create your account
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">
        Use the email you want your tickets sent to.
      </p>

      {errors.form ? (
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger"
        >
          <CircleAlert
            className="mt-0.5 size-4 shrink-0"
            strokeWidth={1.9}
            aria-hidden="true"
          />
          <p>{errors.form}</p>
        </div>
      ) : null}

      <form
        noValidate
        onSubmit={handleSubmit}
        aria-busy={pending}
        className="mt-6"
      >
        <fieldset disabled={pending} className="space-y-5">
          <div>
            <label htmlFor="name" className="text-sm font-medium text-ink">
              Full name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              required
              value={values.name}
              onChange={(event) => updateField("name", event.target.value)}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "name-error" : undefined}
              className={cn(inputClass(Boolean(errors.name)), "mt-2")}
              placeholder="Tanvir Hasan"
            />
            <FieldError id="name-error" message={errors.name} />
          </div>

          <div>
            <label htmlFor="email" className="text-sm font-medium text-ink">
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={values.email}
              onChange={(event) => updateField("email", event.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "email-error" : undefined}
              className={cn(inputClass(Boolean(errors.email)), "mt-2")}
              placeholder="tanvir@example.com"
            />
            <FieldError id="email-error" message={errors.email} />
          </div>

          <div>
            <label htmlFor="password" className="text-sm font-medium text-ink">
              Password
            </label>
            <div className="relative mt-2">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={values.password}
                onChange={(event) =>
                  updateField("password", event.target.value)
                }
                aria-invalid={Boolean(errors.password)}
                aria-describedby={cn(
                  "password-hint",
                  errors.password && "password-error"
                )}
                className={cn(inputClass(Boolean(errors.password)), "pr-12")}
                placeholder="Create a strong password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-muted transition-colors hover:text-ink"
              >
                {showPassword ? (
                  <EyeOff
                    className="size-4"
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />
                ) : (
                  <Eye
                    className="size-4"
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>

            <div
              id="password-hint"
              aria-live="polite"
              className="mt-2 grid gap-x-4 gap-y-1.5 sm:grid-cols-2"
            >
              {passwordChecks.map((check) => {
                const met = check.met(values.password)

                return (
                  <span
                    key={check.label}
                    className={cn(
                      "inline-flex items-center gap-1.5 text-xs",
                      met ? "text-signal" : "text-muted"
                    )}
                  >
                    <Check
                      className={cn(
                        "size-3.5 shrink-0",
                        met ? "opacity-100" : "opacity-35"
                      )}
                      strokeWidth={2.4}
                      aria-hidden="true"
                    />
                    {check.label}
                  </span>
                )
              })}
            </div>
            <FieldError id="password-error" message={errors.password} />
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="text-sm font-medium text-ink"
            >
              Confirm password
            </label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              value={values.confirmPassword}
              onChange={(event) =>
                updateField("confirmPassword", event.target.value)
              }
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={
                errors.confirmPassword ? "confirm-password-error" : undefined
              }
              className={cn(
                inputClass(Boolean(errors.confirmPassword)),
                "mt-2"
              )}
              placeholder="Repeat your password"
            />
            <FieldError
              id="confirm-password-error"
              message={errors.confirmPassword}
            />
          </div>
        </fieldset>

        <button
          type="submit"
          disabled={pending}
          className={cn(
            buttonVariants({ variant: "default" }),
            "mt-6 h-12 w-full gap-2 rounded-full bg-signal px-6 text-[15px] font-medium text-primary-foreground shadow-[0_14px_30px_-16px_rgba(11,107,79,0.65)] hover:bg-signal-deep"
          )}
        >
          {pending ? (
            <>
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
              Creating your account…
            </>
          ) : (
            <>
              Create passenger account
              <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </button>

        <p className="mt-5 text-center text-sm leading-relaxed text-muted">
          Already have an account?{" "}
          <Link
            href={authPageHref("/login", next)}
            className="font-medium text-signal underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>

        <p className="mt-3 text-center text-xs leading-relaxed text-muted">
          Every new account starts with passenger access. An administrator can
          add operator or admin access later.
        </p>
      </form>
    </section>
  )
}
