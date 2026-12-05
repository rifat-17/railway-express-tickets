import Image from "next/image"
import {
  ArrowRight,
  Clock,
  Route,
  Search,
  Ticket,
  TrainFront,
} from "lucide-react"
import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"
import { SearchExperience } from "@/components/hero/search-experience"
import heroImage from "@/public/hero-railway.jpg"

// Photo: Zakaria Joy / Pexels — https://www.pexels.com/photo/34711321/
const benefits = [
  {
    icon: Search,
    title: "Every route, one search",
    description:
      "Compare departure times and fares across the routes that matter to you.",
  },
  {
    icon: Clock,
    title: "Seats held for 10 minutes",
    description:
      "Your seats stay reserved while you enter passenger details and pay.",
  },
  {
    icon: Ticket,
    title: "Your ticket by email",
    description:
      "A confirmed digital ticket with your PNR arrives as soon as payment clears.",
  },
]

export function HeroSection() {
  return (
    <section className="relative overflow-hidden pb-16 pt-12 sm:pt-16 lg:pb-24 lg:pt-20">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:items-start lg:gap-x-16 lg:gap-y-0">
          <div className="order-1 max-w-[600px] lg:order-none lg:col-start-1 lg:row-start-1">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] font-medium text-ink-soft">
              <TrainFront
                className="size-4 text-signal"
                strokeWidth={1.9}
                aria-hidden="true"
              />
              Bangladesh Railway journeys
            </span>

            <h1 className="mt-6 max-w-[14ch] font-display text-[clamp(2.45rem,5.2vw,4.3rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink">
              Your Journey Begins With a Better Booking Experience.
            </h1>

            <p className="mt-6 max-w-[48ch] text-[17px] leading-[1.7] text-muted sm:text-[18px]">
              Search every route in one place, hold your seat while you decide,
              and pay securely. Your confirmed ticket arrives by email, ready for
              the platform.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href="#search"
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "h-12 gap-2 rounded-full bg-signal px-6 text-[15px] font-medium text-primary-foreground shadow-[0_14px_30px_-16px_rgba(11,107,79,0.65)] hover:bg-signal-deep"
                )}
              >
                Find your train
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>

              <a
                href="#routes"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-line bg-transparent px-6 text-[15px] font-medium text-ink transition-colors hover:border-line-strong hover:bg-surface"
              >
                <Route
                  className="size-4 text-signal"
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
                Explore routes
              </a>
            </div>
          </div>

          <div className="relative order-2 lg:order-none lg:col-start-2 lg:row-start-1 lg:pl-2">
            <div
              aria-hidden="true"
              className="absolute -inset-2 translate-x-3 translate-y-3 rounded-[32px] bg-signal-soft"
            />

            <div className="relative h-[380px] overflow-hidden rounded-[28px] border border-line bg-signal-soft shadow-[0_24px_60px_-32px_rgba(11,31,42,0.35)] sm:h-[480px] lg:h-[620px]">
              <Image
                src={heroImage}
                alt="A Bangladesh Railway train framed by dense green forest on a rural line."
                fill
                loading="eager"
                fetchPriority="high"
                placeholder="blur"
                sizes="(min-width: 1024px) 46vw, 100vw"
                className="object-cover object-[50%_72%]"
              />

              <div className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2.5 text-[13px] font-medium text-ink shadow-sm lg:bottom-20">
                <span
                  className="size-2 rounded-full bg-signal"
                  aria-hidden="true"
                />
                Dhaka to Chattogram
              </div>
            </div>
          </div>

          <div className="relative z-20 order-3 lg:order-none lg:col-span-2 lg:row-start-2 lg:-mt-8">
            <SearchExperience />
          </div>
        </div>

        <div
          id="why"
          className="mt-12 grid scroll-mt-28 gap-6 border-t border-line pt-8 sm:grid-cols-3 lg:mt-16"
        >
          {benefits.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex items-start gap-3">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-signal">
                <Icon className="size-4" strokeWidth={1.9} aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">{title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
