/**
 * Timezone-safe local calendar date helpers for Daily / Weekly / Monthly planning cycles.
 */

export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPlanningBounds(cycle = 'weekly', referenceDate = new Date()) {
  const y = referenceDate.getFullYear();
  const m = referenceDate.getMonth();
  const d = referenceDate.getDate();

  if (cycle === 'daily') {
    const key = getLocalDateKey(referenceDate);
    return {
      start: key,
      end: key,
      label: referenceDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
    };
  }

  if (cycle === 'monthly') {
    const first = new Date(y, m, 1);
    const last = new Date(y, m + 1, 0);
    return {
      start: getLocalDateKey(first),
      end: getLocalDateKey(last),
      label: first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
    };
  }

  // Weekly (Monday → Sunday)
  const dayOfWeek = referenceDate.getDay(); // 0=Sun..6=Sat
  const offsetToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(y, m, d + offsetToMonday);
  const sunday = new Date(y, m, d + offsetToMonday + 6);
  const fmt = (dt) => dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return {
    start: getLocalDateKey(monday),
    end: getLocalDateKey(sunday),
    label: `${fmt(monday)} – ${fmt(sunday)}`,
  };
}

export function isTaskInPeriod(task, cycle = 'weekly', referenceDate = new Date()) {
  const { start, end } = getPlanningBounds(cycle, referenceDate);
  const planned = task?.plannedDate || '';
  if (!planned) return false;
  if (planned >= start && planned <= end) return true;
  if (task.periodEndDate && task.periodEndDate >= start && planned <= end) return true;
  return false;
}

export function formatReadableDate(dateKey) {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey || '—';
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
