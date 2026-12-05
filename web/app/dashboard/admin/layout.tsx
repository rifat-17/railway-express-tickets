import type { ReactNode } from "react"

import { requireRoleSession } from "@/lib/session"

export default async function AdminDashboardLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  await requireRoleSession(["admin"])
  return <>{children}</>
}
