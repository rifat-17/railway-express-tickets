import type { ReactNode } from "react"

import { requireRoleSession } from "@/lib/session"

export default async function OperatorDashboardLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  await requireRoleSession(["operator"])
  return <>{children}</>
}
