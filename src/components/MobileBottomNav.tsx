"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Home,
  Settings,
} from "lucide-react";

const MOBILE_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/today/", label: "Today", icon: CheckCircle2 },
  { href: "/calendar/", label: "Calendar", icon: CalendarDays },
  { href: "/stats/", label: "Stats", icon: BarChart3 },
  { href: "/settings/", label: "Settings", icon: Settings },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    const cleanPath = pathname.replace(/\/+$/, "") || "/";
    const cleanHref = href.replace(/\/+$/, "") || "/";
    return cleanPath === cleanHref;
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0a0a0a]/95 backdrop-blur-md border-t border-[#1f1f1f] pb-safe px-2 pt-2"
    >
      <div className="grid grid-cols-5 gap-1 max-w-[520px] mx-auto">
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
  );
}
