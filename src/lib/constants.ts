import type { ExerciseCounts, ExerciseId, ExerciseTargets, LevelPreset } from "./types";

export const APP_NAME = "Saitama Project";
export const DB_NAME = "saitama-project-db";
export const DB_VERSION = 1;
export const EXPORT_VERSION = 1 as const;

export const ULTIMATE_TARGETS: ExerciseTargets = {
  pushups: 100,
  situps: 100,
  squats: 100,
  run: 10,
};

export const LEVEL_PRESETS: LevelPreset[] = [
  {
    level: 1,
    name: "Beginner",
    tagline: "20 / 20 / 20 / 2 km",
    targets: { pushups: 20, situps: 20, squats: 20, run: 2 },
  },
  {
    level: 2,
    name: "Intermediate",
    tagline: "50 / 50 / 50 / 5 km",
    targets: { pushups: 50, situps: 50, squats: 50, run: 5 },
  },
  {
    level: 3,
    name: "Saitama",
    tagline: "100 / 100 / 100 / 10 km",
    targets: { pushups: 100, situps: 100, squats: 100, run: 10 },
  },
];

/**
 * Maps legacy 9-level values (20..100 in steps of 10) to the nearest lower
 * level on the 3-level scale (Beginner 20, Intermediate 50, Saitama 100).
 */
export function mapLegacyLevel(oldLevel: number): number {
  const n = Math.round(Number(oldLevel) || 1);
  if (n >= 9) return 3; // 100 -> Saitama (100)
  if (n >= 4) return 2; // 50/60/70/80/90 -> Intermediate (50)
  return 1; // 20/30/40 -> Beginner (20)
}

export interface ExerciseMeta {
  id: ExerciseId;
  label: string;
  shortLabel: string;
  unit: string;
  quickAdds: number[];
  step: number;
  maxSingleInput: number;
  accentHex: string;
  accentEndHex: string;
}

export const EXERCISES: ExerciseMeta[] = [
  {
    id: "pushups",
    label: "Push-ups",
    shortLabel: "Push",
    unit: "reps",
    quickAdds: [5, 10, 25],
    step: 1,
    maxSingleInput: 1000,
    accentHex: "#FACC15",
    accentEndHex: "#F97316",
  },
  {
    id: "situps",
    label: "Sit-ups",
    shortLabel: "Sit",
    unit: "reps",
    quickAdds: [5, 10, 25],
    step: 1,
    maxSingleInput: 1000,
    accentHex: "#FDE047",
    accentEndHex: "#EF4444",
  },
  {
    id: "squats",
    label: "Squats",
    shortLabel: "Squat",
    unit: "reps",
    quickAdds: [5, 10, 25],
    step: 1,
    maxSingleInput: 1000,
    accentHex: "#F59E0B",
    accentEndHex: "#EF4444",
  },
  {
    id: "run",
    label: "Run",
    shortLabel: "Run",
    unit: "km",
    quickAdds: [0.5, 1, 2],
    step: 0.1,
    maxSingleInput: 100,
    accentHex: "#EF4444",
    accentEndHex: "#FACC15",
  },
];

export const EMPTY_COUNTS: ExerciseCounts = {
  pushups: 0,
  situps: 0,
  squats: 0,
  run: 0,
};

export const WEEKDAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];
export const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const PAIN_FREE_DAYS_FOR_LEVEL_UP = 14;

export function getLevelPreset(level: number): LevelPreset {
  const clamped = Math.max(1, Math.min(LEVEL_PRESETS.length, Math.round(level)));
  return LEVEL_PRESETS[clamped - 1];
}

export function roundKm(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatRunValue(km: number): string {
  const rounded = roundKm(km);
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toFixed(2).replace(/\.?0+$/, "");
}

export function formatCount(exercise: ExerciseId, value: number): string {
  return exercise === "run" ? formatRunValue(value) : String(Math.round(value));
}
