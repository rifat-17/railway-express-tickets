import type { Metadata } from "next"
import { cookies } from "next/headers"

import {
  UsersRoleManager,
  type AdminUser,
  type UsersMeta,
} from "@/components/dashboard/admin/users-role-manager"
import { requireRoleSession } from "@/lib/session"

export const metadata: Metadata = {
  title: "Users & Roles — Railway Express",
  description: "Manage registered users and assign passenger, operator, or admin roles.",
}

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5001"

async function getInitialUsers(): Promise<{
  users: AdminUser[]
  meta: UsersMeta
  error: string | null
}> {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()

  try {
    const response = await fetch(`${apiUrl}/api/v1/admin/users?page=1&limit=20`, {
      headers: cookieHeader ? { cookie: cookieHeader } : undefined,
      cache: "no-store",
    })

    const payload = (await response.json()) as {
      success?: boolean
      data?: AdminUser[]
      meta?: UsersMeta
      error?: { message?: string }
    }

    if (!response.ok || !payload.success || !payload.data) {
      return {
        users: [],
        meta: { page: 1, limit: 20, total: 0, hasMore: false },
        error: payload.error?.message ?? "Unable to load users.",
      }
    }

    return {
      users: payload.data,
      meta: payload.meta ?? {
        page: 1,
        limit: 20,
        total: payload.data.length,
        hasMore: false,
      },
      error: null,
    }
  } catch {
    return {
      users: [],
      meta: { page: 1, limit: 20, total: 0, hasMore: false },
      error: "Unable to reach the API server. Make sure the backend is running.",
    }
  }
}

export default async function DashboardUsersPage() {
  await requireRoleSession(["admin"])
  const { users, meta, error } = await getInitialUsers()

  return (
    <UsersRoleManager
      initialUsers={users}
      initialMeta={meta}
      initialError={error}
    />
  )
}
