"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ArrowRight, Menu, X } from "lucide-react"
import { cn } from "cn"

import { BrandMark } from "@/components/brand-mark"
import { buttonVariants } from "@/components/ui/button"

const navItems = [
  { label: "Search trains", href: "#search" },
  { label: "Routes", href: "#routes" },
  { label: "Why book here", href: "#why" },
]

export function SiteHeader() {
  const [open, setOpen] = useState(false)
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
          <span className="font-display text-[17px] font-semibold tracking-[-0.025em] text-ink">
            Railway Express
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-7 md:flex">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-ink-soft transition-colors hover:text-signal"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:block">
          <a
            href="#search"
            className={cn(
              buttonVariants({ variant: "default" }),
              "h-10 gap-2 rounded-full bg-signal px-5 text-sm font-medium text-primary-foreground shadow-sm hover:bg-signal-deep"
            )}
          >
            Find your train
            <ArrowRight className="size-4" aria-hidden="true" />
          </a>
        </div>

        <button
          ref={toggleRef}
          type="button"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
          className="inline-flex size-10 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-line-strong md:hidden"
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
          className="absolute inset-x-0 top-full border-b border-line bg-surface shadow-[0_24px_48px_-32px_rgba(11,31,42,0.45)] md:hidden"
        >
          <nav
            aria-label="Mobile"
            className="mx-auto flex max-w-[1240px] flex-col gap-1 px-5 py-4 sm:px-8"
          >
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-3 text-[15px] font-medium text-ink-soft transition-colors hover:bg-canvas hover:text-ink"
              >
                {item.label}
              </a>
            ))}
            <a
              href="#search"
              onClick={() => setOpen(false)}
              className={cn(
                buttonVariants({ variant: "default" }),
                "mt-2 h-12 w-full gap-2 rounded-xl bg-signal text-sm font-medium text-primary-foreground hover:bg-signal-deep"
              )}
            >
              Find your train
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </nav>
        </div>
      ) : null}
    </header>
  )
}
