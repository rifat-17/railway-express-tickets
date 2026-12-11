import type { Metadata } from "next"
import { cookies } from "next/headers"

import {
  AdminOverview,
  type AdminOverviewData,
} from "@/components/dashboard/admin/admin-overview"
import { requireRoleSession } from "@/lib/session"

export const metadata: Metadata = {
  title: "Platform overview — Railway Express",
  description: "Platform-wide revenue, bookings, and account statistics.",
}

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5001"

async function getOverview(): Promise<{
  data: AdminOverviewData | null
  error: string | null
}> {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()

  try {
    const response = await fetch(`${apiUrl}/api/v1/admin/overview`, {
      headers: cookieHeader ? { cookie: cookieHeader } : undefined,
      cache: "no-store",
    })

    const payload = (await response.json()) as {
      success?: boolean
      data?: AdminOverviewData
      error?: { message?: string }
    }

    if (!response.ok || !payload.success || !payload.data) {
      return {
        data: null,
        error:
          payload.error?.message ??
          "Unable to load the dashboard overview right now.",
      }
    }

    return { data: payload.data, error: null }
  } catch {
    return {
      data: null,
      error:
        "Unable to reach the API server. Make sure the backend is running.",
    }
  }
}

export default async function AdminOverviewPage() {
  await requireRoleSession(["admin"])
  const { data, error } = await getOverview()

  return <AdminOverview data={data} error={error} />
}
