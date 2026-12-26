"use client";

import React, { useState } from "react";
import { Check, Plus, SlidersHorizontal, X } from "lucide-react";
import type { ExerciseMeta } from "@/lib/constants";
import { formatCount } from "@/lib/constants";
import { getExerciseProgress } from "@/lib/metrics";
import { ProgressRing } from "./ProgressRing";

interface ExerciseCardProps {
  meta: ExerciseMeta;
  value: number;
  target: number;
  onAdd: (delta: number) => void;
  onSetExact: (value: number) => void;
}

export function ExerciseCard({
  meta,
  value,
  target,
  onAdd,
  onSetExact,
}: ExerciseCardProps) {
  const [customOpen, setCustomOpen] = useState(false);
  const [customInput, setCustomInput] = useState("");
  const [mode, setMode] = useState<"add" | "set">("add");

  const progress = getExerciseProgress(value, target);
  const pct = Math.round(progress * 100);
  const isDone = value >= target;
  const remaining = Math.max(0, meta.id === "run" ? Math.round((target - value) * 100) / 100 : target - value);

  const openCustom = () => {
    setMode("add");
    setCustomInput("");
    setCustomOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(customInput);
    if (!Number.isFinite(num) || num < 0) return;
    if (mode === "add") {
      if (num > 0) onAdd(Math.min(num, meta.maxSingleInput));
    } else {
      onSetExact(Math.min(num, meta.maxSingleInput * 5));
    }
    setCustomOpen(false);
  };

  return (
    <>
      <section
        className={`card-surface rounded-2xl p-3.5 transition-all ${
          isDone ? "border-yellow-400/50 bg-[#151519]" : ""
        }`}
        aria-label={`${meta.label} progress`}
      >
        <div className="flex items-center gap-3">
          <ProgressRing
            progress={progress}
            size={84}
            strokeWidth={8}
            startColor={meta.accentHex}
            endColor={meta.accentEndHex}
            idSuffix={meta.id}
          >
            {isDone ? (
              <div className="flex flex-col items-center">
                <Check className="w-6 h-6 text-yellow-400 stroke-[3]" />
                <span className="text-[10px] font-black text-yellow-300 leading-none mt-0.5 tabular-nums">
                  {pct}%
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center leading-tight">
                <span className="text-lg font-black text-white tabular-nums">
                  {formatCount(meta.id, value)}
                </span>
                <span className="text-[10px] font-bold text-zinc-400 tabular-nums">
                  {pct}%
                </span>
              </div>
            )}
          </ProgressRing>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-black text-white tracking-tight truncate">
                {meta.label}
              </h2>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wide ${
                  isDone
                    ? "bg-yellow-400 text-zinc-950"
                    : "bg-[#20202a] text-zinc-300"
                }`}
              >
                {isDone ? "Done" : `${formatCount(meta.id, remaining)} left`}
              </span>
            </div>

            <p className="text-xs font-semibold text-zinc-400 mt-0.5 tabular-nums">
              <span className="text-zinc-100 font-extrabold">
                {formatCount(meta.id, value)}
              </span>{" "}
              / {formatCount(meta.id, target)} {meta.unit}
            </p>

            {/* Quick-add buttons row — big thumb-friendly hit areas */}
            <div className="mt-2.5 grid grid-cols-4 gap-1.5">
              {meta.quickAdds.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => onAdd(amount)}
                  className="min-h-[44px] rounded-xl bg-[#20202a] hover:bg-[#2a2a37] border border-[#30303f] text-yellow-300 font-black text-xs tabular-nums flex items-center justify-center active:scale-95 transition-transform"
                  aria-label={`Add ${amount} ${meta.unit} to ${meta.label}`}
                >
                  +{amount}
                </button>
              ))}
              <button
                type="button"
                onClick={openCustom}
                className="min-h-[44px] rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-300 font-extrabold text-[11px] flex items-center justify-center gap-0.5 active:scale-95 transition-transform"
                aria-label={`Custom ${meta.label} entry`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="hidden xs:inline">Edit</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Sheet for Custom Value */}
      {customOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`Custom ${meta.label}`}
          onClick={() => setCustomOpen(false)}
        >
          <div
            className="w-full max-w-[460px] rounded-t-3xl bg-[#15151b] border-t border-x border-[#2f2f3e] p-5 pb-safe animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-black text-white">{meta.label}</h3>
                <p className="text-xs text-zinc-400 tabular-nums">
                  Current: {formatCount(meta.id, value)} / {formatCount(meta.id, target)} {meta.unit}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCustomOpen(false)}
                aria-label="Close"
                className="w-9 h-9 rounded-full bg-zinc-800 text-zinc-300 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0e0e12] border border-[#272732] mb-4">
              <button
                type="button"
                onClick={() => setMode("add")}
                className={`min-h-[40px] rounded-lg text-xs font-extrabold transition-colors ${
                  mode === "add"
                    ? "bg-yellow-400 text-zinc-950"
                    : "text-zinc-400"
                }`}
              >
                + Add amount
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("set");
                  setCustomInput(formatCount(meta.id, value));
                }}
                className={`min-h-[40px] rounded-lg text-xs font-extrabold transition-colors ${
                  mode === "set"
                    ? "bg-red-500 text-white"
                    : "text-zinc-400"
                }`}
              >
                Set exact total
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode={meta.id === "run" ? "decimal" : "numeric"}
                  step={meta.step}
                  min={0}
                  max={meta.maxSingleInput * 5}
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  placeholder={meta.id === "run" ? "e.g. 2.5" : "e.g. 15"}
                  autoFocus
                  className="flex-1 min-h-[52px] rounded-2xl bg-[#0b0b0d] border border-[#343445] focus:border-yellow-400 outline-none px-4 text-xl font-black text-white tabular-nums"
                />
                <span className="text-sm font-bold text-zinc-400 w-10 text-center">
                  {meta.unit}
                </span>
              </div>

              {/* Extra handy presets inside sheet */}
              <div className="grid grid-cols-4 gap-1.5">
                {(meta.id === "run" ? [0.25, 0.5, 3, 5] : [1, 15, 20, 50]).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCustomInput(String(n))}
                    className="min-h-[40px] rounded-xl bg-[#20202a] text-xs font-bold text-zinc-200 border border-[#2f2f3d] active:scale-95 tabular-nums"
                  >
                    {n} {meta.id === "run" ? "km" : ""}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                className="w-full min-h-[50px] rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-zinc-950 font-black text-sm flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                {mode === "add" ? `Add ${meta.unit}` : "Save total"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
