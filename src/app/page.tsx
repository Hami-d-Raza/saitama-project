import React from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, CalendarDays, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { MobileBottomNav } from "@/components/MobileBottomNav";

const GOALS = [
  { value: "100", unit: "reps", label: "Push-ups" },
  { value: "100", unit: "reps", label: "Sit-ups" },
  { value: "100", unit: "reps", label: "Squats" },
  { value: "10", unit: "km", label: "Run" },
];

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Local & Offline",
    text: "All progress stays in IndexedDB on your device. No account, no cloud, works offline.",
  },
  {
    icon: CalendarDays,
    title: "Streak Calendar",
    text: "Every day marked full, partial, rest, or missed. Planned rest days protect your streak.",
  },
  {
    icon: BarChart3,
    title: "Clear Progress",
    text: "Weekly and monthly charts, lifetime totals, personal records, and JSON backup.",
  },
];

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/today/", label: "Today" },
  { href: "/calendar/", label: "Calendar" },
  { href: "/stats/", label: "Stats" },
  { href: "/settings/", label: "Settings" },
];

export default function HomePage() {
  return (
    <div className="min-h-dvh w-full bg-[#0a0a0a] text-white flex flex-col">
      {/* Simple Header (Desktop full nav, Mobile clean minimal header) */}
      <header className="sticky top-0 z-30 bg-[#0a0a0a]/90 backdrop-blur-md border-b border-[#1f1f1f] pt-safe">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 h-16 md:h-[74px] flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-2.5 shrink-0">
            <BrandMark size={34} />
            <span className="font-display text-[24px] leading-none tracking-wider text-white">
              SAITAMA PROJECT
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 rounded-full bg-[#171717] border border-[#262626] p-1"
          >
            {NAV_LINKS.map((item) => {
              const active = item.href === "/";
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#c8f542] text-[#0a0a0a]"
                      : "text-[#8f8f8f] hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <Link
            href="/today/"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#c8f542] hover:bg-[#d4f862] text-[#0a0a0a] px-4 py-2 text-xs font-semibold transition-colors shrink-0"
          >
            <span>Start training</span>
            <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </Link>
        </div>
      </header>

      {/* Hero Section (single soft lime glow permitted here only) */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="hero-lime-glow pointer-events-none absolute inset-0"
        />
        <div className="relative max-w-[1200px] mx-auto px-4 md:px-6 pt-12 pb-14 md:pt-20 md:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-6">
              <h1 className="font-display text-[68px] sm:text-[92px] lg:text-[108px] leading-[0.88] text-white tracking-tight">
                SHOW UP
                <br />
                EVERY <span className="text-[#c8f542]">DAY.</span>
              </h1>
              <p className="text-sm sm:text-base text-[#8f8f8f] max-w-[460px] leading-relaxed">
                A daily workout tracker built around four simple movements. Start
                at your current level and build toward 100 / 100 / 100 / 10 km.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/today/"
                  className="inline-flex items-center justify-center gap-2 min-h-[50px] px-7 rounded-full bg-[#c8f542] hover:bg-[#d4f862] text-[#0a0a0a] text-sm font-semibold transition-colors active:scale-[0.98]"
                >
                  <span>Start training</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </Link>
                <Link
                  href="/settings/"
                  className="inline-flex items-center justify-center min-h-[50px] px-6 rounded-full bg-[#171717] hover:bg-[#222222] border border-[#262626] text-white text-sm font-medium transition-colors"
                >
                  Set targets
                </Link>
              </div>
            </div>

            {/* Right Athlete Photo */}
            <div className="lg:col-span-5">
              <div className="relative aspect-[4/5] w-full max-w-[420px] mx-auto lg:ml-auto rounded-[28px] bg-[#171717] border border-[#262626] overflow-hidden">
                <img
                  src="/athlete.jpeg"
                  alt="Saitama portrait"
                  className="w-full h-full object-cover object-top block"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/45 to-transparent"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Exercise Goals */}
      <section className="max-w-[1200px] w-full mx-auto px-4 md:px-6 pb-14 md:pb-20">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#c8f542]">
              The Goal
            </p>
            <h2 className="font-display text-[44px] sm:text-[54px] leading-[0.9] text-white mt-1">
              FOUR DAILY TARGETS
            </h2>
          </div>
          <p className="hidden sm:block text-xs text-[#8f8f8f] max-w-[260px] text-right">
            Beginner presets start at 20 / 20 / 20 / 2 km and scale as you build
            consistency.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          {GOALS.map((goal) => (
            <div
              key={goal.label}
              className="rounded-[24px] bg-[#171717] border border-[#262626] p-6 flex flex-col justify-between gap-6"
            >
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8f8f8f]">
                {goal.label}
              </span>
              <div className="flex items-baseline gap-2 tabular-nums">
                <span className="font-display text-[68px] leading-[0.82] text-[#c8f542]">
                  {goal.value}
                </span>
                <span className="text-sm font-medium text-white">
                  {goal.unit}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3 Short Feature Blocks */}
      <section className="max-w-[1200px] w-full mx-auto px-4 md:px-6 pb-16 md:pb-24">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-[24px] bg-[#171717] border border-[#262626] p-6 space-y-4"
              >
                <div className="w-10 h-10 rounded-full bg-[#c8f542] text-[#0a0a0a] flex items-center justify-center">
                  <Icon className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <h3 className="font-display text-[28px] leading-none text-white">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-[#8f8f8f] leading-relaxed">
                    {feat.text}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Small Footer (extra bottom padding on mobile so bottom nav never covers it) */}
      <footer className="mt-auto border-t border-[#1f1f1f] bg-[#0a0a0a] pb-[calc(76px+env(safe-area-inset-bottom))] md:pb-0">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2.5">
            <BrandMark size={26} />
            <span className="font-display text-[20px] leading-none text-white tracking-wider">
              SAITAMA PROJECT
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-[#8f8f8f]">
            <Link href="/today/" className="hover:text-white transition-colors">
              Today
            </Link>
            <Link href="/calendar/" className="hover:text-white transition-colors">
              Calendar
            </Link>
            <Link href="/stats/" className="hover:text-white transition-colors">
              Stats
            </Link>
            <Link href="/settings/" className="hover:text-white transition-colors">
              Settings
            </Link>
          </div>

          <p className="text-[11px] text-[#5c5c5c]">
            Stored locally in your browser.
          </p>
        </div>
      </footer>

      <MobileBottomNav />
    </div>
  );
}
