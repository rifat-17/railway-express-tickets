import { cookies } from "next/headers"

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5001"

export type AuthUser = {
  id: string
  name: string
  email: string
  emailVerified: boolean
  image?: string | null
  role?: string
  createdAt?: string
}

export type AuthSession = {
  user: AuthUser
  session: {
    id: string
    expiresAt: string
  }
}

/**
 * Reads the Better Auth session on the server by forwarding the browser
 * cookies to the API. Returns null when there is no valid session.
 */
export async function getServerSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()

  if (!cookieHeader) {
    return null
  }

  try {
    const response = await fetch(`${apiUrl}/api/auth/get-session`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    })

    if (!response.ok) {
      return null
    }

    const session = (await response.json()) as AuthSession | null

    return session?.user ? session : null
  } catch {
    return null
  }
}
