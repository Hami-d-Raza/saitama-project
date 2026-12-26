"use client";

import React from "react";

interface LimeProgressRingProps {
  progress: number; // 0..1
  size?: number;
  strokeWidth?: number;
  variant?: "dark" | "lime";
  innerFillClassName?: string;
  children?: React.ReactNode;
}

/**
 * Flat SVG progress ring matching the #0a0a0a / #171717 / #c8f542 palette.
 * Zero shadows or glows.
 */
export function LimeProgressRing({
  progress,
  size = 96,
  strokeWidth = 9,
  variant = "dark",
  innerFillClassName,
  children,
}: LimeProgressRingProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped);
  const innerRadius = Math.max(0, radius - strokeWidth / 2 - 2);

  const trackColor = variant === "lime" ? "rgba(10,10,10,0.18)" : "#262626";
  const strokeColor = variant === "lime" ? "#0a0a0a" : "#c8f542";

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        {innerFillClassName && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={innerRadius}
            className={`transition-colors duration-100 ${innerFillClassName}`}
          />
        )}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="ring-progress"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}
