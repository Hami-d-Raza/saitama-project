import {
  EXERCISES,
  LEVEL_PRESETS,
  PAIN_FREE_DAYS_FOR_LEVEL_UP,
  getLevelPreset,
  roundKm,
} from "./constants";
import {
  addDays,
  getDateRange,
  getDayNumber,
  getShortDayLabel,
  getWeekStartSunday,
  getWeekday,
  toDateKey,
} from "./date";
import { getActiveTargets } from "./db";
import type {
  ChartPoint,
  DayRecord,
  DayStatus,
  ExerciseCounts,
  ExerciseTargets,
  LifetimeTotals,
  PersonalRecords,
  StreakSummary,
  UserSettings,
} from "./types";

export function isPlannedRestDay(
  dateKey: string,
  days: Record<string, DayRecord>,
  settings: UserSettings
): boolean {
  const record = days[dateKey];
  if (record) return record.isRestDay;
  return settings.weeklyRestDays.includes(getWeekday(dateKey));
}

export function getEffectiveTargets(
  dateKey: string,
  days: Record<string, DayRecord>,
  settings: UserSettings
): ExerciseTargets {
  const record = days[dateKey];
  if (record && hasAnyActivity(record.counts)) {
    return record.targetsSnapshot;
  }
  return getActiveTargets(settings);
}

export function hasAnyActivity(counts: ExerciseCounts): boolean {
  return (
    counts.pushups > 0 || counts.situps > 0 || counts.squats > 0 || counts.run > 0
  );
}

export function getExerciseProgress(value: number, target: number): number {
  if (target <= 0) return 1;
  return Math.max(0, Math.min(1, value / target));
}

export function getOverallCompletionPct(
  counts: ExerciseCounts,
  targets: ExerciseTargets
): number {
  const ratios = EXERCISES.map((ex) =>
    getExerciseProgress(counts[ex.id], targets[ex.id])
  );
  const avg = ratios.reduce((acc, r) => acc + r, 0) / ratios.length;
  return Math.round(avg * 100);
}

export function isDayFull(counts: ExerciseCounts, targets: ExerciseTargets): boolean {
  return (
    counts.pushups >= targets.pushups &&
    counts.situps >= targets.situps &&
    counts.squats >= targets.squats &&
    counts.run >= targets.run
  );
}

export function getDayStatus(
  dateKey: string,
  days: Record<string, DayRecord>,
  settings: UserSettings,
  todayKey: string = toDateKey()
): DayStatus {
  if (dateKey > todayKey) return "future";

  const record = days[dateKey];
  const rest = isPlannedRestDay(dateKey, days, settings);

  if (record && hasAnyActivity(record.counts)) {
    const targets = record.targetsSnapshot;
    if (isDayFull(record.counts, targets)) return "full";
    return "partial";
  }

  // Before start date (and no explicit record) stays inactive so weekly rest days don't appear before tracking began
  if (!record) {
    const earliestLogged = getEarliestActivityDate(days, settings.startDate);
    if (dateKey < earliestLogged) return "future";
  }

  if (rest) return "rest";

  if (dateKey === todayKey) return "pending";

  return "missed";
}

export function getEarliestActivityDate(
  days: Record<string, DayRecord>,
  fallbackStartDate: string
): string {
  let earliest = fallbackStartDate;
  for (const key of Object.keys(days)) {
    const rec = days[key];
    if ((hasAnyActivity(rec.counts) || rec.isRestDay) && key < earliest) {
      earliest = key;
    }
  }
  return earliest;
}

export function calculateStreaks(
  days: Record<string, DayRecord>,
  settings: UserSettings,
  todayKey: string = toDateKey()
): StreakSummary {
  const earliest = getEarliestActivityDate(days, settings.startDate);
  const allDates = getDateRange(earliest, todayKey);

  let best = 0;
  let running = 0;
  let totalCompletedDays = 0;
  let totalRestDays = 0;

  for (const key of allDates) {
    const status = getDayStatus(key, days, settings, todayKey);
    if (status === "full") {
      running++;
      totalCompletedDays++;
      if (running > best) best = running;
    } else if (status === "rest") {
      totalRestDays++;
      // Planned rest days preserve streak without incrementing completed days count
    } else if (status === "pending" && key === todayKey) {
      // Today hasn't finished yet — keep streak alive!
    } else if (status === "partial" && key === todayKey) {
      // Today is still in progress — keep streak alive!
    } else {
      running = 0;
    }
  }

  // Current streak: walk backwards from today (skip today if still pending/partial)
  let current = 0;
  let cursor = todayKey;
  let guard = 0;
  while (cursor >= earliest && guard < 4000) {
    const status = getDayStatus(cursor, days, settings, todayKey);
    if (status === "full") {
      current++;
    } else if (status === "rest") {
      // Bridge across planned rest day
    } else if ((status === "pending" || status === "partial") && cursor === todayKey) {
      // Today is still open
    } else {
      break;
    }
    cursor = addDays(cursor, -1);
    guard++;
  }

  // Pain-free week detection for level-up suggestion:
  // Count consecutive FULL workout days (bridging over planned rest days)
  // since lastLevelUpDate (if set), where painStatus === 'none'.
  let painFreeStreak = 0;
  let uncheckedFullDays = 0;
  let painWarning = false;

  const cutoff = settings.lastLevelUpDate
    ? addDays(settings.lastLevelUpDate, 1)
    : earliest;
  const effectiveStart = cutoff > earliest ? cutoff : earliest;

  let scan = todayKey;
  let scanGuard = 0;
  let foundPainRecent = false;
  while (scan >= effectiveStart && scanGuard < 365) {
    const rec = days[scan];
    const status = getDayStatus(scan, days, settings, todayKey);

    if (rec?.painStatus === "pain") {
      if (scanGuard <= 2) painWarning = true;
      foundPainRecent = true;
      break;
    }

    if (status === "full") {
      if (rec?.painStatus === "none") {
        painFreeStreak++;
      } else {
        uncheckedFullDays++;
        // Do not credit an unchecked day toward the pain-free week
        break;
      }
    } else if (status === "rest") {
      // Planned rest days don't break pain-free week progress
    } else if ((status === "pending" || status === "partial") && scan === todayKey) {
      // Still working on today
    } else {
      break;
    }

    scan = addDays(scan, -1);
    scanGuard++;
  }

  if (!foundPainRecent) {
    // Also check if today specifically has pain marked even if streak stopped earlier
    if (days[todayKey]?.painStatus === "pain") painWarning = true;
  }

  const nextLevel =
    settings.level < LEVEL_PRESETS.length ? getLevelPreset(settings.level + 1) : null;
  const readyToLevelUp =
    nextLevel !== null &&
    !painWarning &&
    painFreeStreak >= PAIN_FREE_DAYS_FOR_LEVEL_UP &&
    settings.dismissedLevelUpForDate !== todayKey;

  return {
    current,
    best,
    totalCompletedDays,
    totalRestDays,
    painFreeStreak,
    readyToLevelUp,
    nextLevel,
    painWarning,
    uncheckedFullDays,
  };
}

export function calculateLifetimeTotals(
  days: Record<string, DayRecord>,
  settings: UserSettings,
  todayKey: string = toDateKey()
): LifetimeTotals {
  let pushups = 0;
  let situps = 0;
  let squats = 0;
  let run = 0;
  let daysCompleted = 0;
  let daysPartial = 0;
  let daysRest = 0;
  let eligibleDays = 0;

  const earliest = getEarliestActivityDate(days, settings.startDate);
  const dates = getDateRange(earliest, todayKey);

  for (const key of dates) {
    const rec = days[key];
    if (rec) {
      pushups += rec.counts.pushups;
      situps += rec.counts.situps;
      squats += rec.counts.squats;
      run += rec.counts.run;
    }
    const status = getDayStatus(key, days, settings, todayKey);
    if (status === "full") {
      daysCompleted++;
      eligibleDays++;
    } else if (status === "partial") {
      daysPartial++;
      eligibleDays++;
    } else if (status === "rest") {
      daysRest++;
    } else if (status === "missed") {
      eligibleDays++;
    }
  }

  run = roundKm(run);
  return {
    pushups,
    situps,
    squats,
    run,
    totalReps: pushups + situps + squats,
    daysCompleted,
    daysPartial,
    daysRest,
    completionRate: eligibleDays > 0 ? Math.round((daysCompleted / eligibleDays) * 100) : 0,
  };
}

export function calculatePersonalRecords(
  days: Record<string, DayRecord>,
  settings: UserSettings,
  todayKey: string = toDateKey()
): PersonalRecords {
  const bestStreak = calculateStreaks(days, settings, todayKey).best;

  const records: PersonalRecords = {
    pushups: { value: 0, date: null },
    situps: { value: 0, date: null },
    squats: { value: 0, date: null },
    run: { value: 0, date: null },
    bestStreak,
    bestWeekReps: { value: 0, label: null },
    bestWeekKm: { value: 0, label: null },
  };

  const weeklyTotals = new Map<string, { reps: number; km: number }>();

  for (const [dateKey, rec] of Object.entries(days)) {
    if (rec.counts.pushups > records.pushups.value) {
      records.pushups = { value: rec.counts.pushups, date: dateKey };
    }
    if (rec.counts.situps > records.situps.value) {
      records.situps = { value: rec.counts.situps, date: dateKey };
    }
    if (rec.counts.squats > records.squats.value) {
      records.squats = { value: rec.counts.squats, date: dateKey };
    }
    if (rec.counts.run > records.run.value) {
      records.run = { value: roundKm(rec.counts.run), date: dateKey };
    }

    const weekKey = getWeekStartSunday(dateKey);
    const cur = weeklyTotals.get(weekKey) ?? { reps: 0, km: 0 };
    cur.reps += rec.counts.pushups + rec.counts.situps + rec.counts.squats;
    cur.km = roundKm(cur.km + rec.counts.run);
    weeklyTotals.set(weekKey, cur);
  }

  for (const [weekKey, val] of weeklyTotals.entries()) {
    const label = `${weekKey.slice(5)}`;
    if (val.reps > records.bestWeekReps.value) {
      records.bestWeekReps = { value: val.reps, label };
    }
    if (val.km > records.bestWeekKm.value) {
      records.bestWeekKm = { value: val.km, label };
    }
  }

  return records;
}

export function buildWeeklySeries(
  days: Record<string, DayRecord>,
  settings: UserSettings,
  todayKey: string = toDateKey()
): ChartPoint[] {
  const points: ChartPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const key = addDays(todayKey, -i);
    const rec = days[key];
    const counts = rec?.counts ?? { pushups: 0, situps: 0, squats: 0, run: 0 };
    const targets = getEffectiveTargets(key, days, settings);
    points.push({
      key,
      label: getShortDayLabel(key),
      pushups: counts.pushups,
      situps: counts.situps,
      squats: counts.squats,
      run: roundKm(counts.run),
      totalReps: counts.pushups + counts.situps + counts.squats,
      completionPct: getOverallCompletionPct(counts, targets),
      status: getDayStatus(key, days, settings, todayKey),
    });
  }
  return points;
}

export function buildMonthlySeries(
  days: Record<string, DayRecord>,
  settings: UserSettings,
  todayKey: string = toDateKey()
): ChartPoint[] {
  const points: ChartPoint[] = [];
  for (let i = 29; i >= 0; i--) {
    const key = addDays(todayKey, -i);
    const rec = days[key];
    const counts = rec?.counts ?? { pushups: 0, situps: 0, squats: 0, run: 0 };
    const targets = getEffectiveTargets(key, days, settings);
    points.push({
      key,
      label: String(getDayNumber(key)),
      pushups: counts.pushups,
      situps: counts.situps,
      squats: counts.squats,
      run: roundKm(counts.run),
      totalReps: counts.pushups + counts.situps + counts.squats,
      completionPct: getOverallCompletionPct(counts, targets),
      status: getDayStatus(key, days, settings, todayKey),
    });
  }
  return points;
}
