const DHAKA_TIME_ZONE = "Asia/Dhaka"

/**
 * Returns a YYYY-MM-DD date in Bangladesh time, offset by whole days.
 * Used by the client-only search form so a statically rendered page never
 * ships a stale "tomorrow".
 */
export function getDateInDhaka(offsetDays = 0, now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: DHAKA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now)

  const year = Number(parts.find((part) => part.type === "year")?.value)
  const month = Number(parts.find((part) => part.type === "month")?.value)
  const day = Number(parts.find((part) => part.type === "day")?.value)

  const date = new Date(Date.UTC(year, month - 1, day))
  date.setUTCDate(date.getUTCDate() + offsetDays)

  return date.toISOString().slice(0, 10)
}

export function formatJourneyDate(value: string): string {
  if (!value) {
    return ""
  }

  const date = new Date(`${value}T12:00:00Z`)

  if (Number.isNaN(date.getTime())) {
    return ""
  }

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).formatToParts(date)

  return parts
    .filter((part) => part.type !== "literal")
    .map((part) => part.value)
    .join(" ")
}
