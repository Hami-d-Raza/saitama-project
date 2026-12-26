import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import {
  DB_NAME,
  DB_VERSION,
  EMPTY_COUNTS,
  EXPORT_VERSION,
  LEVEL_PRESETS,
  getLevelPreset,
  mapLegacyLevel,
  roundKm,
} from "./constants";
import { isValidDateKey, toDateKey } from "./date";
import type {
  DayRecord,
  ExerciseTargets,
  ExportPayload,
  PainStatus,
  UndoEntry,
  UserSettings,
} from "./types";

interface SaitamaDB extends DBSchema {
  days: {
    key: string;
    value: DayRecord;
  };
  settings: {
    key: string;
    value: UserSettings;
  };
  undo: {
    key: string;
    value: UndoEntry;
    indexes: { byDate: string };
  };
}

let dbPromise: Promise<IDBPDatabase<SaitamaDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<SaitamaDB>> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("IndexedDB is only available in the browser."));
  }
  if (!dbPromise) {
    dbPromise = openDB<SaitamaDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("days")) {
          db.createObjectStore("days", { keyPath: "date" });
        }
        if (!db.objectStoreNames.contains("settings")) {
          db.createObjectStore("settings", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("undo")) {
          const store = db.createObjectStore("undo", { keyPath: "id" });
          store.createIndex("byDate", "date");
        }
      },
    });
  }
  return dbPromise;
}

export function createDefaultSettings(): UserSettings {
  const today = toDateKey();
  return {
    id: "user",
    level: 1,
    levelScaleVersion: 2,
    customTargets: null,
    weeklyRestDays: [],
    startDate: today,
    lastLevelUpDate: null,
    dismissedLevelUpForDate: null,
    soundEnabled: true,
    voiceEnabled: true,
    hapticsEnabled: true,
    updatedAt: new Date().toISOString(),
  };
}

function normalizeSettings(raw: Partial<UserSettings> | undefined): UserSettings {
  const defaults = createDefaultSettings();
  if (!raw) return defaults;
  const isV2 = raw.levelScaleVersion === 2;
  const level = isV2
    ? Math.max(1, Math.min(LEVEL_PRESETS.length, Math.round(Number(raw.level) || 1)))
    : mapLegacyLevel(Number(raw.level) || 1);

  return {
    id: "user",
    level,
    levelScaleVersion: 2,
    customTargets: raw.customTargets ? { ...raw.customTargets } : null,
    weeklyRestDays: Array.isArray(raw.weeklyRestDays) ? raw.weeklyRestDays : [],
    startDate: isValidDateKey(raw.startDate) ? raw.startDate : defaults.startDate,
    lastLevelUpDate: isValidDateKey(raw.lastLevelUpDate) ? raw.lastLevelUpDate : null,
    dismissedLevelUpForDate: isValidDateKey(raw.dismissedLevelUpForDate)
      ? raw.dismissedLevelUpForDate
      : null,
    soundEnabled: typeof raw.soundEnabled === "boolean" ? raw.soundEnabled : true,
    voiceEnabled: typeof raw.voiceEnabled === "boolean" ? raw.voiceEnabled : true,
    hapticsEnabled: typeof raw.hapticsEnabled === "boolean" ? raw.hapticsEnabled : true,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : defaults.updatedAt,
  };
}

export function getActiveTargets(settings: UserSettings): ExerciseTargets {
  if (settings.customTargets) return { ...settings.customTargets };
  return { ...getLevelPreset(settings.level).targets };
}

export function createEmptyDayRecord(
  date: string,
  targets: ExerciseTargets,
  isRestDay: boolean
): DayRecord {
  return {
    date,
    counts: { ...EMPTY_COUNTS },
    targetsSnapshot: { ...targets },
    isRestDay,
    painStatus: "unchecked",
    notes: "",
    celebrated: false,
    updatedAt: new Date().toISOString(),
  };
}

export async function loadInitialData(): Promise<{
  settings: UserSettings;
  days: Record<string, DayRecord>;
  todayUndo: UndoEntry[];
}> {
  const db = await getDB();
  const rawSettings = await db.get("settings", "user");
  const settings = normalizeSettings(rawSettings);
  const needsMigrationSave =
    !rawSettings ||
    rawSettings.levelScaleVersion !== 2 ||
    typeof rawSettings.soundEnabled !== "boolean" ||
    typeof rawSettings.voiceEnabled !== "boolean";
  if (needsMigrationSave) {
    await db.put("settings", settings);
  }
  const allDays = await db.getAll("days");
  const days: Record<string, DayRecord> = {};
  for (const d of allDays) {
    days[d.date] = normalizeDayRecord(d, getActiveTargets(settings));
  }
  const today = toDateKey();
  const undoEntries = await db.getAllFromIndex("undo", "byDate", today);
  undoEntries.sort((a, b) => a.timestamp - b.timestamp);
  return { settings, days, todayUndo: undoEntries };
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  const db = await getDB();
  await db.put("settings", { ...settings, updatedAt: new Date().toISOString() });
}

export async function saveDayRecord(record: DayRecord): Promise<void> {
  const db = await getDB();
  await db.put("days", { ...record, updatedAt: new Date().toISOString() });
}

export async function deleteDayRecord(date: string): Promise<void> {
  const db = await getDB();
  await db.delete("days", date);
}

export async function pushUndoEntry(entry: UndoEntry): Promise<void> {
  const db = await getDB();
  await db.put("undo", entry);
  // Keep undo history tidy (max 40 entries per day)
  const existing = await db.getAllFromIndex("undo", "byDate", entry.date);
  if (existing.length > 40) {
    existing.sort((a, b) => a.timestamp - b.timestamp);
    const removeCount = existing.length - 40;
    const tx = db.transaction("undo", "readwrite");
    for (let i = 0; i < removeCount; i++) {
      await tx.store.delete(existing[i].id);
    }
    await tx.done;
  }
}

export async function removeUndoEntry(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("undo", id);
}

export async function clearUndoForDate(date: string): Promise<void> {
  const db = await getDB();
  const entries = await db.getAllFromIndex("undo", "byDate", date);
  const tx = db.transaction("undo", "readwrite");
  for (const e of entries) {
    await tx.store.delete(e.id);
  }
  await tx.done;
}

export async function buildExportPayload(): Promise<ExportPayload> {
  const db = await getDB();
  const settings = (await db.get("settings", "user")) ?? createDefaultSettings();
  const days = await db.getAll("days");
  days.sort((a, b) => a.date.localeCompare(b.date));
  return {
    app: "saitama-project",
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    settings,
    days,
  };
}

function sanitizePositiveNumber(value: unknown, fallback: number, isKm = false): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return isKm ? roundKm(n) : Math.round(n);
}

function sanitizeTargets(raw: unknown, fallback: ExerciseTargets): ExerciseTargets {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    pushups: Math.max(1, sanitizePositiveNumber(obj.pushups, fallback.pushups)),
    situps: Math.max(1, sanitizePositiveNumber(obj.situps, fallback.situps)),
    squats: Math.max(1, sanitizePositiveNumber(obj.squats, fallback.squats)),
    run: Math.max(0.1, sanitizePositiveNumber(obj.run, fallback.run, true)),
  };
}

function sanitizePainStatus(raw: unknown): PainStatus {
  if (raw === "none" || raw === "pain" || raw === "unchecked") return raw;
  return "unchecked";
}

function normalizeDayRecord(raw: unknown, fallbackTargets: ExerciseTargets): DayRecord {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const countsRaw =
    obj.counts && typeof obj.counts === "object"
      ? (obj.counts as Record<string, unknown>)
      : {};
  return {
    date: isValidDateKey(obj.date) ? obj.date : toDateKey(),
    counts: {
      pushups: sanitizePositiveNumber(countsRaw.pushups, 0),
      situps: sanitizePositiveNumber(countsRaw.situps, 0),
      squats: sanitizePositiveNumber(countsRaw.squats, 0),
      run: sanitizePositiveNumber(countsRaw.run, 0, true),
    },
    targetsSnapshot: sanitizeTargets(obj.targetsSnapshot, fallbackTargets),
    isRestDay: Boolean(obj.isRestDay),
    painStatus: sanitizePainStatus(obj.painStatus),
    notes: typeof obj.notes === "string" ? obj.notes.slice(0, 500) : "",
    celebrated: Boolean(obj.celebrated),
    updatedAt:
      typeof obj.updatedAt === "string" ? obj.updatedAt : new Date().toISOString(),
  };
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  payload?: ExportPayload;
}

export function validateImportJson(rawText: string): ValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { valid: false, error: "File is not valid JSON." };
  }

  if (!parsed || typeof parsed !== "object") {
    return { valid: false, error: "Expected a JSON object backup." };
  }

  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.days)) {
    return { valid: false, error: "Backup is missing the `days` array." };
  }

  const defaults = createDefaultSettings();
  const rawSettings =
    obj.settings && typeof obj.settings === "object"
      ? (obj.settings as Record<string, unknown>)
      : {};
  const isV2 = rawSettings.levelScaleVersion === 2;
  const level = isV2
    ? Math.max(
        1,
        Math.min(LEVEL_PRESETS.length, Math.round(Number(rawSettings.level) || defaults.level))
      )
    : mapLegacyLevel(Number(rawSettings.level) || defaults.level);
  const presetTargets = getLevelPreset(level).targets;
  const customTargets =
    rawSettings.customTargets && typeof rawSettings.customTargets === "object"
      ? sanitizeTargets(rawSettings.customTargets, presetTargets)
      : null;

  const weeklyRestDays = Array.isArray(rawSettings.weeklyRestDays)
    ? Array.from(
        new Set(
          rawSettings.weeklyRestDays
            .map(Number)
            .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
        )
      )
    : [];

  const settings: UserSettings = {
    id: "user",
    level,
    levelScaleVersion: 2,
    customTargets,
    weeklyRestDays,
    startDate: isValidDateKey(rawSettings.startDate)
      ? rawSettings.startDate
      : defaults.startDate,
    lastLevelUpDate: isValidDateKey(rawSettings.lastLevelUpDate)
      ? rawSettings.lastLevelUpDate
      : null,
    dismissedLevelUpForDate: isValidDateKey(rawSettings.dismissedLevelUpForDate)
      ? rawSettings.dismissedLevelUpForDate
      : null,
    soundEnabled:
      typeof rawSettings.soundEnabled === "boolean"
        ? rawSettings.soundEnabled
        : true,
    voiceEnabled:
      typeof rawSettings.voiceEnabled === "boolean"
        ? rawSettings.voiceEnabled
        : true,
    hapticsEnabled:
      typeof rawSettings.hapticsEnabled === "boolean"
        ? rawSettings.hapticsEnabled
        : true,
    updatedAt:
      typeof rawSettings.updatedAt === "string"
        ? rawSettings.updatedAt
        : new Date().toISOString(),
  };

  const fallbackTargets = customTargets ?? presetTargets;
  const seenDates = new Set<string>();
  const days: DayRecord[] = [];
  for (const item of obj.days) {
    if (!item || typeof item !== "object") continue;
    const itemDate = (item as Record<string, unknown>).date;
    if (!isValidDateKey(itemDate) || seenDates.has(itemDate)) continue;
    seenDates.add(itemDate);
    days.push(normalizeDayRecord(item, fallbackTargets));
  }
  days.sort((a, b) => a.date.localeCompare(b.date));

  return {
    valid: true,
    payload: {
      app: "saitama-project",
      version: EXPORT_VERSION,
      exportedAt:
        typeof obj.exportedAt === "string"
          ? obj.exportedAt
          : new Date().toISOString(),
      settings,
      days,
    },
  };
}

export async function applyImport(
  payload: ExportPayload,
  mode: "replace" | "merge"
): Promise<{ settings: UserSettings; days: Record<string, DayRecord> }> {
  const db = await getDB();

  if (mode === "replace") {
    const tx = db.transaction(["days", "settings", "undo"], "readwrite");
    await tx.objectStore("days").clear();
    await tx.objectStore("undo").clear();
    await tx.objectStore("settings").put(payload.settings);
    for (const day of payload.days) {
      await tx.objectStore("days").put(day);
    }
    await tx.done;

    const map: Record<string, DayRecord> = {};
    for (const day of payload.days) map[day.date] = day;
    return { settings: payload.settings, days: map };
  }

  // Merge: keep newer updatedAt per date
  const tx = db.transaction(["days", "settings"], "readwrite");
  const existingDays = await tx.objectStore("days").getAll();
  const map: Record<string, DayRecord> = {};
  for (const d of existingDays) map[d.date] = d;

  for (const incoming of payload.days) {
    const current = map[incoming.date];
    if (!current || incoming.updatedAt >= current.updatedAt) {
      map[incoming.date] = incoming;
      await tx.objectStore("days").put(incoming);
    }
  }

  const currentSettings = await tx.objectStore("settings").get("user");
  const nextSettings =
    !currentSettings || payload.settings.updatedAt >= currentSettings.updatedAt
      ? payload.settings
      : currentSettings;
  await tx.objectStore("settings").put(nextSettings);
  await tx.done;

  return { settings: nextSettings, days: map };
}

export async function resetAllData(): Promise<UserSettings> {
  const db = await getDB();
  const fresh = createDefaultSettings();
  const tx = db.transaction(["days", "settings", "undo"], "readwrite");
  await tx.objectStore("days").clear();
  await tx.objectStore("undo").clear();
  await tx.objectStore("settings").put(fresh);
  await tx.done;
  return fresh;
}
