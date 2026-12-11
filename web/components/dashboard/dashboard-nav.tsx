"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Armchair,
  CalendarClock,
  LayoutDashboard,
  MapPin,
  Route,
  Ticket,
  TrainFront,
  Users,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"

import type { UserRole } from "@/lib/session"

type NavItem = {
  label: string
  href: string
  icon: LucideIcon
  roles: readonly UserRole[]
}

type NavGroup = {
  title: string
  items: NavItem[]
}

const navGroups: NavGroup[] = [
  {
    title: "General",
    items: [
      {
        label: "Overview",
        href: "/dashboard",
        icon: LayoutDashboard,
        roles: ["passenger", "operator", "admin"],
      },
    ],
  },
  {
    title: "Passenger",
    items: [
      {
        label: "My Bookings",
        href: "/dashboard/passenger/bookings",
        icon: Ticket,
        roles: ["passenger"],
      },
    ],
  },
  {
    title: "Operations",
    items: [
      {
        label: "Trains",
        href: "/dashboard/operator/trains",
        icon: TrainFront,
        roles: ["operator"],
      },
      {
        label: "Routes",
        href: "/dashboard/operator/routes",
        icon: Route,
        roles: ["operator"],
      },
      {
        label: "Trips",
        href: "/dashboard/operator/trips",
        icon: CalendarClock,
        roles: ["operator"],
      },
      {
        label: "Occupancy",
        href: "/dashboard/operator/occupancy",
        icon: Armchair,
        roles: ["operator"],
      },
      {
        label: "Bookings",
        href: "/dashboard/operator/bookings",
        icon: Ticket,
        roles: ["operator"],
      },
    ],
  },
  {
    title: "Administration",
    items: [
      {
        label: "Overview",
        href: "/dashboard/admin",
        icon: LayoutDashboard,
        roles: ["admin"],
      },
      {
        label: "Stations",
        href: "/dashboard/admin/stations",
        icon: MapPin,
        roles: ["admin"],
      },
      {
        label: "Users & Roles",
        href: "/dashboard/admin/users",
        icon: Users,
        roles: ["admin"],
      },
    ],
  },
]

function isActivePath(pathname: string, href: string): boolean {
  // These routes own their whole subtree, so child pages must not keep them
  // highlighted as the active section.
  if (href === "/dashboard" || href === "/dashboard/admin") {
    return pathname === href
  }

  return pathname === href || pathname.startsWith(`${href}/`)
}

type DashboardNavProps = {
  role: UserRole
}

export function DashboardNav({ role }: DashboardNavProps) {
  const pathname = usePathname()

  const visibleGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => item.roles.includes(role)),
    }))
    .filter((group) => group.items.length > 0)

  const visibleItems = visibleGroups.flatMap((group) => group.items)

  return (
    <aside
      aria-label="Dashboard navigation"
      className="w-full shrink-0 lg:sticky lg:top-24 lg:w-64"
    >
      {/* Mobile / tablet horizontal strip */}
      <nav
        aria-label="Dashboard sections"
        className="flex gap-2 overflow-x-auto pb-2 lg:hidden"
      >
        {visibleItems.map((item) => {
          const Icon = item.icon
          const active = isActivePath(pathname, item.href)

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-signal focus-visible:outline-none",
                active
                  ? "border-signal/25 bg-signal-soft text-signal-deep"
                  : "border-line bg-surface text-ink-soft hover:border-line-strong hover:text-ink"
              )}
            >
              <Icon className="size-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* Desktop vertical sidebar */}
      <nav
        aria-label="Dashboard sections"
        className="hidden rounded-[24px] border border-line bg-surface p-4 shadow-[0_24px_60px_-52px_rgba(11,31,42,0.45)] lg:block"
      >
        <div className="space-y-6">
          {visibleGroups.map((group) => (
            <div key={group.title}>
              <p className="px-3 text-xs font-semibold tracking-wider text-muted uppercase">
                {group.title}
              </p>
              <ul className="mt-2 space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon
                  const active = isActivePath(pathname, item.href)

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-signal focus-visible:outline-none",
                          active
                            ? "bg-signal-soft text-signal-deep"
                            : "text-ink-soft hover:bg-canvas hover:text-ink"
                        )}
                      >
                        <Icon
                          className={cn(
                            "size-4 shrink-0",
                            active ? "text-signal" : "text-muted"
                          )}
                          strokeWidth={1.9}
                          aria-hidden="true"
                        />
                        {item.label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>
    </aside>
  )
}
