import { ReportPeriod } from '../types/planner';

export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return toLocalDateKey(dt);
}

export function parseLocalDate(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatReadableDate(dateKey: string): string {
  const today = toLocalDateKey();
  const tomorrow = addDays(today, 1);
  const yesterday = addDays(today, -1);
  if (dateKey === today) return 'Today';
  if (dateKey === tomorrow) return 'Tomorrow';
  if (dateKey === yesterday) return 'Yesterday';
  return parseLocalDate(dateKey).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: parseLocalDate(dateKey).getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

export function formatLongDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function formatTime12h(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = parseInt(hStr, 10);
  const m = mStr || '00';
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${ampm}`;
}

export function formatDateTime(iso: string): string {
  const dt = new Date(iso);
  return dt.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getGreeting(hour: number = new Date().getHours()): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getDayShortLabels(): string[] {
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
}

export function formatAlarmDays(days: number[]): string {
  if (!days || days.length === 0) return 'Once';
  if (days.length === 7) return 'Every day';
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.join(',') === '1,2,3,4,5') return 'Weekdays';
  if (sorted.join(',') === '0,6') return 'Weekends';
  const labels = getDayShortLabels();
  return sorted.map((d) => labels[d]).join(', ');
}

export function calculateStreak(completedDates: string[]): number {
  if (!completedDates.length) return 0;
  const set = new Set(completedDates);
  const today = toLocalDateKey();
  const yesterday = addDays(today, -1);
  let cursor = set.has(today) ? today : set.has(yesterday) ? yesterday : '';
  if (!cursor) return 0;
  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function calculateBestStreak(completedDates: string[]): number {
  if (!completedDates.length) return 0;
  const sorted = [...new Set(completedDates)].sort();
  let best = 1;
  let current = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (addDays(sorted[i - 1], 1) === sorted[i]) {
      current += 1;
      if (current > best) best = current;
    } else {
      current = 1;
    }
  }
  return best;
}

export function getLastNDays(n: number): string[] {
  const today = toLocalDateKey();
  const result: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    result.push(addDays(today, -i));
  }
  return result;
}

export function getWeekDates(anchorDateKey: string, weekStartsOnMonday = true): string[] {
  const dt = parseLocalDate(anchorDateKey);
  const day = dt.getDay();
  const diff = weekStartsOnMonday ? (day === 0 ? -6 : 1 - day) : -day;
  const start = addDays(anchorDateKey, diff);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function getMonthGrid(year: number, month: number, weekStartsOnMonday = true): {
  dateKey: string;
  inMonth: boolean;
}[] {
  const firstOfMonth = new Date(year, month, 1);
  const firstDay = firstOfMonth.getDay();
  const lead = weekStartsOnMonday ? (firstDay === 0 ? 6 : firstDay - 1) : firstDay;
  const startDate = new Date(year, month, 1 - lead);
  const cells: { dateKey: string; inMonth: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const dt = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
    cells.push({
      dateKey: toLocalDateKey(dt),
      inMonth: dt.getMonth() === month,
    });
  }
  return cells;
}

export function isWithinPeriod(isoOrDateKey: string, period: ReportPeriod): boolean {
  const dt = isoOrDateKey.length === 10 ? parseLocalDate(isoOrDateKey) : new Date(isoOrDateKey);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const ts = dt.getTime();
  if (period === 'daily') {
    return ts >= todayStart && ts < todayStart + 86400000;
  }
  if (period === 'weekly') {
    return ts >= todayStart - 6 * 86400000;
  }
  return ts >= todayStart - 29 * 86400000;
}

export function getNextAlarmOccurrence(time: string, days: number[], enabled: boolean): string | null {
  if (!enabled) return null;
  const [hh, mm] = time.split(':').map(Number);
  const now = new Date();
  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, hh, mm, 0, 0);
    if (candidate.getTime() <= now.getTime()) continue;
    if (days.length === 0 || days.includes(candidate.getDay())) {
      const diffMs = candidate.getTime() - now.getTime();
      const totalMins = Math.round(diffMs / 60000);
      const hrs = Math.floor(totalMins / 60);
      const mins = totalMins % 60;
      if (hrs === 0) return `In ${Math.max(1, mins)}m`;
      if (hrs < 24) return `In ${hrs}h ${mins}m`;
      const dayLabel = candidate.toLocaleDateString('en-US', { weekday: 'short' });
      return `${dayLabel}, ${formatTime12h(time)}`;
    }
  }
  return null;
}
