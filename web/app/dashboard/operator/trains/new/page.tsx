import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { CreateTrainForm } from "@/components/dashboard/operator/create-train-form"
import { buttonVariants } from "@/components/ui/button"

export const metadata: Metadata = {
  title: "New Train — Railway Express",
  description: "Register a new railway train.",
}

export default function NewOperatorTrainPage() {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/operator/trains"
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
            className: "gap-1.5 px-2.5 text-ink-soft hover:text-ink",
          })}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to trains
        </Link>
      </div>

      <CreateTrainForm />
    </div>
  )
}
