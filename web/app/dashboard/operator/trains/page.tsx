import type { Metadata } from "next"

import { CreateTrainForm } from "@/components/dashboard/operator/create-train-form"

export const metadata: Metadata = {
  title: "Trains — Railway Express",
  description: "Register and manage railway trains.",
}

export default function OperatorTrainsPage() {
  return <CreateTrainForm />
}
