"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  X,
} from "lucide-react";
import { SiteShell } from "@/components/SiteShell";
import { useWorkout } from "@/context/WorkoutContext";
import {
  EXERCISES,
  WEEKDAY_LABELS,
  formatCount,
} from "@/lib/constants";
import {
  formatFullDate,
  formatMonthYear,
  getDayNumber,
  getMonthGrid,
} from "@/lib/date";
import {
  getDayStatus,
  getEffectiveTargets,
  getOverallCompletionPct,
  isPlannedRestDay,
} from "@/lib/metrics";
import type { DayStatus } from "@/lib/types";

const STATUS_STYLE: Record<
  DayStatus,
  { cell: string; label: string; swatch: string }
> = {
  full: {
    cell: "bg-[#c8f542] text-[#0a0a0a] font-semibold border-[#c8f542]",
    label: "Full",
    swatch: "bg-[#c8f542]",
  },
  partial: {
    cell: "bg-[#171717] text-[#c8f542] font-semibold border-[#c8f542]",
    label: "Partial",
    swatch: "bg-[#171717] border border-[#c8f542]",
  },
  rest: {
    cell: "bg-[#242424] text-white font-medium border-[#3a3a3a]",
    label: "Rest",
    swatch: "bg-[#242424] border border-[#3a3a3a]",
  },
  missed: {
    cell: "bg-[#121212] text-[#5c5c5c] font-normal border-[#1f1f1f]",
    label: "Missed",
    swatch: "bg-[#121212] border border-[#2a2a2a]",
  },
  pending: {
    cell: "bg-[#171717] text-white font-semibold border-dashed border-[#c8f542]/70",
    label: "Today",
    swatch: "bg-[#171717] border border-dashed border-[#c8f542]/70",
  },
  future: {
    cell: "bg-[#0f0f0f] text-[#454545] font-normal border-[#1a1a1a]",
    label: "Inactive",
    swatch: "bg-[#0f0f0f] border border-[#1f1f1f]",
  },
};

export default function CalendarPage() {
  const {
    todayKey,
    settings,
    days,
    streaks,
    addExercise,
    toggleRestDay,
    setPainStatus,
    updateDayNotes,
  } = useWorkout();

  const todayDate = useMemo(() => {
    const [y, m] = todayKey.split("-").map(Number);
    return { year: y, month: m - 1 };
  }, [todayKey]);

  const [viewYear, setViewYear] = useState(todayDate.year);
  const [viewMonth, setViewMonth] = useState(todayDate.month);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  const cells = useMemo(
    () => getMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const monthStats = useMemo(() => {
    let full = 0;
    let partial = 0;
    let rest = 0;
    let missed = 0;
    for (const key of cells) {
      if (!key) continue;
      const st = getDayStatus(key, days, settings, todayKey);
      if (st === "full") full++;
      else if (st === "partial") partial++;
      else if (st === "rest") rest++;
      else if (st === "missed") missed++;
    }
    return { full, partial, rest, missed };
  }, [cells, days, settings, todayKey]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const openDay = (dateKey: string) => {
    setSelectedDay(dateKey);
    setNoteDraft(days[dateKey]?.notes ?? "");
  };

  const selectedRecord = selectedDay ? days[selectedDay] : undefined;
  const selectedStatus = selectedDay
    ? getDayStatus(selectedDay, days, settings, todayKey)
    : "future";
  const selectedTargets = selectedDay
    ? getEffectiveTargets(selectedDay, days, settings)
    : null;
  const selectedRest = selectedDay
    ? isPlannedRestDay(selectedDay, days, settings)
    : false;
  const selectedCounts = selectedRecord?.counts ?? {
    pushups: 0,
    situps: 0,
    squats: 0,
    run: 0,
  };
  const selectedPct = selectedTargets
    ? getOverallCompletionPct(selectedCounts, selectedTargets)
    : 0;

  return (
    <SiteShell>
      <div className="space-y-6 md:space-y-8">
        {/* Heading */}
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#8f8f8f]">
            Consistency Log
          </p>
          <h1 className="font-display text-[56px] sm:text-[68px] leading-[0.88] text-white mt-1">
            CALENDAR
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Month Grid */}
          <section className="lg:col-span-8 rounded-[28px] bg-[#171717] border border-[#262626] p-5 md:p-7">
            <div className="flex items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="font-display text-[34px] leading-none text-white">
                  {formatMonthYear(viewYear, viewMonth).toUpperCase()}
                </h2>
                <p className="text-xs text-[#8f8f8f] mt-1 tabular-nums">
                  {monthStats.full} full · {monthStats.partial} partial ·{" "}
                  {monthStats.rest} rest · {monthStats.missed} missed
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={prevMonth}
                  aria-label="Previous month"
                  className="w-10 h-10 rounded-full bg-[#242424] border border-[#303030] hover:border-[#c8f542] text-white flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={nextMonth}
                  aria-label="Next month"
                  className="w-10 h-10 rounded-full bg-[#242424] border border-[#303030] hover:border-[#c8f542] text-white flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Weekdays */}
            <div className="grid grid-cols-7 gap-2 mb-2">
              {WEEKDAY_LABELS.map((w, i) => (
                <div
                  key={i}
                  className="text-center text-[11px] font-semibold uppercase text-[#8f8f8f] py-1"
                >
                  {w}
                </div>
              ))}
            </div>

            {/* Days */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {cells.map((dateKey, idx) => {
                if (!dateKey) return <div key={`blank-${idx}`} className="aspect-square" />;
                const status = getDayStatus(dateKey, days, settings, todayKey);
                const isToday = dateKey === todayKey;
                const style = STATUS_STYLE[status];

                return (
                  <button
                    key={dateKey}
                    type="button"
                    onClick={() => openDay(dateKey)}
                    aria-label={`${formatFullDate(dateKey)}, ${style.label}`}
                    className={`relative aspect-square min-h-[38px] rounded-2xl border text-xs sm:text-sm tabular-nums flex items-center justify-center transition-transform active:scale-95 hover:opacity-90 ${style.cell} ${
                      isToday ? "ring-2 ring-white ring-offset-2 ring-offset-[#171717]" : ""
                    }`}
                  >
                    {getDayNumber(dateKey)}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="mt-6 pt-5 border-t border-[#262626] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#8f8f8f]">
              {(["full", "partial", "rest", "missed"] as DayStatus[]).map((st) => (
                <span key={st} className="inline-flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-sm ${STATUS_STYLE[st].swatch}`} />
                  {STATUS_STYLE[st].label}
                </span>
              ))}
            </div>
          </section>

          {/* Right Column: Streaks Summary */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-[28px] bg-[#c8f542] text-[#0a0a0a] p-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0a0a0a]/70">
                  Current Streak
                </span>
                <Flame className="w-5 h-5 text-[#0a0a0a]" />
              </div>
              <div className="font-display text-[72px] leading-[0.86] mt-2 tabular-nums">
                {streaks.current}
              </div>
              <p className="text-xs font-medium text-[#0a0a0a]/75 mt-1">
                {streaks.current === 1 ? "day running" : "days running"}
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
              <div className="rounded-[24px] bg-[#171717] border border-[#262626] p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8f8f8f]">
                  Best Streak
                </p>
                <div className="font-display text-[52px] leading-[0.88] text-white mt-2 tabular-nums">
                  {streaks.best}
                </div>
                <p className="text-xs text-[#8f8f8f] mt-1">
                  {streaks.best === 1 ? "day" : "days"}
                </p>
              </div>

              <div className="rounded-[24px] bg-[#171717] border border-[#262626] p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8f8f8f]">
                  Total Completed
                </p>
                <div className="font-display text-[52px] leading-[0.88] text-white mt-2 tabular-nums">
                  {streaks.totalCompletedDays}
                </div>
                <p className="text-xs text-[#8f8f8f] mt-1 tabular-nums">
                  {streaks.totalRestDays} planned rest{" "}
                  {streaks.totalRestDays === 1 ? "day" : "days"}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Day Detail Modal */}
      {selectedDay && selectedTargets && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-black/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Day details"
          onClick={() => setSelectedDay(null)}
        >
          <div
            className="w-full max-w-[480px] max-h-[88dvh] overflow-y-auto rounded-t-[28px] md:rounded-[28px] bg-[#171717] border border-[#2a2a2a] p-6 pb-safe md:pb-6 animate-sheet-up space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide border ${STATUS_STYLE[selectedStatus].cell}`}
                  >
                    {STATUS_STYLE[selectedStatus].label}
                  </span>
                  <span className="text-xs font-medium text-[#8f8f8f] tabular-nums">
                    {selectedPct}%
                  </span>
                </div>
                <h3 className="font-display text-[30px] leading-tight text-white mt-1.5">
                  {formatFullDate(selectedDay)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                aria-label="Close"
                className="w-9 h-9 rounded-full bg-[#242424] text-[#8f8f8f] hover:text-white flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {EXERCISES.map((ex) => {
                const val = selectedCounts[ex.id];
                const tgt = selectedTargets[ex.id];
                const done = val >= tgt;
                return (
                  <div
                    key={ex.id}
                    className={`rounded-2xl p-3.5 border ${
                      done
                        ? "bg-[#1c1f14] border-[#c8f542]/60"
                        : "bg-[#0f0f0f] border-[#262626]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs text-[#8f8f8f]">{ex.label}</span>
                      {done && <Check className="w-3.5 h-3.5 text-[#c8f542] stroke-[3]" />}
                    </div>
                    <div className="mt-1 text-lg font-semibold text-white tabular-nums">
                      {formatCount(ex.id, val)}
                      <span className="text-xs font-normal text-[#8f8f8f]">
                        {" "}
                        / {formatCount(ex.id, tgt)} {ex.unit}
                      </span>
                    </div>
                    {selectedDay <= todayKey && (
                      <button
                        type="button"
                        onClick={() =>
                          addExercise(ex.id, ex.id === "run" ? 1 : 5, selectedDay)
                        }
                        className="mt-2.5 w-full min-h-[34px] rounded-full bg-[#242424] hover:bg-[#c8f542] hover:text-[#0a0a0a] text-[11px] font-semibold text-white transition-colors"
                      >
                        +{ex.id === "run" ? "1 km" : "5"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => toggleRestDay(selectedDay)}
                className={`min-h-[42px] rounded-full text-xs font-semibold border transition-colors ${
                  selectedRest
                    ? "bg-white text-[#0a0a0a] border-white"
                    : "bg-[#242424] border-[#303030] text-white"
                }`}
              >
                {selectedRest ? "Rest on" : "Set rest"}
              </button>
              <button
                type="button"
                onClick={() => setPainStatus("none", selectedDay)}
                className={`min-h-[42px] rounded-full text-xs font-semibold border transition-colors ${
                  selectedRecord?.painStatus === "none"
                    ? "bg-[#c8f542] text-[#0a0a0a] border-[#c8f542]"
                    : "bg-[#242424] border-[#303030] text-white"
                }`}
              >
                No pain
              </button>
              <button
                type="button"
                onClick={() => setPainStatus("pain", selectedDay)}
                className={`min-h-[42px] rounded-full text-xs font-semibold border transition-colors ${
                  selectedRecord?.painStatus === "pain"
                    ? "bg-white text-[#0a0a0a] border-white"
                    : "bg-transparent border-[#363636] text-[#8f8f8f]"
                }`}
              >
                Pain
              </button>
            </div>

            <div>
              <label
                htmlFor="day-notes"
                className="block text-xs font-medium text-[#8f8f8f] mb-1.5"
              >
                Notes
              </label>
              <textarea
                id="day-notes"
                rows={2}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                onBlur={() => updateDayNotes(noteDraft, selectedDay)}
                placeholder="Session notes..."
                className="w-full rounded-2xl bg-[#0a0a0a] border border-[#2a2a2a] focus:border-[#c8f542] outline-none p-3 text-xs text-white placeholder:text-[#5c5c5c] resize-none"
              />
            </div>

            <button
              type="button"
              onClick={async () => {
                await updateDayNotes(noteDraft, selectedDay);
                setSelectedDay(null);
              }}
              className="w-full min-h-[46px] rounded-full bg-[#c8f542] hover:bg-[#d4f862] text-[#0a0a0a] font-semibold text-sm transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </SiteShell>
  );
}
