import type { Metadata } from "next"
import { cookies } from "next/headers"

import {
  OperatorTrainsList,
  type OperatorTrain,
} from "@/components/dashboard/operator/operator-trains-list"

export const metadata: Metadata = {
  title: "Trains — Railway Express",
  description: "View and manage your registered railway trains.",
}

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5001"

async function getOperatorTrains(): Promise<{
  trains: OperatorTrain[]
  error: string | null
}> {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()

  try {
    const response = await fetch(`${apiUrl}/api/v1/operator/trains`, {
      headers: cookieHeader ? { cookie: cookieHeader } : undefined,
      cache: "no-store",
    })

    const payload = (await response.json()) as {
      success?: boolean
      data?: OperatorTrain[]
      error?: { message?: string }
    }

    if (!response.ok || !payload.success || !payload.data) {
      return {
        trains: [],
        error: payload.error?.message ?? "Unable to load your trains.",
      }
    }

    return {
      trains: payload.data,
      error: null,
    }
  } catch {
    return {
      trains: [],
      error: "Unable to reach the API server. Make sure the backend is running.",
    }
  }
}

export default async function OperatorTrainsPage() {
  const { trains, error } = await getOperatorTrains()

  return <OperatorTrainsList initialTrains={trains} initialError={error} />
}
