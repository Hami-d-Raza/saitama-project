export type ExerciseId = "pushups" | "situps" | "squats" | "run";

export interface ExerciseCounts {
  pushups: number;
  situps: number;
  squats: number;
  run: number; // kilometers (decimals supported, e.g., 0.5, 2.5)
}

export type ExerciseTargets = ExerciseCounts;

export type PainStatus = "unchecked" | "none" | "pain";

export interface DayRecord {
  date: string; // YYYY-MM-DD (local timezone)
  counts: ExerciseCounts;
  targetsSnapshot: ExerciseTargets;
  isRestDay: boolean;
  painStatus: PainStatus;
  notes: string;
  celebrated: boolean;
  updatedAt: string; // ISO string
}

export interface UndoEntry {
  id: string;
  date: string;
  kind: "exercise" | "rest" | "pain";
  exercise?: ExerciseId;
  delta?: number;
  previousValue?: number;
  previousRest?: boolean;
  previousPain?: PainStatus;
  label: string;
  timestamp: number;
}

export interface LevelPreset {
  level: number;
  name: string;
  tagline: string;
  targets: ExerciseTargets;
}

export interface UserSettings {
  id: "user";
  level: number;
  levelScaleVersion?: 2; // 2 = 3-level scale (Beginner / Intermediate / Saitama)
  customTargets: ExerciseTargets | null;
  weeklyRestDays: number[]; // 0 = Sun, 1 = Mon, ... 6 = Sat
  startDate: string; // YYYY-MM-DD
  lastLevelUpDate: string | null;
  dismissedLevelUpForDate: string | null;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  hapticsEnabled: boolean;
  updatedAt: string;
}

export type DayStatus =
  | "full"
  | "partial"
  | "rest"
  | "missed"
  | "future"
  | "pending";

export interface StreakSummary {
  current: number;
  best: number;
  totalCompletedDays: number;
  totalRestDays: number;
  painFreeStreak: number; // consecutive full workout days with painStatus === 'none'
  readyToLevelUp: boolean;
  nextLevel: LevelPreset | null;
  painWarning: boolean; // true if recent workout day reported pain
  uncheckedFullDays: number; // full days in current run where painStatus === 'unchecked'
}

export interface PersonalRecordItem {
  value: number;
  date: string | null;
}

export interface PersonalRecords {
  pushups: PersonalRecordItem;
  situps: PersonalRecordItem;
  squats: PersonalRecordItem;
  run: PersonalRecordItem;
  bestStreak: number;
  bestWeekReps: { value: number; label: string | null };
  bestWeekKm: { value: number; label: string | null };
}

export interface LifetimeTotals {
  pushups: number;
  situps: number;
  squats: number;
  run: number;
  totalReps: number;
  daysCompleted: number;
  daysPartial: number;
  daysRest: number;
  completionRate: number; // 0..100 among non-rest past/logged days
}

export interface ChartPoint {
  key: string;
  label: string;
  pushups: number;
  situps: number;
  squats: number;
  run: number;
  totalReps: number;
  completionPct: number;
  status: DayStatus;
}

export interface ExportPayload {
  app: "saitama-project";
  version: 1;
  exportedAt: string;
  settings: UserSettings;
  days: DayRecord[];
}
