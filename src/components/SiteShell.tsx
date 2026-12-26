"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Flame,
  Settings,
  WifiOff,
} from "lucide-react";
import { useWorkout } from "@/context/WorkoutContext";
import { BrandMark } from "./BrandMark";

interface SiteShellProps {
  children: React.ReactNode;
}

const DESKTOP_NAV = [
  { href: "/", label: "Home" },
  { href: "/today/", label: "Today" },
  { href: "/calendar/", label: "Calendar" },
  { href: "/stats/", label: "Stats" },
  { href: "/settings/", label: "Settings" },
];

const MOBILE_NAV = [
  { href: "/today/", label: "Today", icon: CheckCircle2 },
  { href: "/calendar/", label: "Calendar", icon: CalendarDays },
  { href: "/stats/", label: "Stats", icon: BarChart3 },
  { href: "/settings/", label: "Settings", icon: Settings },
];

export function SiteShell({ children }: SiteShellProps) {
  const pathname = usePathname();
  const { isOnline, toast, dismissToast, undoLastToday, streaks } = useWorkout();

  const isActive = (href: string) => {
    const cleanPath = pathname.replace(/\/+$/, "") || "/";
    const cleanHref = href.replace(/\/+$/, "") || "/";
    if (cleanHref === "/settings" && cleanPath === "/levels") return true;
    return cleanPath === cleanHref;
  };

  return (
    <div className="min-h-dvh w-full bg-[#0a0a0a] text-white flex flex-col">
      {/* Sticky Top Navbar (Desktop full nav, Mobile simple header) */}
      <header className="sticky top-0 z-30 bg-[#0a0a0a]/95 backdrop-blur-md border-b border-[#1f1f1f] pt-safe">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 h-16 md:h-[74px] flex items-center justify-between gap-4">
          {/* Brand */}
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 shrink-0 group"
          >
            <BrandMark size={34} />
            <span className="font-display text-[24px] leading-none tracking-wider text-white">
              SAITAMA PROJECT
            </span>
          </Link>

          {/* Desktop Centered Nav */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 rounded-full bg-[#171717] border border-[#262626] p-1"
          >
            {DESKTOP_NAV.map((item) => {
              const active = isActive(item.href);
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

          {/* Right side: Offline badge + Streak pill */}
          <div className="flex items-center gap-2 shrink-0">
            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#171717] border border-[#262626] px-3 py-1.5 text-[11px] font-medium text-[#c8f542]">
                <WifiOff className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Offline</span>
              </span>
            )}
            <Link
              href="/calendar/"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#171717] border border-[#262626] hover:border-[#c8f542]/60 px-3.5 py-2 text-xs font-semibold text-white tabular-nums transition-colors"
              aria-label={`${streaks.current} day streak`}
            >
              <Flame className="w-3.5 h-3.5 text-[#c8f542]" />
              <span>{streaks.current}</span>
              <span className="text-[#8f8f8f] font-normal hidden sm:inline">
                {streaks.current === 1 ? "day" : "days"}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 md:px-6 pt-6 md:pt-9 pb-28 md:pb-16">
        {children}
      </main>

      {/* Toast Notification (with Undo button on adds) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 z-50 px-4 pointer-events-none max-w-full"
        >
          <div className="pointer-events-auto animate-pop-in rounded-full bg-[#171717] border border-[#c8f542]/60 pl-5 pr-2 py-2 flex items-center gap-3 text-xs font-medium text-white whitespace-nowrap">
            <span>{toast.message}</span>
            {toast.canUndo ? (
              <button
                type="button"
                onClick={async () => {
                  await undoLastToday();
                }}
                className="min-h-[30px] px-3 rounded-full bg-[#c8f542] hover:bg-[#d4f862] text-[#0a0a0a] text-[11px] font-semibold transition-colors"
              >
                Undo
              </button>
            ) : (
              <button
                type="button"
                onClick={dismissToast}
                aria-label="Dismiss"
                className="w-6 h-6 rounded-full text-[#8f8f8f] hover:text-white text-xs flex items-center justify-center"
              >
                ×
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile Bottom Nav (App pages only, hidden on md+) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0a0a0a]/95 backdrop-blur-md border-t border-[#1f1f1f] pb-safe px-3 pt-2"
      >
        <div className="grid grid-cols-4 gap-1.5 max-w-[480px] mx-auto">
          {MOBILE_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 rounded-full py-2 min-h-[48px] transition-colors ${
                  active
                    ? "bg-[#c8f542] text-[#0a0a0a]"
                    : "text-[#8f8f8f] hover:text-white"
                }`}
              >
                <Icon className="w-[18px] h-[18px] stroke-[2.2]" />
                <span className="text-[10px] font-semibold leading-none">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
