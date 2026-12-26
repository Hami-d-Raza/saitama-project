/**
 * Local-timezone date helpers using YYYY-MM-DD keys so workouts never shift
 * unexpectedly across UTC midnight.
 */

export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(dateKey: string, days: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + days);
  return toDateKey(dt);
}

export function diffDays(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey);
  const b = parseDateKey(toKey);
  const msPerDay = 86_400_000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

export function getWeekday(dateKey: string): number {
  return parseDateKey(dateKey).getDay();
}

export function formatDisplayDate(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return dt.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatFullDate(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return dt.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function formatMonthYear(year: number, monthIndex: number): string {
  const dt = new Date(year, monthIndex, 1, 12, 0, 0);
  return dt.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

export function getMonthGrid(year: number, monthIndex: number): Array<string | null> {
  const firstDay = new Date(year, monthIndex, 1, 12, 0, 0);
  const daysInMonth = new Date(year, monthIndex + 1, 0, 12, 0, 0).getDate();
  const leadingBlanks = firstDay.getDay(); // Sunday-first
  const cells: Array<string | null> = [];
  for (let i = 0; i < leadingBlanks; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(toDateKey(new Date(year, monthIndex, d, 12, 0, 0)));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function getDateRange(startKey: string, endKey: string): string[] {
  const result: string[] = [];
  if (startKey > endKey) return result;
  let cur = startKey;
  let guard = 0;
  while (cur <= endKey && guard < 4000) {
    result.push(cur);
    cur = addDays(cur, 1);
    guard++;
  }
  return result;
}

export function getWeekStartSunday(dateKey: string): string {
  const wd = getWeekday(dateKey);
  return addDays(dateKey, -wd);
}

export function isValidDateKey(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = parseDateKey(value);
  return toDateKey(parsed) === value;
}

export function getShortDayLabel(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return dt.toLocaleDateString(undefined, { weekday: "short" });
}

export function getDayNumber(dateKey: string): number {
  return Number(dateKey.slice(8, 10));
}
