import type { ReactNode } from "react"

import { DashboardNav } from "@/components/dashboard/dashboard-nav"
import { requireRoleSession } from "@/lib/session"

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  const { role } = await requireRoleSession()

  return (
    <div className="mx-auto max-w-[1240px] px-5 pt-8 pb-20 sm:px-8 lg:pt-10 lg:pb-24">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
        <DashboardNav role={role} />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  )
}
