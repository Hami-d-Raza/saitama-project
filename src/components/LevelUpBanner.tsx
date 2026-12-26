"use client";

import React from "react";
import { AlertTriangle, ArrowUpCircle, X } from "lucide-react";
import { useWorkout } from "@/context/WorkoutContext";

export function LevelUpBanner() {
  const { streaks, acceptLevelUp, dismissLevelUpBanner } = useWorkout();

  if (streaks.painWarning) {
    return (
      <div className="rounded-2xl bg-red-500/12 border border-red-500/40 p-3 flex items-start gap-2.5 animate-pop-in">
        <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed">
          <p className="font-extrabold text-red-300">Recovery first</p>
          <p className="text-zinc-300">
            Pain was logged recently. Level-up suggestions pause until you complete
            a full week pain-free. Take a rest day if needed.
          </p>
        </div>
      </div>
    );
  }

  if (!streaks.readyToLevelUp || !streaks.nextLevel) return null;

  const next = streaks.nextLevel;
  return (
    <div className="rounded-2xl bg-gradient-to-r from-yellow-400/20 via-yellow-500/12 to-red-500/15 border border-yellow-400/50 p-3.5 animate-pop-in">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <ArrowUpCircle className="w-6 h-6 text-yellow-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-yellow-300">
              7 Pain-Free Days Earned!
            </p>
            <h3 className="text-sm font-black text-white mt-0.5">
              Ready for Level {next.level}: {next.name}
            </h3>
            <p className="text-[11px] text-zinc-300 tabular-nums mt-0.5">
              New targets: {next.targets.pushups}/{next.targets.situps}/
              {next.targets.squats}/{next.targets.run} km
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={dismissLevelUpBanner}
          aria-label="Dismiss level up suggestion"
          className="w-7 h-7 rounded-full bg-zinc-900/70 text-zinc-400 flex items-center justify-center shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={acceptLevelUp}
          className="min-h-[42px] rounded-xl bg-yellow-400 text-zinc-950 font-black text-xs active:scale-95 transition-transform"
        >
          Level Up Now
        </button>
        <button
          type="button"
          onClick={dismissLevelUpBanner}
          className="min-h-[42px] rounded-xl bg-zinc-800 text-zinc-200 font-bold text-xs active:scale-95 transition-transform"
        >
          Stay Here
        </button>
      </div>
    </div>
  );
}
