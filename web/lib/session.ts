import { cookies } from "next/headers"
import { redirect } from "next/navigation"

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5001"

export type UserRole = "passenger" | "operator" | "admin"

export function normalizeRole(role?: string | null): UserRole {
  if (role === "operator" || role === "admin") {
    return role
  }

  return "passenger"
}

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

/**
 * Ensures the caller is authenticated and (optionally) holds one of the
 * allowed roles. Redirects to `/login` when unauthenticated or `/dashboard`
 * when lacking the required role.
 */
export async function requireRoleSession(
  allowedRoles?: readonly UserRole[]
): Promise<AuthSession & { role: UserRole }> {
  const session = await getServerSession()

  if (!session) {
    redirect("/login")
  }

  const role = normalizeRole(session.user.role)

  if (allowedRoles && !allowedRoles.includes(role)) {
    redirect("/dashboard")
  }

  return { ...session, role }
}
