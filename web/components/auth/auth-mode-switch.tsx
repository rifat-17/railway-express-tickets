import Link from "next/link"
import { cn } from "cn"

import { authPageHref } from "@/lib/redirects"

type AuthModeSwitchProps = {
  active: "signin" | "signup"
  next?: string
}

const options = [
  { key: "signin", label: "Sign in", path: "/login" },
  { key: "signup", label: "Create account", path: "/register" },
] as const

export function AuthModeSwitch({ active, next }: AuthModeSwitchProps) {
  return (
    <nav
      aria-label="Account access"
      className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas/70 p-1"
    >
      {options.map((option) => {
        const selected = active === option.key

        return (
          <Link
            key={option.key}
            href={authPageHref(option.path, next)}
            aria-current={selected ? "page" : undefined}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-medium transition-colors",
              selected
                ? "bg-surface text-ink shadow-[0_1px_2px_rgba(11,31,42,0.12)]"
                : "text-muted hover:text-ink"
            )}
          >
            {option.label}
          </Link>
        )
      })}
    </nav>
  )
}
