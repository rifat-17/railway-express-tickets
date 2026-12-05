import type { ReactNode } from "react"

import { requireRoleSession } from "@/lib/session"

export default async function PassengerDashboardLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  await requireRoleSession(["passenger"])
  return <>{children}</>
}
