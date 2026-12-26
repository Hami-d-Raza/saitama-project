"use client";

import React from "react";
import { Check, Flame, RotateCcw } from "lucide-react";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import { LimeProgressRing } from "@/components/LimeProgressRing";
import { SiteShell } from "@/components/SiteShell";
import { TodayExerciseCard } from "@/components/TodayExerciseCard";
import { useWorkout } from "@/context/WorkoutContext";
import { PAIN_FREE_DAYS_FOR_LEVEL_UP } from "@/lib/constants";
import { formatFullDate } from "@/lib/date";
import { getOverallCompletionPct, isDayFull } from "@/lib/metrics";
import type { ExerciseId } from "@/lib/types";

interface TodayCardConfig {
  id: ExerciseId;
  label: string;
  unit: string;
  quickAdds: [number, number];
  step: number;
  maxSingleInput: number;
}

const TODAY_EXERCISES: TodayCardConfig[] = [
  {
    id: "pushups",
    label: "Push-ups",
    unit: "reps",
    quickAdds: [5, 10],
    step: 1,
    maxSingleInput: 1000,
  },
  {
    id: "situps",
    label: "Sit-ups",
    unit: "reps",
    quickAdds: [5, 10],
    step: 1,
    maxSingleInput: 1000,
  },
  {
    id: "squats",
    label: "Squats",
    unit: "reps",
    quickAdds: [5, 10],
    step: 1,
    maxSingleInput: 1000,
  },
  {
    id: "run",
    label: "Run",
    unit: "km",
    quickAdds: [0.5, 1],
    step: 0.1,
    maxSingleInput: 100,
  },
];

export default function TodayPage() {
  const {
    isReady,
    todayKey,
    todayRecord,
    todayUndo,
    streaks,
    addExercise,
    setExerciseValue,
    undoLastToday,
    toggleRestDay,
    setPainStatus,
    acceptLevelUp,
    dismissLevelUpBanner,
  } = useWorkout();

  const targets = todayRecord.targetsSnapshot;
  const overallPct = getOverallCompletionPct(todayRecord.counts, targets);
  const allDone = isDayFull(todayRecord.counts, targets);
  const completedCount = TODAY_EXERCISES.filter(
    (ex) => todayRecord.counts[ex.id] >= targets[ex.id]
  ).length;
  const lastUndo = todayUndo[todayUndo.length - 1];

  return (
    <SiteShell>
      {!isReady ? (
        <div className="space-y-6 animate-pulse">
          <div className="h-16 w-64 rounded-2xl bg-[#171717]" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 h-40 rounded-[28px] bg-[#171717]" />
            <div className="lg:col-span-4 h-40 rounded-[28px] bg-[#171717]" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="h-72 rounded-[24px] bg-[#171717]" />
            <div className="h-72 rounded-[24px] bg-[#171717]" />
            <div className="h-72 rounded-[24px] bg-[#171717]" />
            <div className="h-72 rounded-[24px] bg-[#171717]" />
          </div>
        </div>
      ) : (
        <div className="space-y-6 md:space-y-8">
          {/* Page Header: Heading + Date + Undo */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#8f8f8f]">
                {formatFullDate(todayKey)}
              </p>
              <h1 className="font-display text-[56px] sm:text-[68px] leading-[0.88] text-white mt-1">
                TODAY
              </h1>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => toggleRestDay(todayKey)}
                className={`min-h-[44px] px-5 rounded-full text-xs font-semibold border transition-colors ${
                  todayRecord.isRestDay
                    ? "bg-[#c8f542] text-[#0a0a0a] border-[#c8f542]"
                    : "bg-[#171717] text-[#8f8f8f] border-[#262626] hover:text-white hover:border-[#3a3a3a]"
                }`}
              >
                {todayRecord.isRestDay ? "Rest day set" : "Mark rest day"}
              </button>

              <button
                type="button"
                onClick={undoLastToday}
                disabled={!lastUndo}
                className={`min-h-[44px] px-5 rounded-full text-xs font-semibold inline-flex items-center gap-2 border transition-colors ${
                  lastUndo
                    ? "bg-[#171717] border-[#333333] text-white hover:border-[#c8f542] hover:text-[#c8f542] active:scale-95"
                    : "bg-[#121212] border-[#1f1f1f] text-[#555555] cursor-not-allowed"
                }`}
                title={lastUndo ? `Undo: ${lastUndo.label}` : "Nothing to undo"}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
            </div>
          </div>

          {/* Summary Row: Lime Overall Card + Streak Card */}
          <section className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-5">
            {/* Solid flat lime summary card (reference visual accent) */}
            <div className="md:col-span-7 lg:col-span-8 rounded-[28px] bg-[#c8f542] text-[#0a0a0a] p-5 sm:p-7 flex flex-row items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0a0a0a]/70">
                  Daily Progress
                </p>
                <div className="font-display text-[40px] sm:text-[54px] lg:text-[62px] leading-[0.9] text-[#0a0a0a] mt-1 tabular-nums">
                  {completedCount} OF 4 DONE
                </div>
                <p className="mt-2 text-xs sm:text-sm font-medium text-[#0a0a0a]/75 tabular-nums">
                  {targets.pushups} push-ups · {targets.situps} sit-ups ·{" "}
                  {targets.squats} squats · {targets.run} km run
                </p>
              </div>

              <div className="shrink-0">
                <LimeProgressRing
                  progress={overallPct / 100}
                  size={86}
                  strokeWidth={9}
                  variant="lime"
                >
                  {allDone ? (
                    <Check className="w-7 h-7 text-[#0a0a0a] stroke-[3]" />
                  ) : (
                    <span className="font-display text-[28px] leading-none text-[#0a0a0a] tabular-nums">
                      <AnimatedNumber value={overallPct} />%
                    </span>
                  )}
                </LimeProgressRing>
              </div>
            </div>

            {/* Streak Metric Card */}
            <div className="md:col-span-5 lg:col-span-4 rounded-[28px] bg-[#171717] border border-[#262626] p-6 md:p-7 flex flex-col justify-between gap-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8f8f8f]">
                  Streak
                </span>
                <span className="w-9 h-9 rounded-full bg-[#c8f542] text-[#0a0a0a] flex items-center justify-center">
                  <Flame className="w-4 h-4 stroke-[2.4]" />
                </span>
              </div>

              <div className="flex items-end justify-between gap-4">
                <div>
                  <div className="font-display text-[56px] leading-[0.86] text-white tabular-nums">
                    {streaks.current}
                  </div>
                  <p className="text-xs text-[#8f8f8f] mt-1">
                    {streaks.current === 1 ? "Current day" : "Current days"}
                  </p>
                </div>

                <div className="text-right tabular-nums pb-0.5">
                  <div className="text-lg font-semibold text-white leading-none">
                    {streaks.best}
                  </div>
                  <div className="text-[11px] text-[#8f8f8f] mt-1">Best</div>
                </div>

                <div className="text-right tabular-nums pb-0.5">
                  <div className="text-lg font-semibold text-white leading-none">
                    {streaks.totalCompletedDays}
                  </div>
                  <div className="text-[11px] text-[#8f8f8f] mt-1">Total</div>
                </div>
              </div>
            </div>
          </section>

          {/* Conditional Level-Up Suggestion (14 pain-free completed days) */}
          {streaks.readyToLevelUp && streaks.nextLevel && (
            <section className="rounded-[24px] bg-[#171717] border border-[#c8f542] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#c8f542]">
                  Level Up Ready
                </p>
                <p className="text-sm text-white font-medium mt-0.5 tabular-nums">
                  {PAIN_FREE_DAYS_FOR_LEVEL_UP} pain-free days completed. Move to{" "}
                  {streaks.nextLevel.name}:{" "}
                  {streaks.nextLevel.targets.pushups}/{streaks.nextLevel.targets.situps}/
                  {streaks.nextLevel.targets.squats}/{streaks.nextLevel.targets.run} km.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={acceptLevelUp}
                  className="min-h-[42px] px-5 rounded-full bg-[#c8f542] hover:bg-[#d4f862] text-[#0a0a0a] text-xs font-semibold transition-colors"
                >
                  Level up
                </button>
                <button
                  type="button"
                  onClick={dismissLevelUpBanner}
                  className="min-h-[42px] px-4 rounded-full bg-[#242424] hover:bg-[#303030] text-[#8f8f8f] hover:text-white text-xs font-semibold transition-colors"
                >
                  Later
                </button>
              </div>
            </section>
          )}

          {/* 4 Exercise Cards Grid: 1 col (360px) / 2 col (768px) / 4 col (1440px) */}
          <section
            aria-label="Daily exercises"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5"
          >
            {TODAY_EXERCISES.map((ex) => (
              <TodayExerciseCard
                key={ex.id}
                {...ex}
                value={todayRecord.counts[ex.id]}
                target={targets[ex.id]}
                onAdd={(delta) => addExercise(ex.id, delta)}
                onSetExact={(val) => setExerciseValue(ex.id, val)}
              />
            ))}
          </section>

          {/* Compact Recovery Check-in Bar */}
          <section className="rounded-[24px] bg-[#171717] border border-[#262626] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">Recovery check-in</h2>
              <p className="text-xs text-[#8f8f8f] tabular-nums">
                {streaks.painWarning
                  ? "Pain logged recently. Rest before increasing targets."
                  : `${Math.min(streaks.painFreeStreak, PAIN_FREE_DAYS_FOR_LEVEL_UP)} / ${PAIN_FREE_DAYS_FOR_LEVEL_UP} pain-free days toward next level`}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPainStatus("none")}
                className={`min-h-[40px] px-5 rounded-full text-xs font-semibold border transition-colors ${
                  todayRecord.painStatus === "none"
                    ? "bg-[#c8f542] text-[#0a0a0a] border-[#c8f542]"
                    : "bg-[#242424] border-[#303030] text-white hover:border-[#c8f542]/60"
                }`}
              >
                No pain
              </button>
              <button
                type="button"
                onClick={() => setPainStatus("pain")}
                className={`min-h-[40px] px-5 rounded-full text-xs font-semibold border transition-colors ${
                  todayRecord.painStatus === "pain"
                    ? "bg-white text-[#0a0a0a] border-white"
                    : "bg-transparent border-[#363636] text-[#8f8f8f] hover:text-white"
                }`}
              >
                Felt pain
              </button>
            </div>
          </section>
        </div>
      )}
    </SiteShell>
  );
}
