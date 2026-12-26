"use client";

import React, { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { formatCount } from "@/lib/constants";
import type { ExerciseId } from "@/lib/types";
import { getExerciseProgress } from "@/lib/metrics";
import { AnimatedNumber } from "./AnimatedNumber";
import { LimeProgressRing } from "./LimeProgressRing";

interface TodayExerciseCardProps {
  id: ExerciseId;
  label: string;
  unit: string;
  quickAdds: [number, number];
  step: number;
  maxSingleInput: number;
  value: number;
  target: number;
  onAdd: (delta: number) => void;
  onSetExact: (value: number) => void;
}

export function TodayExerciseCard({
  id,
  label,
  unit,
  quickAdds,
  step,
  maxSingleInput,
  value,
  target,
  onAdd,
  onSetExact,
}: TodayExerciseCardProps) {
  const [customOpen, setCustomOpen] = useState(false);
  const [customInput, setCustomInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [mode, setMode] = useState<"add" | "set">("add");

  const progress = getExerciseProgress(value, target);
  const pct = Math.round(progress * 100);
  const isDone = value >= target;
  const remaining = Math.max(
    0,
    id === "run" ? Math.round((target - value) * 100) / 100 : target - value
  );

  const maxAdd = id === "run" ? Math.min(maxSingleInput, 50) : Math.min(maxSingleInput, 500);
  const maxTotal = id === "run" ? 200 : 2000;

  const openCustom = () => {
    setMode("add");
    setCustomInput("");
    setInputError(null);
    setCustomOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customInput.trim();
    if (!trimmed) {
      setInputError("Enter a number.");
      return;
    }
    const num = Number(trimmed);
    if (!Number.isFinite(num)) {
      setInputError("Enter a valid number.");
      return;
    }
    if (num < 0) {
      setInputError("Negative values are not allowed.");
      return;
    }
    if (mode === "add") {
      if (num === 0) {
        setInputError("Enter a value greater than 0.");
        return;
      }
      if (num > maxAdd) {
        setInputError(`Max ${maxAdd} ${unit} per entry.`);
        return;
      }
      onAdd(num);
    } else {
      if (num > maxTotal) {
        setInputError(`Max ${maxTotal} ${unit} total.`);
        return;
      }
      onSetExact(num);
    }
    setCustomOpen(false);
    setInputError(null);
  };

  return (
    <>
      <article
        className={`rounded-[24px] bg-[#171717] border p-5 flex flex-col justify-between gap-5 transition-colors ${
          isDone ? "border-[#c8f542]/70" : "border-[#262626]"
        }`}
        aria-label={`${label} progress`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-[32px] leading-[0.95] text-white uppercase">
              {label}
            </h2>
            <p className="mt-1.5 text-xs text-[#8f8f8f] tabular-nums">
              {isDone
                ? "Target reached"
                : `${formatCount(id, remaining)} ${unit} remaining`}
            </p>
          </div>
          {isDone && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#c8f542] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#0a0a0a] shrink-0">
              <Check className="w-3 h-3 stroke-[3]" />
              Done
            </span>
          )}
        </div>

        <div className="flex flex-row items-center gap-4 lg:flex-col lg:items-center lg:gap-4 lg:py-2">
          <LimeProgressRing progress={progress} size={96} strokeWidth={9}>
            <span className="font-display text-[30px] leading-none text-white tabular-nums">
              <AnimatedNumber value={pct} />%
            </span>
          </LimeProgressRing>

          <div className="lg:text-center tabular-nums">
            <div className="text-[28px] lg:text-[30px] font-semibold text-white leading-none">
              <AnimatedNumber value={value} decimals={id === "run" ? 2 : 0} />
              <span className="text-[#8f8f8f] font-normal text-lg">
                {" "}
                / {formatCount(id, target)}
              </span>
            </div>
            <div className="text-xs text-[#8f8f8f] mt-1">{unit}</div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {quickAdds.map((amount) => (
            <button
              key={amount}
              type="button"
              onClick={() => onAdd(amount)}
              className="min-h-[44px] rounded-full bg-[#242424] hover:bg-[#c8f542] hover:text-[#0a0a0a] border border-[#303030] hover:border-[#c8f542] text-white text-sm font-semibold tabular-nums flex items-center justify-center transition-all"
              aria-label={`Add ${amount} ${unit} to ${label}`}
            >
              +{amount}
            </button>
          ))}
          <button
            type="button"
            onClick={openCustom}
            className="min-h-[44px] rounded-full bg-transparent hover:bg-[#242424] border border-[#363636] hover:border-[#c8f542]/70 text-[#c8f542] text-xs font-semibold flex items-center justify-center transition-all"
            aria-label={`Custom ${label} amount`}
          >
            Custom
          </button>
        </div>
      </article>

      {customOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-black/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`Custom ${label}`}
          onClick={() => setCustomOpen(false)}
        >
          <div
            className="w-full max-w-[440px] rounded-t-[28px] md:rounded-[28px] bg-[#171717] border border-[#2a2a2a] p-6 pb-safe md:pb-6 animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 mb-5">
              <div>
                <h3 className="font-display text-[32px] leading-none text-white">
                  {label}
                </h3>
                <p className="text-xs text-[#8f8f8f] mt-1 tabular-nums">
                  Logged today: {formatCount(id, value)} / {formatCount(id, target)} {unit}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCustomOpen(false)}
                aria-label="Close"
                className="w-9 h-9 rounded-full bg-[#242424] text-[#8f8f8f] hover:text-white flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#0a0a0a] border border-[#262626] mb-5">
              <button
                type="button"
                onClick={() => {
                  setMode("add");
                  setInputError(null);
                }}
                className={`min-h-[38px] rounded-full text-xs font-semibold transition-colors ${
                  mode === "add"
                    ? "bg-[#c8f542] text-[#0a0a0a]"
                    : "text-[#8f8f8f] hover:text-white"
                }`}
              >
                Add amount
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("set");
                  setCustomInput(formatCount(id, value));
                  setInputError(null);
                }}
                className={`min-h-[38px] rounded-full text-xs font-semibold transition-colors ${
                  mode === "set"
                    ? "bg-[#c8f542] text-[#0a0a0a]"
                    : "text-[#8f8f8f] hover:text-white"
                }`}
              >
                Set total
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    inputMode={id === "run" ? "decimal" : "numeric"}
                    step={step}
                    value={customInput}
                    onChange={(e) => {
                      setCustomInput(e.target.value);
                      if (inputError) setInputError(null);
                    }}
                    placeholder={id === "run" ? "2.5" : "20"}
                    autoFocus
                    aria-invalid={Boolean(inputError)}
                    className={`flex-1 min-h-[54px] rounded-2xl bg-[#0a0a0a] border px-4 text-xl font-semibold text-white tabular-nums transition-colors ${
                      inputError
                        ? "border-white"
                        : "border-[#303030] focus:border-[#c8f542]"
                    }`}
                  />
                  <span className="text-sm font-medium text-[#8f8f8f] w-11 text-center">
                    {unit}
                  </span>
                </div>
                {inputError && (
                  <p role="alert" className="text-xs text-[#c8f542] pl-1">
                    {inputError}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2">
                {(id === "run" ? [0.5, 1, 2, 5] : [10, 20, 25, 50]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setCustomInput(String(preset));
                      setInputError(null);
                    }}
                    className="min-h-[38px] rounded-full bg-[#242424] hover:bg-[#303030] text-xs font-semibold text-white tabular-nums transition-colors"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-full bg-[#c8f542] hover:bg-[#d4f862] text-[#0a0a0a] font-semibold text-sm flex items-center justify-center gap-1.5 transition-all"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                {mode === "add" ? `Add ${unit}` : "Save total"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
