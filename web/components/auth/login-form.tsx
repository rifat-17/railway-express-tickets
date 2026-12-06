"use client"

import { useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowRight,
  CircleAlert,
  Eye,
  EyeOff,
  LoaderCircle,
} from "lucide-react"
import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"
import { authPageHref } from "@/lib/redirects"

type FormValues = {
  email: string
  password: string
}

type FieldErrors = Partial<Record<keyof FormValues | "form", string>>

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {}
  const email = values.email.trim()

  if (!email) {
    errors.email = "Enter your email address."
  } else if (email.length > 254 || !emailPattern.test(email)) {
    errors.email = "Enter a valid email address."
  }

  if (!values.password) {
    errors.password = "Enter your password."
  }

  return errors
}

function getSignInErrorMessage(error: {
  code?: string
  message?: string
}): string {
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
    case "INVALID_CREDENTIALS":
      return "Email or password is incorrect."
    case "EMAIL_NOT_VERIFIED":
      return "Verify your email address before signing in."
    case "TOO_MANY_REQUESTS":
      return "Too many attempts. Wait a moment and try again."
    case "BANNED_USER":
      return "This account has been deactivated. Contact support for help."
    default:
      return error.message || "We couldn't sign you in. Please try again."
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

type LoginFormProps = {
  next?: string
}

export function LoginForm({ next }: LoginFormProps) {
  const router = useRouter()
  const destination = next ?? "/dashboard"
  const { data: session, isPending: sessionPending } = authClient.useSession()
  const [values, setValues] = useState<FormValues>({
    email: "",
    password: "",
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [pending, setPending] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    if (!sessionPending && session?.user) {
      router.replace(destination)
    }
  }, [destination, router, session, sessionPending])

  function updateField(field: keyof FormValues, value: string) {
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
      const { data, error } = await authClient.signIn.email({
        email: values.email.trim().toLowerCase(),
        password: values.password,
        callbackURL: `${window.location.origin}${destination}`,
      })

      if (error) {
        setErrors({ form: getSignInErrorMessage(error) })
        return
      }

      if (!data?.user) {
        setErrors({
          form: "We couldn't confirm your session. Please try again.",
        })
        return
      }

      router.replace(destination)
      router.refresh()
    } catch {
      setErrors({
        form: "We couldn't reach the account service. Check your connection and try again.",
      })
    } finally {
      setPending(false)
    }
  }

  return (
    <section
      aria-labelledby="login-heading"
      className="rounded-[26px] border border-line bg-surface p-5 shadow-[0_24px_60px_-48px_rgba(11,31,42,0.45)] sm:p-7"
    >
      <h2
        id="login-heading"
        className="font-display text-xl font-semibold tracking-[-0.02em] text-ink sm:text-[22px]"
      >
        Sign in to your account
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">
        Use the email address your tickets are sent to.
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
                autoComplete="current-password"
                required
                value={values.password}
                onChange={(event) =>
                  updateField("password", event.target.value)
                }
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? "password-error" : undefined
                }
                className={cn(inputClass(Boolean(errors.password)), "pr-12")}
                placeholder="Enter your password"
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
            <FieldError id="password-error" message={errors.password} />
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
              Signing you in…
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </button>

        <p className="mt-5 text-center text-sm leading-relaxed text-muted">
          New to Railway Express?{" "}
          <Link
            href={authPageHref("/register", next)}
            className="font-medium text-signal underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </p>
      </form>
    </section>
  )
}
