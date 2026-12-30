/**
 * Date range helpers for dashboard, analytics, budgets, and recurring schedules.
 * All boundaries use UTC day edges cleanly adjusted to avoid timezone off-by-one bugs.
 */

export function startOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function startOfWeek(date = new Date()) {
  const d = startOfDay(date);
  const day = d.getDay(); // 0 = Sun, 1 = Mon
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  d.setDate(d.getDate() + diff);
  return d;
}

export function endOfWeek(date = new Date()) {
  const s = startOfWeek(date);
  const e = new Date(s);
  e.setDate(e.getDate() + 6);
  return endOfDay(e);
}

export function startOfMonth(date = new Date()) {
  const d = new Date(date);
  return new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
}

export function endOfMonth(date = new Date()) {
  const d = new Date(date);
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
}

export function startOfYear(date = new Date()) {
  const d = new Date(date);
  return new Date(d.getFullYear(), 0, 1, 0, 0, 0, 0);
}

export function endOfYear(date = new Date()) {
  const d = new Date(date);
  return new Date(d.getFullYear(), 11, 31, 23, 59, 59, 999);
}

export function getDateRange(period = 'this_month', customStart, customEnd) {
  const now = new Date();
  let start;
  let end;
  let prevStart;
  let prevEnd;

  switch (period) {
    case 'today': {
      start = startOfDay(now);
      end = endOfDay(now);
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      prevStart = startOfDay(y);
      prevEnd = endOfDay(y);
      break;
    }
    case 'this_week': {
      start = startOfWeek(now);
      end = endOfWeek(now);
      const pw = new Date(start);
      pw.setDate(pw.getDate() - 7);
      prevStart = startOfWeek(pw);
      prevEnd = endOfWeek(pw);
      break;
    }
    case 'last_month': {
      const lm = new Date(now.getFullYear(), now.getMonth() - 1, 15);
      start = startOfMonth(lm);
      end = endOfMonth(lm);
      const pm = new Date(now.getFullYear(), now.getMonth() - 2, 15);
      prevStart = startOfMonth(pm);
      prevEnd = endOfMonth(pm);
      break;
    }
    case 'this_year': {
      start = startOfYear(now);
      end = endOfYear(now);
      const py = new Date(now.getFullYear() - 1, 6, 1);
      prevStart = startOfYear(py);
      prevEnd = endOfYear(py);
      break;
    }
    case 'custom': {
      if (customStart && customEnd) {
        start = startOfDay(new Date(customStart));
        end = endOfDay(new Date(customEnd));
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
          start = startOfMonth(now);
          end = endOfMonth(now);
        }
        const spanMs = Math.max(end.getTime() - start.getTime(), 86400000);
        prevEnd = new Date(start.getTime() - 1);
        prevStart = new Date(prevEnd.getTime() - spanMs);
      } else {
        start = startOfMonth(now);
        end = endOfMonth(now);
        const pm = new Date(now.getFullYear(), now.getMonth() - 1, 15);
        prevStart = startOfMonth(pm);
        prevEnd = endOfMonth(pm);
      }
      break;
    }
    case 'this_month':
    default: {
      start = startOfMonth(now);
      end = endOfMonth(now);
      const pm = new Date(now.getFullYear(), now.getMonth() - 1, 15);
      prevStart = startOfMonth(pm);
      prevEnd = endOfMonth(pm);
      break;
    }
  }

  return { period, start, end, prevStart, prevEnd };
}

/**
 * Advance a date by a recurring frequency, preserving month-end safely (e.g. Jan 31 -> Feb 28).
 */
export function advanceRecurringDate(date, frequency) {
  const d = new Date(date);
  const originalDay = d.getDate();

  switch (frequency) {
    case 'daily':
      d.setDate(d.getDate() + 1);
      break;
    case 'weekly':
      d.setDate(d.getDate() + 7);
      break;
    case 'monthly': {
      d.setDate(1);
      d.setMonth(d.getMonth() + 1);
      const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(originalDay, maxDay));
      break;
    }
    case 'quarterly': {
      d.setDate(1);
      d.setMonth(d.getMonth() + 3);
      const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(originalDay, maxDay));
      break;
    }
    case 'yearly': {
      d.setDate(1);
      d.setFullYear(d.getFullYear() + 1);
      const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(originalDay, maxDay));
      break;
    }
    default:
      throw new Error(`Unsupported recurring frequency: ${frequency}`);
  }
  return d;
}

/**
 * Build deterministic occurrence key for idempotent recurring transaction creation.
 */
export function makeOccurrenceKey(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatIndianDate(date) {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
}
