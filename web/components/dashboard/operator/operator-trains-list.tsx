"use client"

import Link from "next/link"
import {
  CircleAlert,
  Eye,
  Pencil,
  Plus,
  Ticket,
  TrainFront,
  Trash2,
} from "lucide-react"
import { cn } from "cn"

import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

export type OperatorTrain = {
  id: string
  operatorId: string
  number: string
  name: string
  seatCapacity: 100
  status: "active" | "inactive"
  createdAt: string
  updatedAt: string
}

type OperatorTrainsListProps = {
  initialTrains: OperatorTrain[]
  initialError?: string | null
}

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return "—"
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date)
}

export function OperatorTrainsList({
  initialTrains,
  initialError = null,
}: OperatorTrainsListProps) {
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-signal">Operations</p>
          <h1 className="mt-1 font-display text-[clamp(1.75rem,3vw,2.25rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-ink">
            Trains
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Manage the trains you have registered, inspect details, or add a new
            train service.
          </p>
        </div>

        <Link
          href="/dashboard/operator/trains/new"
          className={cn(
            buttonVariants({ size: "lg" }),
            "h-10 shrink-0 gap-2 self-start rounded-xl bg-signal px-4 text-sm font-medium text-primary-foreground hover:bg-signal-deep sm:self-auto"
          )}
        >
          <Plus className="size-4" aria-hidden="true" />
          New train
        </Link>
      </div>

      {initialError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-destructive/25 bg-danger-soft px-4 py-3.5 text-sm text-destructive"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{initialError}</p>
        </div>
      )}

      {/* Trains list */}
      <Card className="overflow-hidden">
        {initialTrains.length === 0 ? (
          <CardContent className="px-6 py-14 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-signal-soft text-signal">
              <TrainFront
                className="size-6"
                strokeWidth={1.7}
                aria-hidden="true"
              />
            </span>
            <h2 className="mt-4 font-display text-base font-semibold text-ink">
              No trains registered yet
            </h2>
            <p className="mx-auto mt-1 max-w-[42ch] text-sm text-muted-foreground">
              Add your first train to start configuring routes and scheduling
              trips.
            </p>
            <div className="mt-5">
              <Link
                href="/dashboard/operator/trains/new"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "h-10 gap-2 rounded-xl bg-signal px-4 text-sm font-medium text-primary-foreground hover:bg-signal-deep"
                )}
              >
                <Plus className="size-4" aria-hidden="true" />
                New train
              </Link>
            </div>
          </CardContent>
        ) : (
          <ul className="divide-y divide-border" aria-label="Your trains">
            {initialTrains.map((train) => (
              <li
                key={train.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-signal-soft text-signal">
                    <TrainFront
                      className="size-5"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold tracking-wide text-signal-deep uppercase">
                        #{train.number}
                      </span>
                      <p className="truncate text-sm font-semibold text-ink">
                        {train.name}
                      </p>
                      <Badge
                        variant={
                          train.status === "active" ? "default" : "warning"
                        }
                        className="capitalize"
                      >
                        {train.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {train.seatCapacity} seats · Created{" "}
                      {formatDate(train.createdAt)}
                    </p>
                  </div>
                </div>

                {/* Placeholder actions: details, update, delete (not implemented yet) */}
                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  <Link
                    href={`/dashboard/operator/trains/${train.id}/tickets`}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "h-8 gap-1.5 rounded-lg px-2.5"
                    )}
                  >
                    <Ticket className="size-3.5" aria-hidden="true" />
                    Tickets
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled
                    title="View details (coming soon)"
                    className="h-8 gap-1.5 rounded-lg px-2.5"
                  >
                    <Eye className="size-3.5" aria-hidden="true" />
                    Details
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled
                    title="Edit train (coming soon)"
                    className="h-8 gap-1.5 rounded-lg px-2.5"
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled
                    title="Delete train (coming soon)"
                    className="h-8 gap-1.5 rounded-lg px-2.5"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
