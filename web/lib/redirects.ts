const controlCharacterPattern = /[\u0000-\u001f]/

/**
 * Returns `next` only when it is a safe internal path, so the auth pages can
 * never be used as an open redirect to another origin.
 */
export function getSafeNextPath(value?: string | string[]): string | undefined {
  const candidate = typeof value === "string" ? value.trim() : ""

  if (
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate.includes("\\") ||
    controlCharacterPattern.test(candidate)
  ) {
    return undefined
  }

  return candidate
}

/**
 * Builds a link to an auth page that returns the traveller to `next` after
 * signing in or creating an account.
 */
export function authPageHref(
  path: "/login" | "/register",
  next?: string
): string {
  return next ? `${path}?next=${encodeURIComponent(next)}` : path
}
