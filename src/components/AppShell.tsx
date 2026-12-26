"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarDays, Flame, Shield, WifiOff } from "lucide-react";
import { useWorkout } from "@/context/WorkoutContext";
import { BrandEmblem } from "./BrandEmblem";

interface AppShellProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/", label: "Today", icon: Flame },
  { href: "/calendar/", label: "Calendar", icon: CalendarDays },
  { href: "/stats/", label: "Stats", icon: BarChart3 },
  { href: "/levels/", label: "Levels", icon: Shield },
];

export function AppShell({ children, title, subtitle, rightSlot }: AppShellProps) {
  const pathname = usePathname();
  const { isOnline, toast, streaks } = useWorkout();
  const toastMessage = toast?.message ?? null;

  const isActive = (href: string) => {
    const cleanPath = pathname.replace(/\/+$/, "") || "/";
    const cleanHref = href.replace(/\/+$/, "") || "/";
    return cleanPath === cleanHref;
  };

  return (
    <div className="min-h-dvh w-full flex flex-col items-center">
      <div className="w-full max-w-[460px] min-h-dvh flex flex-col relative pb-24">
        {/* Top App Bar */}
        <header className="sticky top-0 z-30 backdrop-blur-md bg-[#0b0b0d]/85 border-b border-[#272732]/80 pt-safe px-4 pb-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandEmblem size={36} className="shrink-0" />
              <div className="min-w-0">
                <h1 className="text-[17px] font-black tracking-tight text-white leading-tight truncate">
                  {title ?? "Saitama Project"}
                </h1>
                <p className="text-[11px] font-medium text-zinc-400 truncate">
                  {subtitle ?? "Daily discipline. Zero excuses."}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!isOnline && (
                <span
                  title="Working offline"
                  className="inline-flex items-center gap-1 rounded-full bg-zinc-800 border border-zinc-700 px-2 py-1 text-[10px] font-bold text-yellow-400"
                >
                  <WifiOff className="w-3 h-3" />
                  Offline
                </span>
              )}
              {rightSlot ?? (
                <Link
                  href="/calendar/"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1b1b22] border border-[#2d2d3a] px-2.5 py-1.5 text-xs font-extrabold text-yellow-400 tabular-nums active:scale-95 transition-transform"
                  aria-label={`${streaks.current} day streak`}
                >
                  <Flame className="w-3.5 h-3.5 fill-yellow-400 text-red-500" />
                  {streaks.current}d
                </Link>
              )}
            </div>
          </div>
        </header>

        {/* Main Scrollable Content */}
        <main className="flex-1 px-3.5 pt-3.5 pb-6 space-y-3.5">{children}</main>

        {/* Floating Toast */}
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-[380px] pointer-events-none"
          >
            <div className="animate-pop-in mx-auto w-fit max-w-full rounded-full bg-zinc-900/95 border border-yellow-400/40 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-black/50 text-center">
              {toastMessage}
            </div>
          </div>
        )}

        {/* Fixed Bottom Navigation */}
        <nav
          aria-label="Primary navigation"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[460px] z-40 bg-[#101014]/95 backdrop-blur-lg border-t border-[#272732] pb-safe px-2 pt-1.5"
        >
          <div className="grid grid-cols-4 gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 min-h-[50px] transition-all active:scale-95 ${
                    active
                      ? "bg-yellow-400/12 text-yellow-400"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <div className="relative">
                    <Icon
                      className={`w-5 h-5 transition-transform ${
                        active ? "scale-110 stroke-[2.5]" : "stroke-[2]"
                      }`}
                    />
                    {item.href === "/levels/" && streaks.readyToLevelUp && (
                      <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-red-500 ring-2 ring-[#101014]" />
                    )}
                  </div>
                  <span
                    className={`text-[10px] tracking-wide ${
                      active ? "font-extrabold text-yellow-300" : "font-semibold"
                    }`}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
