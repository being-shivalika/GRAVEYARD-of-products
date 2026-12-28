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

export function parseDateKey(dateKey) {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatReadableDate(dateKey) {
  const dt = parseDateKey(dateKey);
  if (!dt) return dateKey || '—';
  return dt.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(value) {
  if (!value) return '—';
  const dt = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatTimeOnly(value) {
  if (!value) return '';
  const dt = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Returns the local YYYY-MM-DD key representing when a task was completed.
 * Prefers the persisted timezone-safe completedDate field and falls back to completedAt.
 */
export function getTaskCompletionDateKey(task) {
  if (task?.completedDate && /^\d{4}-\d{2}-\d{2}$/.test(task.completedDate)) {
    return task.completedDate;
  }
  if (task?.completedAt) {
    const dt = new Date(task.completedAt);
    if (!Number.isNaN(dt.getTime())) return getLocalDateKey(dt);
  }
  return task?.plannedDate || getLocalDateKey();
}

/**
 * Computes period metadata (key, bounds, label, sublabel, isCurrent) for any YYYY-MM-DD date
 * using the exact same Daily / Weekly (Mon–Sun) / Monthly boundaries as the planning system.
 */
export function getPeriodGroupMeta(dateKey, cycle = 'weekly', todayKey = getLocalDateKey()) {
  const dt = parseDateKey(dateKey) || new Date();
  const bounds = getPlanningBounds(cycle, dt);
  const currentBounds = getPlanningBounds(cycle, parseDateKey(todayKey) || new Date());
  const isCurrent = bounds.start === currentBounds.start;

  if (cycle === 'daily') {
    const isToday = dateKey === todayKey;
    const todayDt = parseDateKey(todayKey) || new Date();
    const yesterdayKey = getLocalDateKey(new Date(todayDt.getFullYear(), todayDt.getMonth(), todayDt.getDate() - 1));
    const isYesterday = dateKey === yesterdayKey;
    const title = isToday ? 'Today' : isYesterday ? 'Yesterday' : formatReadableDate(dateKey);
    const sublabel = isToday || isYesterday ? formatReadableDate(dateKey) : dateKey;
    return {
      key: bounds.start,
      start: bounds.start,
      end: bounds.end,
      label: title,
      sublabel,
      isCurrent,
    };
  }

  if (cycle === 'monthly') {
    return {
      key: bounds.start.slice(0, 7),
      start: bounds.start,
      end: bounds.end,
      label: isCurrent ? `${bounds.label} (This Month)` : bounds.label,
      sublabel: `${bounds.start} – ${bounds.end}`,
      isCurrent,
    };
  }

  // Weekly (Monday → Sunday)
  const startDt = parseDateKey(bounds.start);
  const endDt = parseDateKey(bounds.end);
  const sameYear = startDt && endDt && startDt.getFullYear() === endDt.getFullYear();
  const fullLabel =
    startDt && endDt
      ? `${startDt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) })} – ${endDt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`
      : bounds.label;

  return {
    key: bounds.start,
    start: bounds.start,
    end: bounds.end,
    label: isCurrent ? `This Week · ${bounds.label}` : `Week of ${fullLabel}`,
    sublabel: isCurrent ? fullLabel : `${bounds.start} – ${bounds.end}`,
    isCurrent,
  };
}

/**
 * Dynamically groups completed tasks according to the selected planningCycle
 * without altering the underlying task documents.
 */
export function groupCompletedTasksByCycle(completedTasks = [], cycle = 'weekly', todayKey = getLocalDateKey()) {
  const groups = new Map();

  for (const task of completedTasks) {
    const compDateKey = getTaskCompletionDateKey(task);
    const meta = getPeriodGroupMeta(compDateKey, cycle, todayKey);
    if (!groups.has(meta.key)) {
      groups.set(meta.key, { ...meta, tasks: [] });
    }
    groups.get(meta.key).tasks.push(task);
  }

  return [...groups.values()]
    .map((group) => ({
      ...group,
      tasks: [...group.tasks].sort((a, b) => {
        const ta = a.completedAt ? new Date(a.completedAt).getTime() : 0;
        const tb = b.completedAt ? new Date(b.completedAt).getTime() : 0;
        if (tb !== ta) return tb - ta;
        return getTaskCompletionDateKey(b).localeCompare(getTaskCompletionDateKey(a));
      }),
    }))
    .sort((a, b) => b.start.localeCompare(a.start));
}

export function formatMonthHeading(monthKey) {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return monthKey || 'Other';
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}
