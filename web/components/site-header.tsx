"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowRight,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  X,
} from "lucide-react"
import { cn } from "cn"

import { UserAvatar } from "@/components/auth/user-avatar"
import { BrandMark } from "@/components/brand-mark"
import { buttonVariants } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"

const navItems = [
  { label: "Search trains", href: "/#search" },
  { label: "Routes", href: "/#routes" },
  { label: "Why book here", href: "/#why" },
]

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || "Traveller"
}

const mobileItemClass =
  "flex items-center gap-2.5 rounded-xl px-3 py-3 text-[15px] font-medium text-ink-soft transition-colors hover:bg-canvas hover:text-ink"

export function SiteHeader() {
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const user = session?.user
  const [open, setOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }

    menuRef.current?.querySelector<HTMLAnchorElement>("a")?.focus()

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false)
        toggleRef.current?.focus()
      }
    }

    function onPointerDown(event: PointerEvent) {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
      }
    }

    document.addEventListener("keydown", onKeyDown)
    document.addEventListener("pointerdown", onPointerDown)

    return () => {
      document.removeEventListener("keydown", onKeyDown)
      document.removeEventListener("pointerdown", onPointerDown)
    }
  }, [open])

  async function handleSignOut() {
    if (signingOut) {
      return
    }

    setSigningOut(true)

    try {
      await authClient.signOut()
      setOpen(false)
      router.replace("/")
      router.refresh()
    } catch {
      // Keep the session visible so the traveller can retry.
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 border-b border-line bg-canvas"
    >
      <div aria-hidden="true" className="h-[3px] bg-signal" />

      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-6 px-5 sm:h-[76px] sm:px-8">
        <Link
          href="/"
          aria-label="Railway Express home"
          className="inline-flex items-center gap-2.5 rounded-lg"
        >
          <BrandMark />
          <span className="font-display text-[17px] font-semibold tracking-[-0.025em] whitespace-nowrap text-ink">
            Railway Express
          </span>
        </Link>

        <nav
          aria-label="Main"
          className="hidden items-center gap-7 min-[980px]:flex"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium whitespace-nowrap text-ink-soft transition-colors hover:text-signal"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-4 min-[980px]:flex">
          {isPending ? (
            <span
              aria-hidden="true"
              className="h-10 w-40 animate-pulse rounded-full bg-line/70"
            />
          ) : user ? (
            <>
              <Link
                href="/dashboard"
                aria-label={`Open ${firstName(user.name)}'s dashboard`}
                className="group flex items-center gap-2.5 rounded-full border border-line bg-surface py-1 pr-3.5 pl-1 transition-colors hover:border-line-strong"
              >
                <UserAvatar name={user.name} image={user.image} size={34} />
                <span className="flex min-w-0 flex-col leading-tight">
                  <span className="max-w-[9rem] truncate text-sm font-medium text-ink">
                    {firstName(user.name)}
                  </span>
                  <span className="text-[11px] font-medium text-muted transition-colors group-hover:text-signal">
                    Dashboard
                  </span>
                </span>
              </Link>

              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                aria-label="Sign out"
                title="Sign out"
                className="inline-flex size-10 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition-colors hover:border-line-strong hover:text-ink disabled:pointer-events-none disabled:opacity-60"
              >
                {signingOut ? (
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <LogOut className="size-4" aria-hidden="true" />
                )}
              </button>

              <Link
                href="/#search"
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "h-10 gap-2 rounded-full bg-signal px-5 text-sm font-medium text-primary-foreground shadow-sm hover:bg-signal-deep"
                )}
              >
                Find your train
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-medium whitespace-nowrap text-ink-soft transition-colors hover:text-signal"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="text-sm font-medium whitespace-nowrap text-ink-soft transition-colors hover:text-signal"
              >
                Create account
              </Link>
              <Link
                href="/#search"
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "h-10 gap-2 rounded-full bg-signal px-5 text-sm font-medium text-primary-foreground shadow-sm hover:bg-signal-deep"
                )}
              >
                Find your train
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </>
          )}
        </div>

        <button
          ref={toggleRef}
          type="button"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
          className="inline-flex size-10 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-line-strong min-[980px]:hidden"
        >
          {open ? (
            <X className="size-5" aria-hidden="true" />
          ) : (
            <Menu className="size-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {open ? (
        <div
          ref={menuRef}
          id="mobile-nav"
          className="absolute inset-x-0 top-full border-b border-line bg-surface shadow-[0_24px_48px_-32px_rgba(11,31,42,0.45)] min-[980px]:hidden"
        >
          <nav
            aria-label="Mobile"
            className="mx-auto flex max-w-[1240px] flex-col gap-1 px-5 py-4 sm:px-8"
          >
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={mobileItemClass}
              >
                {item.label}
              </Link>
            ))}

            {isPending ? (
              <span
                aria-hidden="true"
                className="mx-3 my-2 h-14 animate-pulse rounded-xl bg-line/60"
              />
            ) : user ? (
              <>
                <div className="mt-2 flex items-center gap-3 rounded-xl bg-canvas px-3 py-3">
                  <UserAvatar name={user.name} image={user.image} size={40} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                  </div>
                </div>
                <Link
                  href="/dashboard"
                  onClick={() => setOpen(false)}
                  className={mobileItemClass}
                >
                  <LayoutDashboard
                    className="size-4 text-signal"
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className={cn(
                    mobileItemClass,
                    "disabled:pointer-events-none disabled:opacity-60"
                  )}
                >
                  {signingOut ? (
                    <LoaderCircle
                      className="size-4 animate-spin text-signal"
                      aria-hidden="true"
                    />
                  ) : (
                    <LogOut
                      className="size-4 text-signal"
                      strokeWidth={1.9}
                      aria-hidden="true"
                    />
                  )}
                  {signingOut ? "Signing out…" : "Sign out"}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className={mobileItemClass}
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className={mobileItemClass}
                >
                  Create account
                </Link>
              </>
            )}

            <Link
              href="/#search"
              onClick={() => setOpen(false)}
              className={cn(
                buttonVariants({ variant: "default" }),
                "mt-2 h-12 w-full gap-2 rounded-xl bg-signal text-sm font-medium text-primary-foreground hover:bg-signal-deep"
              )}
            >
              Find your train
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  )
}
