"use client"

import { useState, type FormEvent } from "react"
import {
  BadgeCheck,
  Check,
  CircleAlert,
  LoaderCircle,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react"
import { cn } from "cn"

import { UserAvatar } from "@/components/auth/user-avatar"
import { Button } from "@/components/ui/button"

export type UserRole = "passenger" | "operator" | "admin"

export type AdminUser = {
  id: string
  name: string
  email: string
  role: UserRole
  emailVerified: boolean
  image: string | null
  createdAt: string | null
}

export type UsersMeta = {
  page: number
  limit: number
  total: number
  hasMore: boolean
}

type UsersRoleManagerProps = {
  initialUsers: AdminUser[]
  initialMeta: UsersMeta
  initialError?: string | null
}

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5001"

const roleLabels: Record<UserRole, string> = {
  passenger: "Passenger",
  operator: "Operator",
  admin: "Admin",
}

const roleBadgeStyles: Record<UserRole, string> = {
  passenger: "border-line bg-canvas text-ink-soft",
  operator: "border-brass/30 bg-brass-soft text-brass",
  admin: "border-signal/25 bg-signal-soft text-signal-deep",
}

function formatDate(value: string | null): string {
  if (!value) {
    return "—"
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return "—"
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date)
}

export function UsersRoleManager({
  initialUsers,
  initialMeta,
  initialError = null,
}: UsersRoleManagerProps) {
  const [users, setUsers] = useState<AdminUser[]>(initialUsers)
  const [meta, setMeta] = useState<UsersMeta>(initialMeta)
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState<"" | UserRole>("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(initialError)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [savedId, setSavedId] = useState<string | null>(null)

  async function fetchUsers(params: {
    search?: string
    role?: "" | UserRole
    page?: number
  }) {
    setLoading(true)
    setError(null)

    try {
      const query = new URLSearchParams()
      if (params.search && params.search.trim().length > 0) {
        query.set("search", params.search.trim())
      }
      if (params.role) {
        query.set("role", params.role)
      }
      query.set("page", String(params.page ?? 1))
      query.set("limit", String(meta.limit || 20))

      const response = await fetch(
        `${apiUrl}/api/v1/admin/users?${query.toString()}`,
        {
          credentials: "include",
          cache: "no-store",
        }
      )

      const payload = (await response.json()) as {
        success?: boolean
        data?: AdminUser[]
        meta?: UsersMeta
        error?: { message?: string }
      }

      if (!response.ok || !payload.success || !payload.data) {
        throw new Error(
          payload.error?.message ?? "Unable to load users right now."
        )
      }

      setUsers(payload.data)
      if (payload.meta) {
        setMeta(payload.meta)
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load users right now."
      )
    } finally {
      setLoading(false)
    }
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void fetchUsers({ search, role: roleFilter, page: 1 })
  }

  function handleFilterChange(nextRole: "" | UserRole) {
    setRoleFilter(nextRole)
    void fetchUsers({ search, role: nextRole, page: 1 })
  }

  async function handleRoleChange(userId: string, nextRole: UserRole) {
    setUpdatingId(userId)
    setSavedId(null)
    setError(null)

    try {
      const response = await fetch(
        `${apiUrl}/api/v1/admin/users/${encodeURIComponent(userId)}/role`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ role: nextRole }),
        }
      )

      const payload = (await response.json()) as {
        success?: boolean
        data?: AdminUser
        error?: { message?: string }
      }

      if (!response.ok || !payload.success || !payload.data) {
        throw new Error(
          payload.error?.message ?? "Unable to update user role."
        )
      }

      const updatedUser = payload.data
      setUsers((prev) =>
        prev.map((item) => (item.id === updatedUser.id ? updatedUser : item))
      )
      setSavedId(userId)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update user role."
      )
    } finally {
      setUpdatingId(null)
    }
  }

  const totalPages = Math.max(1, Math.ceil(meta.total / (meta.limit || 20)))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-signal">Administration</p>
          <h1 className="mt-1 font-display text-[clamp(1.75rem,3vw,2.25rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-ink">
            Users &amp; Roles
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            View registered accounts and assign each user as a passenger,
            operator, or admin.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm font-medium text-ink-soft sm:self-auto">
          <Users className="size-4 text-signal" strokeWidth={1.9} aria-hidden="true" />
          <span>{meta.total} total users</span>
        </div>
      </div>

      {/* Filters */}
      <form
        onSubmit={handleSearchSubmit}
        className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <label htmlFor="user-search" className="sr-only">
            Search users by name or email
          </label>
          <input
            id="user-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or email..."
            className="h-10 w-full rounded-xl border border-line bg-canvas pr-3 pl-10 text-sm text-ink placeholder:text-muted focus:border-signal focus:ring-2 focus:ring-signal/20 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="role-filter" className="sr-only">
            Filter by role
          </label>
          <select
            id="role-filter"
            value={roleFilter}
            onChange={(event) =>
              handleFilterChange(event.target.value as "" | UserRole)
            }
            className="h-10 rounded-xl border border-line bg-canvas px-3 text-sm text-ink focus:border-signal focus:ring-2 focus:ring-signal/20 focus:outline-none"
          >
            <option value="">All roles</option>
            <option value="passenger">Passenger</option>
            <option value="operator">Operator</option>
            <option value="admin">Admin</option>
          </select>

          <Button
            type="submit"
            disabled={loading}
            className="h-10 rounded-xl bg-signal px-4 text-sm font-medium text-primary-foreground hover:bg-signal-deep"
          >
            {loading ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              "Search"
            )}
          </Button>
        </div>
      </form>

      {/* Error alert */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-danger/25 bg-danger-soft px-4 py-3.5 text-sm text-danger"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}

      {/* Users list */}
      <section
        aria-label="Registered users"
        className="overflow-hidden rounded-[24px] border border-line bg-surface shadow-[0_24px_60px_-52px_rgba(11,31,42,0.45)]"
      >
        {users.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Users
              className="mx-auto size-8 text-muted"
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <p className="mt-3 font-display text-base font-semibold text-ink">
              No users found
            </p>
            <p className="mt-1 text-sm text-muted">
              Try clearing your search or selecting a different role filter.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {users.map((user) => {
              const isUpdating = updatingId === user.id
              const isSaved = savedId === user.id

              return (
                <li
                  key={user.id}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <UserAvatar name={user.name} image={user.image} size={42} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-ink">
                          {user.name}
                        </p>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                            roleBadgeStyles[user.role]
                          )}
                        >
                          <ShieldCheck
                            className="size-3"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                          {roleLabels[user.role]}
                        </span>
                        {user.emailVerified && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-signal">
                            <BadgeCheck
                              className="size-3.5"
                              aria-hidden="true"
                            />
                            Verified
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-sm text-muted">
                        {user.email}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        Joined {formatDate(user.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 self-start sm:self-auto">
                    {isUpdating && (
                      <LoaderCircle
                        className="size-4 animate-spin text-signal"
                        aria-label="Updating role"
                      />
                    )}
                    {isSaved && !isUpdating && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-signal">
                        <Check className="size-3.5" aria-hidden="true" />
                        Saved
                      </span>
                    )}

                    <label
                      htmlFor={`role-select-${user.id}`}
                      className="sr-only"
                    >
                      Assign role for {user.name}
                    </label>
                    <select
                      id={`role-select-${user.id}`}
                      value={user.role}
                      disabled={isUpdating}
                      onChange={(event) =>
                        void handleRoleChange(
                          user.id,
                          event.target.value as UserRole
                        )
                      }
                      className="h-9 rounded-xl border border-line bg-canvas px-3 text-sm font-medium text-ink transition-colors focus:border-signal focus:ring-2 focus:ring-signal/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <option value="passenger">Passenger</option>
                      <option value="operator">Operator</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-4 pt-1">
          <p className="text-sm text-muted">
            Page {meta.page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={loading || meta.page <= 1}
              onClick={() =>
                void fetchUsers({
                  search,
                  role: roleFilter,
                  page: meta.page - 1,
                })
              }
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={loading || !meta.hasMore}
              onClick={() =>
                void fetchUsers({
                  search,
                  role: roleFilter,
                  page: meta.page + 1,
                })
              }
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
