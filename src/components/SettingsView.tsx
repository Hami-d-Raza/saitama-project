"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Download,
  RotateCcw,
  Share,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { SiteShell } from "@/components/SiteShell";
import { useWorkout } from "@/context/WorkoutContext";
import {
  LEVEL_PRESETS,
  PAIN_FREE_DAYS_FOR_LEVEL_UP,
  WEEKDAY_NAMES,
  getLevelPreset,
} from "@/lib/constants";
import { validateImportJson } from "@/lib/db";
import { detectPlatform, isStandaloneMode } from "@/lib/pwa";
import type { ExportPayload } from "@/lib/types";

export function SettingsView() {
  const {
    settings,
    activeTargets,
    streaks,
    days,
    installPromptEvent,
    promptInstall,
    setLevel,
    saveCustomTargets,
    resetToPresetTargets,
    toggleWeeklyRestDay,
    toggleSound,
    toggleVoice,
    toggleHaptics,
    exportJson,
    importJson,
    wipeAllData,
    showToast,
  } = useWorkout();

  const [pushInput, setPushInput] = useState(String(activeTargets.pushups));
  const [sitInput, setSitInput] = useState(String(activeTargets.situps));
  const [squatInput, setSquatInput] = useState(String(activeTargets.squats));
  const [runInput, setRunInput] = useState(String(activeTargets.run));
  const [standalone, setStandalone] = useState(false);
  const [platform, setPlatform] = useState<"ios" | "android" | "desktop">("desktop");
  const [guideTab, setGuideTab] = useState<"android" | "ios">("android");

  const [pendingImport, setPendingImport] = useState<ExportPayload | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setPushInput(String(activeTargets.pushups));
    setSitInput(String(activeTargets.situps));
    setSquatInput(String(activeTargets.squats));
    setRunInput(String(activeTargets.run));
  }, [activeTargets]);

  useEffect(() => {
    setStandalone(isStandaloneMode());
    const p = detectPlatform();
    setPlatform(p);
    if (p === "ios") setGuideTab("ios");
  }, []);

  const currentPreset = getLevelPreset(settings.level);

  const handleSaveTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseInt(pushInput, 10);
    const s = parseInt(sitInput, 10);
    const q = parseInt(squatInput, 10);
    const r = parseFloat(runInput);
    if (
      !Number.isFinite(p) ||
      p < 1 ||
      p > 1000 ||
      !Number.isFinite(s) ||
      s < 1 ||
      s > 1000 ||
      !Number.isFinite(q) ||
      q < 1 ||
      q > 1000 ||
      !Number.isFinite(r) ||
      r < 0.1 ||
      r > 100
    ) {
      showToast("Enter valid targets");
      return;
    }
    await saveCustomTargets({ pushups: p, situps: s, squats: q, run: r });
  };

  const handleExport = async () => {
    const payload = await exportJson();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `saitama-project-backup-${payload.exportedAt.slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported ${payload.days.length} days`);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setPendingImport(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = validateImportJson(text);
      if (!result.valid || !result.payload) {
        setImportError(result.error ?? "Invalid backup file.");
      } else {
        setPendingImport(result.payload);
      }
    } catch {
      setImportError("Could not read selected file.");
    } finally {
      e.target.value = "";
    }
  };

  const feedbackToggles = [
    { label: "Sound", value: settings.soundEnabled, onToggle: toggleSound },
    { label: "Voice", value: settings.voiceEnabled, onToggle: toggleVoice },
    { label: "Vibration", value: settings.hapticsEnabled, onToggle: toggleHaptics },
  ];

  return (
    <SiteShell>
      <div className="space-y-6 md:space-y-8">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#8f8f8f]">
            Preferences & Data
          </p>
          <h1 className="font-display text-[56px] sm:text-[68px] leading-[0.88] text-white mt-1">
            SETTINGS
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-5">
            {/* Daily Targets */}
            <section className="rounded-[28px] bg-[#171717] border border-[#262626] p-5 md:p-7 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-[32px] leading-none text-white">
                    DAILY TARGETS
                  </h2>
                  <p className="text-xs text-[#8f8f8f] mt-1.5">
                    Default starts at 20 / 20 / 20 / 2 km. Changing targets does
                    not alter past days.
                  </p>
                </div>
                {settings.customTargets && (
                  <button
                    type="button"
                    onClick={resetToPresetTargets}
                    className="min-h-[38px] px-4 rounded-full bg-[#242424] border border-[#303030] hover:border-[#c8f542] text-xs font-semibold text-[#c8f542] inline-flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveTargets} className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <label className="block">
                    <span className="text-[11px] font-medium text-[#8f8f8f]">
                      Push-ups
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={1000}
                      value={pushInput}
                      onChange={(e) => setPushInput(e.target.value)}
                      className="mt-1.5 w-full min-h-[48px] rounded-2xl bg-[#0a0a0a] border border-[#2e2e2e] focus:border-[#c8f542] outline-none px-3.5 text-base font-semibold text-white tabular-nums"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-medium text-[#8f8f8f]">
                      Sit-ups
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={1000}
                      value={sitInput}
                      onChange={(e) => setSitInput(e.target.value)}
                      className="mt-1.5 w-full min-h-[48px] rounded-2xl bg-[#0a0a0a] border border-[#2e2e2e] focus:border-[#c8f542] outline-none px-3.5 text-base font-semibold text-white tabular-nums"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-medium text-[#8f8f8f]">
                      Squats
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={1000}
                      value={squatInput}
                      onChange={(e) => setSquatInput(e.target.value)}
                      className="mt-1.5 w-full min-h-[48px] rounded-2xl bg-[#0a0a0a] border border-[#2e2e2e] focus:border-[#c8f542] outline-none px-3.5 text-base font-semibold text-white tabular-nums"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-medium text-[#8f8f8f]">
                      Run (km)
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      min={0.1}
                      max={100}
                      value={runInput}
                      onChange={(e) => setRunInput(e.target.value)}
                      className="mt-1.5 w-full min-h-[48px] rounded-2xl bg-[#0a0a0a] border border-[#2e2e2e] focus:border-[#c8f542] outline-none px-3.5 text-base font-semibold text-white tabular-nums"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  className="min-h-[46px] px-7 rounded-full bg-[#c8f542] hover:bg-[#d4f862] text-[#0a0a0a] text-sm font-semibold transition-all"
                >
                  Save targets
                </button>
              </form>
            </section>

            {/* 3 Levels in One Row */}
            <section className="rounded-[28px] bg-[#171717] border border-[#262626] p-5 md:p-7 space-y-4">
              <div>
                <h2 className="font-display text-[32px] leading-none text-white">
                  LEVELS
                </h2>
                <p className="text-xs text-[#8f8f8f] mt-1.5 tabular-nums">
                  Current: {currentPreset.name} ·{" "}
                  {Math.min(streaks.painFreeStreak, PAIN_FREE_DAYS_FOR_LEVEL_UP)}/
                  {PAIN_FREE_DAYS_FOR_LEVEL_UP} pain-free days
                </p>
              </div>

              <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
                {LEVEL_PRESETS.map((preset) => {
                  const active = preset.level === settings.level;
                  return (
                    <button
                      key={preset.level}
                      type="button"
                      onClick={() => setLevel(preset.level)}
                      className={`relative min-h-[82px] rounded-2xl px-2 py-3 sm:p-4 border text-left transition-all flex flex-col justify-between ${
                        active
                          ? "bg-[#c8f542] border-[#c8f542] text-[#0a0a0a]"
                          : "bg-[#0f0f0f] border-[#262626] text-white hover:border-[#3d3d3d]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="text-[10.5px] sm:text-sm font-semibold leading-tight tracking-[-0.015em]">
                          {preset.name}
                        </span>
                        {active && (
                          <Check className="w-3.5 h-3.5 stroke-[3] shrink-0 hidden sm:block" />
                        )}
                      </div>
                      <div
                        className={`text-[9.5px] sm:text-xs font-medium tabular-nums mt-2 leading-snug ${
                          active ? "text-[#0a0a0a]/80" : "text-[#8f8f8f]"
                        }`}
                      >
                        {preset.targets.pushups}/{preset.targets.situps}/
                        {preset.targets.squats}/{preset.targets.run} km
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Rest Days + Feedback Toggles */}
            <section className="rounded-[28px] bg-[#171717] border border-[#262626] p-5 md:p-7 space-y-5">
              <div>
                <h2 className="font-display text-[32px] leading-none text-white">
                  REST DAYS
                </h2>
                <p className="text-xs text-[#8f8f8f] mt-1.5">
                  Planned weekly rest days keep your streak intact.
                </p>
              </div>

              <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {WEEKDAY_NAMES.map((dayName, idx) => {
                  const active = settings.weeklyRestDays.includes(idx);
                  return (
                    <button
                      key={dayName}
                      type="button"
                      onClick={() => toggleWeeklyRestDay(idx)}
                      className={`min-h-[44px] rounded-full text-[11px] font-semibold border transition-all ${
                        active
                          ? "bg-[#c8f542] border-[#c8f542] text-[#0a0a0a]"
                          : "bg-[#0f0f0f] border-[#262626] text-[#8f8f8f] hover:text-white hover:border-[#3d3d3d]"
                      }`}
                    >
                      {dayName}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-[#262626] space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8f8f8f]">
                  Feedback
                </h3>
                {feedbackToggles.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    role="switch"
                    aria-checked={item.value}
                    onClick={item.onToggle}
                    className="w-full min-h-[48px] rounded-full bg-[#0f0f0f] border border-[#262626] hover:border-[#3a3a3a] px-5 flex items-center justify-between text-xs font-semibold text-white transition-all"
                  >
                    <span>{item.label}</span>
                    <span
                      className={`rounded-full px-3 py-1 text-[10px] font-semibold uppercase transition-colors ${
                        item.value
                          ? "bg-[#c8f542] text-[#0a0a0a]"
                          : "bg-[#242424] text-[#8f8f8f]"
                      }`}
                    >
                      {item.value ? "On" : "Off"}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-5 space-y-5">
            {/* Export / Import JSON */}
            <section className="rounded-[28px] bg-[#171717] border border-[#262626] p-5 md:p-7 space-y-4">
              <div>
                <h2 className="font-display text-[32px] leading-none text-white">
                  DATA BACKUP
                </h2>
                <p className="text-xs text-[#8f8f8f] mt-1.5 tabular-nums">
                  {Object.keys(days).length} logged{" "}
                  {Object.keys(days).length === 1 ? "day" : "days"} stored in
                  IndexedDB.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleExport}
                  className="min-h-[46px] rounded-full bg-[#c8f542] hover:bg-[#d4f862] text-[#0a0a0a] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all"
                >
                  <Download className="w-4 h-4" />
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[46px] rounded-full bg-[#242424] border border-[#303030] hover:border-[#c8f542] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all"
                >
                  <Upload className="w-4 h-4" />
                  Import JSON
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {importError && (
                <p role="alert" className="text-xs text-white bg-[#242424] border border-[#444] rounded-2xl px-3.5 py-2.5">
                  {importError}
                </p>
              )}

              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="w-full min-h-[42px] rounded-full bg-transparent border border-[#303030] hover:border-white/50 text-[#8f8f8f] hover:text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Reset local data
              </button>
            </section>

            {/* Install App */}
            <section className="rounded-[28px] bg-[#171717] border border-[#262626] p-5 md:p-7 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-[32px] leading-none text-white">
                    INSTALL APP
                  </h2>
                  <p className="text-xs text-[#8f8f8f] mt-1.5">
                    {standalone
                      ? "Already running in standalone mode."
                      : "Optional: add to your home screen for offline access."}
                  </p>
                </div>
                {standalone && (
                  <span className="rounded-full bg-[#c8f542] px-2.5 py-1 text-[10px] font-semibold uppercase text-[#0a0a0a]">
                    Active
                  </span>
                )}
              </div>

              {!standalone && installPromptEvent && (
                <button
                  type="button"
                  onClick={promptInstall}
                  className="w-full min-h-[46px] rounded-full bg-[#c8f542] hover:bg-[#d4f862] text-[#0a0a0a] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all"
                >
                  <Download className="w-4 h-4" />
                  Install Saitama Project
                </button>
              )}

              <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[#0a0a0a] border border-[#262626]">
                <button
                  type="button"
                  onClick={() => setGuideTab("android")}
                  className={`min-h-[36px] rounded-full text-xs font-semibold transition-colors ${
                    guideTab === "android"
                      ? "bg-[#c8f542] text-[#0a0a0a]"
                      : "text-[#8f8f8f] hover:text-white"
                  }`}
                >
                  Android
                </button>
                <button
                  type="button"
                  onClick={() => setGuideTab("ios")}
                  className={`min-h-[36px] rounded-full text-xs font-semibold transition-colors ${
                    guideTab === "ios"
                      ? "bg-[#c8f542] text-[#0a0a0a]"
                      : "text-[#8f8f8f] hover:text-white"
                  }`}
                >
                  iPhone
                </button>
              </div>

              {guideTab === "android" ? (
                <ol className="space-y-1.5 text-xs text-[#8f8f8f] pl-4 list-decimal leading-relaxed">
                  <li>Open in Chrome.</li>
                  <li>Tap the menu button (top right).</li>
                  <li>
                    Select <span className="text-white">Add to Home screen</span>{" "}
                    or <span className="text-white">Install app</span>.
                  </li>
                </ol>
              ) : (
                <ol className="space-y-1.5 text-xs text-[#8f8f8f] pl-4 list-decimal leading-relaxed">
                  <li>Open in Safari.</li>
                  <li>
                    Tap{" "}
                    <span className="text-white inline-flex items-center gap-1">
                      <Share className="w-3 h-3 text-[#c8f542]" /> Share
                    </span>
                    .
                  </li>
                  <li>
                    Tap <span className="text-white">Add to Home Screen</span>.
                  </li>
                </ol>
              )}

              {platform === "desktop" && !standalone && (
                <p className="text-[11px] text-[#5c5c5c]">
                  On desktop Chrome or Edge, use the install icon in the address
                  bar.
                </p>
              )}
            </section>
          </div>
        </div>
      </div>

      {/* Confirmation Modal: Import JSON */}
      {pendingImport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-confirm-title"
          onClick={() => setPendingImport(null)}
        >
          <div
            className="relative w-full max-w-[420px] rounded-[28px] bg-[#171717] border border-[#c8f542]/60 p-6 animate-pop-in space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPendingImport(null)}
              aria-label="Close"
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#242424] text-[#8f8f8f] hover:text-white flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>

            <h3
              id="import-confirm-title"
              className="font-display text-[34px] leading-none text-white"
            >
              CONFIRM IMPORT
            </h3>
            <p className="text-xs text-[#8f8f8f] leading-relaxed">
              Import{" "}
              <span className="text-white font-semibold tabular-nums">
                {pendingImport.days.length} days
              </span>{" "}
              ({getLevelPreset(pendingImport.settings.level).name}). Replace
              overwrites current local data. Merge keeps the newest entry per
              day.
            </p>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={async () => {
                  await importJson(pendingImport, "merge");
                  setPendingImport(null);
                }}
                className="min-h-[44px] rounded-full bg-[#c8f542] hover:bg-[#d4f862] text-[#0a0a0a] text-xs font-semibold transition-colors"
              >
                Merge
              </button>
              <button
                type="button"
                onClick={async () => {
                  await importJson(pendingImport, "replace");
                  setPendingImport(null);
                }}
                className="min-h-[44px] rounded-full bg-white hover:bg-zinc-200 text-[#0a0a0a] text-xs font-semibold transition-colors"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="min-h-[44px] rounded-full bg-[#242424] hover:bg-[#303030] text-[#8f8f8f] hover:text-white text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Reset Local Data */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-confirm-title"
          onClick={() => setConfirmResetOpen(false)}
        >
          <div
            className="relative w-full max-w-[400px] rounded-[28px] bg-[#171717] border border-[#3a3a3a] p-6 animate-pop-in space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              aria-label="Close"
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#242424] text-[#8f8f8f] hover:text-white flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>

            <h3
              id="reset-confirm-title"
              className="font-display text-[34px] leading-none text-white"
            >
              RESET DATA?
            </h3>
            <p className="text-xs text-[#8f8f8f] leading-relaxed">
              This permanently deletes all saved workouts and resets targets on
              this device.
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={async () => {
                  await wipeAllData();
                  setConfirmResetOpen(false);
                }}
                className="min-h-[44px] rounded-full bg-white hover:bg-zinc-200 text-[#0a0a0a] text-xs font-semibold transition-colors"
              >
                Delete all
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="min-h-[44px] rounded-full bg-[#242424] hover:bg-[#303030] text-[#8f8f8f] hover:text-white text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </SiteShell>
  );
}
