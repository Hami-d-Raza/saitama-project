"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SiteShell } from "@/components/SiteShell";
import { useWorkout } from "@/context/WorkoutContext";
import { formatRunValue } from "@/lib/constants";
import { buildMonthlySeries, buildWeeklySeries } from "@/lib/metrics";

type RangeMode = "weekly" | "monthly";
type MetricMode = "totalReps" | "run" | "completionPct";

const METRIC_META: Record<MetricMode, { label: string; unit: string }> = {
  totalReps: { label: "Reps", unit: "reps" },
  run: { label: "Run", unit: "km" },
  completionPct: { label: "Goal %", unit: "%" },
};

export default function StatsPage() {
  const { days, settings, todayKey, lifetime, personalRecords } = useWorkout();
  const [range, setRange] = useState<RangeMode>("weekly");
  const [metric, setMetric] = useState<MetricMode>("totalReps");

  const series = useMemo(
    () =>
      range === "weekly"
        ? buildWeeklySeries(days, settings, todayKey)
        : buildMonthlySeries(days, settings, todayKey),
    [range, days, settings, todayKey]
  );

  const rangeTotals = useMemo(() => {
    const reps = series.reduce((acc, p) => acc + p.totalReps, 0);
    const km = Math.round(series.reduce((acc, p) => acc + p.run, 0) * 100) / 100;
    const avgPct =
      series.length > 0
        ? Math.round(
            series.reduce((acc, p) => acc + p.completionPct, 0) / series.length
          )
        : 0;
    return { reps, km, avgPct };
  }, [series]);

  const metricInfo = METRIC_META[metric];

  return (
    <SiteShell>
      <div className="space-y-6 md:space-y-8">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#8f8f8f]">
            Progress History
          </p>
          <h1 className="font-display text-[56px] sm:text-[68px] leading-[0.88] text-white mt-1">
            STATS
          </h1>
        </div>

        {/* Chart Card */}
        <section className="rounded-[28px] bg-[#171717] border border-[#262626] p-5 md:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex p-1 rounded-full bg-[#0a0a0a] border border-[#262626]">
                <button
                  type="button"
                  onClick={() => setRange("weekly")}
                  className={`min-h-[36px] px-4 rounded-full text-xs font-semibold transition-colors ${
                    range === "weekly"
                      ? "bg-[#c8f542] text-[#0a0a0a]"
                      : "text-[#8f8f8f] hover:text-white"
                  }`}
                >
                  7 days
                </button>
                <button
                  type="button"
                  onClick={() => setRange("monthly")}
                  className={`min-h-[36px] px-4 rounded-full text-xs font-semibold transition-colors ${
                    range === "monthly"
                      ? "bg-[#c8f542] text-[#0a0a0a]"
                      : "text-[#8f8f8f] hover:text-white"
                  }`}
                >
                  30 days
                </button>
              </div>

              <div className="inline-flex p-1 rounded-full bg-[#0a0a0a] border border-[#262626]">
                {(["totalReps", "run", "completionPct"] as MetricMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMetric(m)}
                    className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold transition-colors ${
                      metric === m
                        ? "bg-[#242424] text-white"
                        : "text-[#8f8f8f] hover:text-white"
                    }`}
                  >
                    {METRIC_META[m].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:text-right tabular-nums">
              <div className="font-display text-[42px] leading-none text-[#c8f542]">
                {metric === "totalReps"
                  ? rangeTotals.reps.toLocaleString()
                  : metric === "run"
                  ? `${formatRunValue(rangeTotals.km)} KM`
                  : `${rangeTotals.avgPct}%`}
              </div>
              <div className="text-[11px] text-[#8f8f8f] mt-1">
                {metric === "completionPct"
                  ? "Daily average"
                  : range === "weekly"
                  ? "Last 7 days"
                  : "Last 30 days"}
              </div>
            </div>
          </div>

          <div className="h-64 md:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={series}
                margin={{ top: 10, right: 8, left: -20, bottom: 0 }}
              >
                <CartesianGrid stroke="#242424" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#8f8f8f", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  interval={range === "monthly" ? 4 : 0}
                />
                <YAxis
                  tick={{ fill: "#8f8f8f", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  domain={metric === "completionPct" ? [0, 100] : [0, "auto"]}
                />
                <Tooltip
                  cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  contentStyle={{
                    backgroundColor: "#0a0a0a",
                    border: "1px solid #303030",
                    borderRadius: "14px",
                    fontSize: "12px",
                    color: "#ffffff",
                  }}
                  formatter={(val) => {
                    const num = Number(val ?? 0);
                    return [
                      metric === "run"
                        ? `${formatRunValue(num)} km`
                        : metric === "completionPct"
                        ? `${num}%`
                        : `${num} reps`,
                      metricInfo.label,
                    ];
                  }}
                  labelFormatter={(_, payload) => {
                    const item = payload?.[0]?.payload as { key?: string } | undefined;
                    return item?.key ?? "";
                  }}
                />
                <Bar dataKey={metric} radius={[8, 8, 2, 2]} maxBarSize={36}>
                  {series.map((pt) => {
                    let fill = "#c8f542";
                    if (pt.status === "rest") fill = "#3a3a3a";
                    else if (pt[metric] === 0) fill = "#242424";
                    else if (pt.status === "partial") fill = "rgba(200,245,66,0.55)";
                    return <Cell key={pt.key} fill={fill} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Totals + Personal Records */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Lifetime Totals */}
          <section className="lg:col-span-6 space-y-4">
            <h2 className="font-display text-[32px] leading-none text-white">
              LIFETIME TOTALS
            </h2>

            <div className="rounded-[24px] bg-[#c8f542] text-[#0a0a0a] p-6 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0a0a0a]/70">
                  Total Reps
                </p>
                <p className="font-display text-[64px] leading-[0.86] mt-1 tabular-nums">
                  {lifetime.totalReps.toLocaleString()}
                </p>
              </div>
              <div className="text-right tabular-nums">
                <p className="text-2xl font-semibold leading-none">
                  {lifetime.completionRate}%
                </p>
                <p className="text-[11px] font-medium text-[#0a0a0a]/75 mt-1">
                  Completion rate
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              {[
                { label: "Push-ups", value: lifetime.pushups.toLocaleString() },
                { label: "Sit-ups", value: lifetime.situps.toLocaleString() },
                { label: "Squats", value: lifetime.squats.toLocaleString() },
                { label: "Run distance", value: `${formatRunValue(lifetime.run)} km` },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-[24px] bg-[#171717] border border-[#262626] p-5"
                >
                  <p className="text-xs text-[#8f8f8f]">{item.label}</p>
                  <p className="font-display text-[38px] leading-none text-white mt-2 tabular-nums">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Personal Records */}
          <section className="lg:col-span-6 space-y-4">
            <h2 className="font-display text-[32px] leading-none text-white">
              PERSONAL RECORDS
            </h2>

            <div className="rounded-[28px] bg-[#171717] border border-[#262626] divide-y divide-[#262626] overflow-hidden">
              {[
                {
                  label: "Best day — Push-ups",
                  value: `${personalRecords.pushups.value}`,
                  sub: personalRecords.pushups.date ?? "Not logged yet",
                },
                {
                  label: "Best day — Sit-ups",
                  value: `${personalRecords.situps.value}`,
                  sub: personalRecords.situps.date ?? "Not logged yet",
                },
                {
                  label: "Best day — Squats",
                  value: `${personalRecords.squats.value}`,
                  sub: personalRecords.squats.date ?? "Not logged yet",
                },
                {
                  label: "Longest run — 1 day",
                  value: `${formatRunValue(personalRecords.run.value)} km`,
                  sub: personalRecords.run.date ?? "Not logged yet",
                },
                {
                  label: "Best streak",
                  value: `${personalRecords.bestStreak} ${
                    personalRecords.bestStreak === 1 ? "day" : "days"
                  }`,
                  sub: `${lifetime.daysCompleted} completed days total`,
                },
                {
                  label: "Best week — Reps",
                  value: `${personalRecords.bestWeekReps.value.toLocaleString()}`,
                  sub: `${formatRunValue(personalRecords.bestWeekKm.value)} km best week run`,
                },
              ].map((pr) => (
                <div
                  key={pr.label}
                  className="flex items-center justify-between gap-4 px-5 py-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {pr.label}
                    </p>
                    <p className="text-xs text-[#8f8f8f] mt-0.5 tabular-nums">
                      {pr.sub}
                    </p>
                  </div>
                  <span className="font-display text-[32px] leading-none text-[#c8f542] tabular-nums shrink-0">
                    {pr.value}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </SiteShell>
  );
}
