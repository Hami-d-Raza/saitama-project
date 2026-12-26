import React from "react";

interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Minimal flat geometric emblem for Saitama Project.
 * Original vector mark in lime (#c8f542) and obsidian (#0a0a0a).
 */
export function BrandMark({ size = 32, className = "" }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="12" fill="#c8f542" />
      <path
        d="M11 26.5L20 12.5L29 26.5H23.6L20 20.4L16.4 26.5H11Z"
        fill="#0a0a0a"
      />
      <rect x="14" y="28.5" width="12" height="3" rx="1.5" fill="#0a0a0a" />
    </svg>
  );
}
