"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  LEVEL_PRESETS,
  formatCount,
  getLevelPreset,
  roundKm,
} from "@/lib/constants";
import { toDateKey } from "@/lib/date";
import {
  applyImport,
  buildExportPayload,
  clearUndoForDate,
  createDefaultSettings,
  createEmptyDayRecord,
  getActiveTargets,
  loadInitialData,
  pushUndoEntry,
  removeUndoEntry,
  resetAllData,
  saveDayRecord,
  saveSettings,
} from "@/lib/db";
import {
  playAddClick,
  playExerciseDoneChime,
  speakTrainingComplete,
  vibratePattern,
} from "@/lib/feedback";
import {
  calculateLifetimeTotals,
  calculatePersonalRecords,
  calculateStreaks,
  isDayFull,
  isPlannedRestDay,
} from "@/lib/metrics";
import {
  registerServiceWorker,
  type BeforeInstallPromptEvent,
} from "@/lib/pwa";
import type {
  DayRecord,
  ExerciseId,
  ExerciseTargets,
  ExportPayload,
  LifetimeTotals,
  PainStatus,
  PersonalRecords,
  StreakSummary,
  UndoEntry,
  UserSettings,
} from "@/lib/types";

export interface ToastState {
  message: string;
  canUndo?: boolean;
}

interface WorkoutContextValue {
  isReady: boolean;
  isOnline: boolean;
  todayKey: string;
  settings: UserSettings;
  days: Record<string, DayRecord>;
  activeTargets: ExerciseTargets;
  todayRecord: DayRecord;
  todayUndo: UndoEntry[];
  streaks: StreakSummary;
  lifetime: LifetimeTotals;
  personalRecords: PersonalRecords;
  celebrationOpen: boolean;
  toast: ToastState | null;
  installPromptEvent: BeforeInstallPromptEvent | null;
  promptInstall: () => Promise<"accepted" | "dismissed" | "unavailable">;
  dismissCelebration: () => void;
  showCelebration: () => void;
  showToast: (msg: string, options?: { canUndo?: boolean }) => void;
  dismissToast: () => void;
  addExercise: (exercise: ExerciseId, delta: number, dateKey?: string) => Promise<void>;
  setExerciseValue: (exercise: ExerciseId, value: number, dateKey?: string) => Promise<void>;
  undoLastToday: () => Promise<void>;
  toggleRestDay: (dateKey?: string) => Promise<void>;
  setPainStatus: (status: PainStatus, dateKey?: string) => Promise<void>;
  updateDayNotes: (notes: string, dateKey?: string) => Promise<void>;
  setLevel: (level: number, options?: { clearCustom?: boolean; markLeveledUp?: boolean }) => Promise<void>;
  acceptLevelUp: () => Promise<void>;
  dismissLevelUpBanner: () => Promise<void>;
  saveCustomTargets: (targets: ExerciseTargets) => Promise<void>;
  resetToPresetTargets: () => Promise<void>;
  toggleWeeklyRestDay: (weekday: number) => Promise<void>;
  toggleSound: () => Promise<void>;
  toggleVoice: () => Promise<void>;
  toggleHaptics: () => Promise<void>;
  exportJson: () => Promise<ExportPayload>;
  importJson: (payload: ExportPayload, mode: "replace" | "merge") => Promise<void>;
  wipeAllData: () => Promise<void>;
}

const WorkoutContext = createContext<WorkoutContextValue | null>(null);

function exerciseLabelForToast(exercise: ExerciseId, delta: number): string {
  const amt = formatCount(exercise, delta);
  const singular = delta === 1;
  if (exercise === "run") return `+${amt} km run`;
  if (exercise === "pushups") return `+${amt} ${singular ? "push-up" : "push-ups"}`;
  if (exercise === "situps") return `+${amt} ${singular ? "sit-up" : "sit-ups"}`;
  return `+${amt} ${singular ? "squat" : "squats"}`;
}

export function WorkoutProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [todayKey, setTodayKey] = useState(() => toDateKey());
  const [settings, setSettings] = useState<UserSettings>(() => createDefaultSettings());
  const [days, setDays] = useState<Record<string, DayRecord>>({});
  const [todayUndo, setTodayUndo] = useState<UndoEntry[]>([]);
  const [celebrationOpen, setCelebrationOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [installPromptEvent, setInstallPromptEvent] =
    useState<BeforeInstallPromptEvent | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const daysRef = useRef<Record<string, DayRecord>>({});
  const settingsRef = useRef<UserSettings>(settings);
  const undoRef = useRef<UndoEntry[]>([]);

  useEffect(() => {
    daysRef.current = days;
  }, [days]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    undoRef.current = todayUndo;
  }, [todayUndo]);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(null);
  }, []);

  const showToast = useCallback(
    (message: string, options?: { canUndo?: boolean }) => {
      setToast({ message, canUndo: Boolean(options?.canUndo) });
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, options?.canUndo ? 3600 : 2400);
    },
    []
  );

  // Load IndexedDB once on mount
  useEffect(() => {
    let mounted = true;
    loadInitialData()
      .then((data) => {
        if (!mounted) return;
        settingsRef.current = data.settings;
        daysRef.current = data.days;
        undoRef.current = data.todayUndo;
        setSettings(data.settings);
        setDays(data.days);
        setTodayUndo(data.todayUndo);
        setIsReady(true);
      })
      .catch((err) => {
        console.error("Failed to load IndexedDB:", err);
        if (mounted) setIsReady(true);
      });

    registerServiceWorker();

    return () => {
      mounted = false;
    };
  }, []);

  // Track online/offline, install prompt, midnight rollover
  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOnline(navigator.onLine);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstallPromptEvent(null);
      showToast("Installed");
    };

    const checkDayRollover = () => {
      const currentKey = toDateKey();
      setTodayKey((prev) => (prev === currentKey ? prev : currentKey));
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    const interval = window.setInterval(checkDayRollover, 60_000);
    window.addEventListener("focus", checkDayRollover);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
      window.clearInterval(interval);
      window.removeEventListener("focus", checkDayRollover);
    };
  }, [showToast]);

  const activeTargets = useMemo(() => getActiveTargets(settings), [settings]);

  const todayRecord = useMemo<DayRecord>(() => {
    const existing = days[todayKey];
    if (existing) return existing;
    return createEmptyDayRecord(
      todayKey,
      activeTargets,
      isPlannedRestDay(todayKey, days, settings)
    );
  }, [days, todayKey, activeTargets, settings]);

  const streaks = useMemo(
    () => calculateStreaks(days, settings, todayKey),
    [days, settings, todayKey]
  );

  const lifetime = useMemo(
    () => calculateLifetimeTotals(days, settings, todayKey),
    [days, settings, todayKey]
  );

  const personalRecords = useMemo(
    () => calculatePersonalRecords(days, settings, todayKey),
    [days, settings, todayKey]
  );

  const getOrCreateRecord = useCallback((dateKey: string): DayRecord => {
    const currentDays = daysRef.current;
    const currentSettings = settingsRef.current;
    const currentTargets = getActiveTargets(currentSettings);
    const existing = currentDays[dateKey];
    if (existing) {
      return {
        ...existing,
        counts: { ...existing.counts },
        targetsSnapshot: { ...existing.targetsSnapshot },
      };
    }
    return createEmptyDayRecord(
      dateKey,
      currentTargets,
      isPlannedRestDay(dateKey, currentDays, currentSettings)
    );
  }, []);

  const commitDay = useCallback(async (record: DayRecord) => {
    const stamped: DayRecord = {
      ...record,
      updatedAt: new Date().toISOString(),
    };
    daysRef.current = { ...daysRef.current, [stamped.date]: stamped };
    setDays(daysRef.current);
    await saveDayRecord(stamped);
  }, []);

  const commitSettings = useCallback(async (next: UserSettings) => {
    const stamped: UserSettings = {
      ...next,
      updatedAt: new Date().toISOString(),
    };
    settingsRef.current = stamped;
    setSettings(stamped);
    await saveSettings(stamped);
  }, []);

  const triggerExerciseFeedback = useCallback(
    (justCompletedExercise: boolean, justCompletedAll: boolean) => {
      const s = settingsRef.current;

      if (justCompletedAll) {
        if (s.soundEnabled) playExerciseDoneChime();
        if (s.voiceEnabled) speakTrainingComplete();
        if (s.hapticsEnabled) vibratePattern([30, 45, 65, 45, 85]);
      } else if (justCompletedExercise) {
        if (s.soundEnabled) playExerciseDoneChime();
        if (s.hapticsEnabled) vibratePattern([22, 35, 40]);
      } else {
        if (s.soundEnabled) playAddClick();
        if (s.hapticsEnabled) vibratePattern(14);
      }
    },
    []
  );

  const addExercise = useCallback(
    async (exercise: ExerciseId, delta: number, dateKey: string = todayKey) => {
      if (!Number.isFinite(delta) || delta <= 0) return;
      const currentSettings = settingsRef.current;
      const currentTargets = getActiveTargets(currentSettings);
      const base = getOrCreateRecord(dateKey);

      const hasAnyExisting =
        base.counts.pushups > 0 ||
        base.counts.situps > 0 ||
        base.counts.squats > 0 ||
        base.counts.run > 0;
      if (!daysRef.current[dateKey] || !hasAnyExisting) {
        base.targetsSnapshot = { ...currentTargets };
      }

      const prevVal = base.counts[exercise];
      const nextVal =
        exercise === "run"
          ? roundKm(prevVal + delta)
          : Math.round(prevVal + delta);

      const exTarget = base.targetsSnapshot[exercise];
      const wasExDone = prevVal >= exTarget;
      const nowExDone = nextVal >= exTarget;
      const wasFull = isDayFull(base.counts, base.targetsSnapshot);

      base.counts[exercise] = Math.max(0, nextVal);
      const nowFull = isDayFull(base.counts, base.targetsSnapshot);

      const justCompletedAll =
        dateKey === todayKey && nowFull && !wasFull && !base.celebrated;
      const justCompletedExercise = !wasExDone && nowExDone;

      if (justCompletedAll) {
        base.celebrated = true;
        setCelebrationOpen(true);
      }

      // Synchronous feedback on exact state transitions (no double sound/voice)
      triggerExerciseFeedback(justCompletedExercise, justCompletedAll);

      await commitDay(base);

      if (dateKey === todayKey) {
        const label = exerciseLabelForToast(exercise, delta);
        const entry: UndoEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          date: dateKey,
          kind: "exercise",
          exercise,
          delta,
          previousValue: prevVal,
          label,
          timestamp: Date.now(),
        };
        const nextUndo = [...undoRef.current.slice(-39), entry];
        undoRef.current = nextUndo;
        setTodayUndo(nextUndo);
        await pushUndoEntry(entry);
        showToast(label, { canUndo: true });
      }
    },
    [todayKey, getOrCreateRecord, commitDay, triggerExerciseFeedback, showToast]
  );

  const setExerciseValue = useCallback(
    async (exercise: ExerciseId, value: number, dateKey: string = todayKey) => {
      if (!Number.isFinite(value) || value < 0) return;
      const currentSettings = settingsRef.current;
      const currentTargets = getActiveTargets(currentSettings);
      const base = getOrCreateRecord(dateKey);

      const hasAnyExisting =
        base.counts.pushups > 0 ||
        base.counts.situps > 0 ||
        base.counts.squats > 0 ||
        base.counts.run > 0;
      if (!daysRef.current[dateKey] || !hasAnyExisting) {
        base.targetsSnapshot = { ...currentTargets };
      }

      const prevVal = base.counts[exercise];
      const nextVal = exercise === "run" ? roundKm(value) : Math.round(value);
      const exTarget = base.targetsSnapshot[exercise];
      const wasExDone = prevVal >= exTarget;
      const nowExDone = nextVal >= exTarget;
      const wasFull = isDayFull(base.counts, base.targetsSnapshot);

      base.counts[exercise] = Math.max(0, nextVal);
      const nowFull = isDayFull(base.counts, base.targetsSnapshot);

      const justCompletedAll =
        dateKey === todayKey && nowFull && !wasFull && !base.celebrated;
      const justCompletedExercise = !wasExDone && nowExDone;

      if (justCompletedAll) {
        base.celebrated = true;
        setCelebrationOpen(true);
      }

      if (prevVal !== nextVal) {
        triggerExerciseFeedback(justCompletedExercise, justCompletedAll);
      }

      await commitDay(base);

      if (dateKey === todayKey && prevVal !== nextVal) {
        const label = `Set ${exercise === "run" ? "run" : exercise === "pushups" ? "push-ups" : exercise === "situps" ? "sit-ups" : "squats"} to ${formatCount(exercise, nextVal)}${exercise === "run" ? " km" : ""}`;
        const entry: UndoEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          date: dateKey,
          kind: "exercise",
          exercise,
          previousValue: prevVal,
          label,
          timestamp: Date.now(),
        };
        const nextUndo = [...undoRef.current.slice(-39), entry];
        undoRef.current = nextUndo;
        setTodayUndo(nextUndo);
        await pushUndoEntry(entry);
        showToast(label, { canUndo: true });
      }
    },
    [todayKey, getOrCreateRecord, commitDay, triggerExerciseFeedback, showToast]
  );

  const toggleRestDay = useCallback(
    async (dateKey: string = todayKey) => {
      const base = getOrCreateRecord(dateKey);
      const prevRest = base.isRestDay;
      base.isRestDay = !prevRest;
      await commitDay(base);

      if (dateKey === todayKey) {
        const entry: UndoEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          date: dateKey,
          kind: "rest",
          previousRest: prevRest,
          label: base.isRestDay ? "Marked rest day" : "Cleared rest day",
          timestamp: Date.now(),
        };
        const nextUndo = [...undoRef.current.slice(-39), entry];
        undoRef.current = nextUndo;
        setTodayUndo(nextUndo);
        await pushUndoEntry(entry);
      }
      if (settingsRef.current.hapticsEnabled) vibratePattern(14);
      showToast(base.isRestDay ? "Rest day saved" : "Rest day removed");
    },
    [todayKey, getOrCreateRecord, commitDay, showToast]
  );

  const setPainStatus = useCallback(
    async (status: PainStatus, dateKey: string = todayKey) => {
      const base = getOrCreateRecord(dateKey);
      const prevPain = base.painStatus;
      if (prevPain === status) return;
      base.painStatus = status;
      await commitDay(base);

      if (dateKey === todayKey) {
        const entry: UndoEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          date: dateKey,
          kind: "pain",
          previousPain: prevPain,
          label:
            status === "none"
              ? "No pain logged"
              : status === "pain"
              ? "Pain logged"
              : "Check-in cleared",
          timestamp: Date.now(),
        };
        const nextUndo = [...undoRef.current.slice(-39), entry];
        undoRef.current = nextUndo;
        setTodayUndo(nextUndo);
        await pushUndoEntry(entry);
      }
      if (settingsRef.current.hapticsEnabled) vibratePattern(12);
    },
    [todayKey, getOrCreateRecord, commitDay]
  );

  const updateDayNotes = useCallback(
    async (notes: string, dateKey: string = todayKey) => {
      const base = getOrCreateRecord(dateKey);
      base.notes = notes.slice(0, 500);
      await commitDay(base);
    },
    [todayKey, getOrCreateRecord, commitDay]
  );

  const undoLastToday = useCallback(async () => {
    const stack = undoRef.current;
    if (stack.length === 0) return;
    const last = stack[stack.length - 1];
    const base = getOrCreateRecord(last.date);

    if (last.kind === "exercise" && last.exercise && last.previousValue !== undefined) {
      base.counts[last.exercise] = last.previousValue;
      if (!isDayFull(base.counts, base.targetsSnapshot)) {
        base.celebrated = false;
      }
    } else if (last.kind === "rest" && last.previousRest !== undefined) {
      base.isRestDay = last.previousRest;
    } else if (last.kind === "pain" && last.previousPain !== undefined) {
      base.painStatus = last.previousPain;
    }

    await commitDay(base);
    const nextUndo = stack.slice(0, -1);
    undoRef.current = nextUndo;
    setTodayUndo(nextUndo);
    await removeUndoEntry(last.id);
    if (settingsRef.current.hapticsEnabled) vibratePattern(12);
    showToast(`Undid ${last.label}`);
  }, [getOrCreateRecord, commitDay, showToast]);

  const setLevel = useCallback(
    async (
      level: number,
      options?: { clearCustom?: boolean; markLeveledUp?: boolean }
    ) => {
      const preset = getLevelPreset(level);
      const cur = settingsRef.current;
      const nextSettings: UserSettings = {
        ...cur,
        level: preset.level,
        levelScaleVersion: 2,
        customTargets: options?.clearCustom === false ? cur.customTargets : null,
        lastLevelUpDate: options?.markLeveledUp
          ? todayKey
          : cur.lastLevelUpDate,
        dismissedLevelUpForDate: options?.markLeveledUp
          ? null
          : cur.dismissedLevelUpForDate,
      };
      await commitSettings(nextSettings);

      // Update today's snapshot only if today has no logged activity yet
      const existingToday = daysRef.current[todayKey];
      const hasActivityToday =
        existingToday &&
        (existingToday.counts.pushups > 0 ||
          existingToday.counts.situps > 0 ||
          existingToday.counts.squats > 0 ||
          existingToday.counts.run > 0);
      if (existingToday && !hasActivityToday) {
        await commitDay({
          ...existingToday,
          targetsSnapshot: { ...getActiveTargets(nextSettings) },
        });
      }

      showToast(`${preset.name}`);
    },
    [todayKey, commitSettings, commitDay, showToast]
  );

  const acceptLevelUp = useCallback(async () => {
    const cur = settingsRef.current;
    if (cur.level >= LEVEL_PRESETS.length) return;
    await setLevel(cur.level + 1, {
      clearCustom: true,
      markLeveledUp: true,
    });
    if (cur.hapticsEnabled) vibratePattern([25, 40, 55]);
  }, [setLevel]);

  const dismissLevelUpBanner = useCallback(async () => {
    await commitSettings({
      ...settingsRef.current,
      dismissedLevelUpForDate: todayKey,
    });
  }, [todayKey, commitSettings]);

  const saveCustomTargets = useCallback(
    async (targets: ExerciseTargets) => {
      const clean: ExerciseTargets = {
        pushups: Math.max(1, Math.round(targets.pushups)),
        situps: Math.max(1, Math.round(targets.situps)),
        squats: Math.max(1, Math.round(targets.squats)),
        run: Math.max(0.1, roundKm(targets.run)),
      };
      await commitSettings({
        ...settingsRef.current,
        levelScaleVersion: 2,
        customTargets: clean,
      });

      // Only update today if today exists; past days ALWAYS preserve their saved snapshot
      const existingToday = daysRef.current[todayKey];
      if (existingToday) {
        const nowFull = isDayFull(existingToday.counts, clean);
        await commitDay({
          ...existingToday,
          targetsSnapshot: { ...clean },
          celebrated: nowFull ? existingToday.celebrated : false,
        });
      }
      showToast("Targets saved");
    },
    [todayKey, commitSettings, commitDay, showToast]
  );

  const resetToPresetTargets = useCallback(async () => {
    const cur = settingsRef.current;
    const preset = getLevelPreset(cur.level);
    await commitSettings({
      ...cur,
      levelScaleVersion: 2,
      customTargets: null,
    });

    const existingToday = daysRef.current[todayKey];
    if (existingToday) {
      await commitDay({
        ...existingToday,
        targetsSnapshot: { ...preset.targets },
      });
    }
    showToast(`Reset to ${preset.name}`);
  }, [todayKey, commitSettings, commitDay, showToast]);

  const toggleWeeklyRestDay = useCallback(
    async (weekday: number) => {
      const cur = settingsRef.current;
      const has = cur.weeklyRestDays.includes(weekday);
      const nextDays = has
        ? cur.weeklyRestDays.filter((d) => d !== weekday)
        : [...cur.weeklyRestDays, weekday].sort((a, b) => a - b);
      await commitSettings({ ...cur, weeklyRestDays: nextDays });
      if (cur.hapticsEnabled) vibratePattern(12);
    },
    [commitSettings]
  );

  const toggleSound = useCallback(async () => {
    const cur = settingsRef.current;
    await commitSettings({ ...cur, soundEnabled: !cur.soundEnabled });
  }, [commitSettings]);

  const toggleVoice = useCallback(async () => {
    const cur = settingsRef.current;
    await commitSettings({ ...cur, voiceEnabled: !cur.voiceEnabled });
  }, [commitSettings]);

  const toggleHaptics = useCallback(async () => {
    const cur = settingsRef.current;
    await commitSettings({ ...cur, hapticsEnabled: !cur.hapticsEnabled });
  }, [commitSettings]);

  const exportJson = useCallback(async () => {
    return buildExportPayload();
  }, []);

  const importJson = useCallback(
    async (payload: ExportPayload, mode: "replace" | "merge") => {
      const result = await applyImport(payload, mode);
      settingsRef.current = result.settings;
      daysRef.current = result.days;
      setSettings(result.settings);
      setDays(result.days);
      if (mode === "replace") {
        undoRef.current = [];
        setTodayUndo([]);
        await clearUndoForDate(todayKey);
      }
      showToast(
        mode === "replace"
          ? `Imported ${payload.days.length} days`
          : `Merged ${payload.days.length} days`
      );
    },
    [todayKey, showToast]
  );

  const wipeAllData = useCallback(async () => {
    const fresh = await resetAllData();
    settingsRef.current = fresh;
    daysRef.current = {};
    undoRef.current = [];
    setSettings(fresh);
    setDays({});
    setTodayUndo([]);
    setCelebrationOpen(false);
    showToast("Data reset");
  }, [showToast]);

  const promptInstall = useCallback(async () => {
    if (!installPromptEvent) return "unavailable";
    try {
      await installPromptEvent.prompt();
      const choice = await installPromptEvent.userChoice;
      if (choice.outcome === "accepted") {
        setInstallPromptEvent(null);
      }
      return choice.outcome;
    } catch {
      return "unavailable";
    }
  }, [installPromptEvent]);

  const value = useMemo<WorkoutContextValue>(
    () => ({
      isReady,
      isOnline,
      todayKey,
      settings,
      days,
      activeTargets,
      todayRecord,
      todayUndo,
      streaks,
      lifetime,
      personalRecords,
      celebrationOpen,
      toast,
      installPromptEvent,
      promptInstall,
      dismissCelebration: () => setCelebrationOpen(false),
      showCelebration: () => setCelebrationOpen(true),
      showToast,
      dismissToast,
      addExercise,
      setExerciseValue,
      undoLastToday,
      toggleRestDay,
      setPainStatus,
      updateDayNotes,
      setLevel,
      acceptLevelUp,
      dismissLevelUpBanner,
      saveCustomTargets,
      resetToPresetTargets,
      toggleWeeklyRestDay,
      toggleSound,
      toggleVoice,
      toggleHaptics,
      exportJson,
      importJson,
      wipeAllData,
    }),
    [
      isReady,
      isOnline,
      todayKey,
      settings,
      days,
      activeTargets,
      todayRecord,
      todayUndo,
      streaks,
      lifetime,
      personalRecords,
      celebrationOpen,
      toast,
      installPromptEvent,
      promptInstall,
      showToast,
      dismissToast,
      addExercise,
      setExerciseValue,
      undoLastToday,
      toggleRestDay,
      setPainStatus,
      updateDayNotes,
      setLevel,
      acceptLevelUp,
      dismissLevelUpBanner,
      saveCustomTargets,
      resetToPresetTargets,
      toggleWeeklyRestDay,
      toggleSound,
      toggleVoice,
      toggleHaptics,
      exportJson,
      importJson,
      wipeAllData,
    ]
  );

  return (
    <WorkoutContext.Provider value={value}>{children}</WorkoutContext.Provider>
  );
}

export function useWorkout(): WorkoutContextValue {
  const ctx = useContext(WorkoutContext);
  if (!ctx) {
    throw new Error("useWorkout must be used within a WorkoutProvider");
  }
  return ctx;
}
