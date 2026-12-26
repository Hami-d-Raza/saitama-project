"use client";

import React, { useMemo } from "react";
import { Check, X } from "lucide-react";
import { useWorkout } from "@/context/WorkoutContext";
import { formatCount } from "@/lib/constants";

export function CelebrationModal() {
  const {
    celebrationOpen,
    dismissCelebration,
    todayRecord,
    streaks,
    setPainStatus,
  } = useWorkout();

  const pieces = useMemo(() => {
    const colors = ["#c8f542", "#ffffff", "#d4f862", "#8f8f8f"];
    return Array.from({ length: 18 }, (_, i) => ({
      id: i,
      left: `${6 + ((i * 41) % 88)}%`,
      delay: `${(i % 6) * 65}ms`,
      color: colors[i % colors.length],
      dx: `${(i % 2 === 0 ? 1 : -1) * (12 + ((i * 19) % 36))}px`,
      rot: `${(i % 2 === 0 ? 1 : -1) * (140 + ((i * 29) % 180))}deg`,
      size: i % 3 === 0 ? 8 : 6,
    }));
  }, []);

  if (!celebrationOpen) return null;

  const t = todayRecord.targetsSnapshot;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="celebration-title"
      onClick={dismissCelebration}
    >
      <div
        className="relative overflow-hidden w-full max-w-[420px] rounded-[28px] bg-[#171717] border border-[#c8f542]/60 p-6 animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Small flat confetti burst (plays once, hidden under prefers-reduced-motion) */}
        <div
          className="confetti-layer pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
        >
          {pieces.map((p) => (
            <span
              key={p.id}
              className="absolute top-0 rounded-[2px] animate-confetti"
              style={
                {
                  left: p.left,
                  width: p.size,
                  height: p.size * 0.6,
                  backgroundColor: p.color,
                  animationDelay: p.delay,
                  "--dx": p.dx,
                  "--rot": p.rot,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        <button
          type="button"
          onClick={dismissCelebration}
          aria-label="Close"
          className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-[#242424] text-[#8f8f8f] hover:text-white flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative z-10">
          <div className="w-12 h-12 rounded-full bg-[#c8f542] text-[#0a0a0a] flex items-center justify-center mb-4">
            <Check className="w-6 h-6 stroke-[3]" />
          </div>

          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#c8f542]">
            Daily target complete
          </p>
          <h2
            id="celebration-title"
            className="font-display text-[44px] leading-[0.95] text-white mt-1"
          >
            ALL FOUR DONE
          </h2>
          <p className="mt-2 text-sm text-[#8f8f8f]">
            Current streak:{" "}
            <span className="text-white font-semibold tabular-nums">
              {streaks.current} {streaks.current === 1 ? "day" : "days"}
            </span>
            .
          </p>

          <div className="mt-5 grid grid-cols-4 gap-2 rounded-2xl bg-[#0a0a0a] border border-[#262626] p-3 text-center tabular-nums">
            <div>
              <div className="text-sm font-semibold text-[#c8f542]">
                {formatCount("pushups", todayRecord.counts.pushups)}
              </div>
              <div className="text-[10px] text-[#8f8f8f] mt-0.5">/{t.pushups} Push</div>
            </div>
            <div>
              <div className="text-sm font-semibold text-[#c8f542]">
                {formatCount("situps", todayRecord.counts.situps)}
              </div>
              <div className="text-[10px] text-[#8f8f8f] mt-0.5">/{t.situps} Sit</div>
            </div>
            <div>
              <div className="text-sm font-semibold text-[#c8f542]">
                {formatCount("squats", todayRecord.counts.squats)}
              </div>
              <div className="text-[10px] text-[#8f8f8f] mt-0.5">/{t.squats} Squat</div>
            </div>
            <div>
              <div className="text-sm font-semibold text-[#c8f542]">
                {formatCount("run", todayRecord.counts.run)}
              </div>
              <div className="text-[10px] text-[#8f8f8f] mt-0.5">/{t.run} km</div>
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            <p className="text-xs text-[#8f8f8f]">
              Any joint or sharp pain today?
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={async () => {
                  await setPainStatus("none");
                  dismissCelebration();
                }}
                className="min-h-[44px] rounded-full bg-[#c8f542] hover:bg-[#d4f862] text-[#0a0a0a] font-semibold text-xs transition-colors"
              >
                No pain
              </button>
              <button
                type="button"
                onClick={async () => {
                  await setPainStatus("pain");
                  dismissCelebration();
                }}
                className="min-h-[44px] rounded-full bg-[#242424] border border-[#363636] text-white font-semibold text-xs hover:border-white/40 transition-colors"
              >
                Felt pain
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
