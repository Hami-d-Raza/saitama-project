import React from "react";

interface BrandEmblemProps {
  size?: number;
  className?: string;
}

/**
 * Original geometric athletic emblem: an angular upward chevron-bolt
 * framed by an energy ring with yellow & crimson kinetic accents.
 */
export function BrandEmblem({ size = 36, className = "" }: BrandEmblemProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sp-ring" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#EF4444" />
        </linearGradient>
        <linearGradient id="sp-core" x1="18" y1="14" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="#131317" />
      <circle
        cx="32"
        cy="32"
        r="24"
        stroke="url(#sp-ring)"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeDasharray="118 33"
        transform="rotate(-35 32 32)"
      />
      {/* Sharp crimson impact sparks */}
      <path d="M51 11L56 7" stroke="#EF4444" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M55 18L60 17" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" />
      {/* Original stacked power chevron / rising peak */}
      <path
        d="M21 43L32 28L43 43H36.5L32 36.5L27.5 43H21Z"
        fill="url(#sp-core)"
      />
      <path
        d="M25 27L32 16L39 27H33.5L32 23.5L30.5 27H25Z"
        fill="#FDE047"
      />
      <rect x="24" y="46" width="16" height="4" rx="2" fill="#EF4444" />
    </svg>
  );
}
