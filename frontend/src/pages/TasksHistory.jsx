import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { useArchive } from '../data/archiveStore';
import {
  getLocalDateKey,
  getTaskCompletionDateKey,
  groupCompletedTasksByCycle,
  formatReadableDate,
  formatDateTime,
  formatTimeOnly,
  formatMonthHeading,
} from '../utils/dateUtils';
import PageHeader from '../Components/ui/PageHeader';
import Modal from '../Components/ui/Modal';
import EmptyState from '../Components/ui/EmptyState';
import SearchInput from '../Components/ui/SearchInput';
import StatusBadge from '../Components/ui/StatusBadge';
import InventoryPreview from '../Components/world/InventoryPreview';
import CharacterSprite from '../Components/world/CharacterSprite';
import {
  IconCheckSquare,
  IconCheck,
  IconBook,
  IconChevronDown,
  IconChevronRight,
  IconRestore,
  IconTrash,
  IconClock,
  IconSettings,
  IconEdit,
  IconPlus,
} from '../Components/ui/Icons';

const CYCLE_LABEL = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
};

const AUTOSAVE_DELAY_MS = 700;

export default function TasksHistory() {
  const {
    settings,
    tasks,
    dailyNotes,
    projects,
    skills,
    rewards,
    rewardStats,
    updateTask,
    deleteTask,
    saveDailyNote,
    deleteDailyNote,
    confirm,
    pushToast,
  } = useArchive();

  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'notes' ? 'notes' : 'tasks';

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.slice(1);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash]);

  const rs = rewardStats || {
    totalCompleted: 0,
    streak: 0,
    completedThisMonth: 0,
    rewardStep: 5,
    progressToNext: 0,
    remainingToNext: 5,
  };

  const cycle = ['daily', 'weekly', 'monthly'].includes(settings?.planningCycle)
    ? settings.planningCycle
    : 'weekly';

  const todayKey = useMemo(() => getLocalDateKey(), []);

  // Lookups for linked project and skill metadata
  const projectMap = useMemo(() => new Map(projects.map((p) => [p._id, p])), [projects]);
  const skillByName = useMemo(
    () => new Map(skills.map((s) => [s.name.toLowerCase(), s])),
    [skills],
  );

  // ===== COMPLETED TASKS STATE =====
  const [taskSearch, setTaskSearch] = useState('');
  const [expandedGroups, setExpandedGroups] = useState(() => new Set());
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [reopeningId, setReopeningId] = useState(null);

  const completedTasks = useMemo(
    () => tasks.filter((t) => Boolean(t.completed)),
    [tasks],
  );

  const activeTaskCount = useMemo(
    () => tasks.filter((t) => !t.completed).length,
    [tasks],
  );

  const filteredCompletedTasks = useMemo(() => {
    const q = taskSearch.trim().toLowerCase();
    if (!q) return completedTasks;
    return completedTasks.filter((t) => {
      const proj = t.projectId ? projectMap.get(t.projectId) : null;
      const hay = [
        t.title,
        t.description,
        proj?.name,
        ...(t.skillNames || []),
        t.plannedDate,
        t.completedDate,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [completedTasks, taskSearch, projectMap]);

  const groupedTasks = useMemo(
    () => groupCompletedTasksByCycle(filteredCompletedTasks, cycle, todayKey),
    [filteredCompletedTasks, cycle, todayKey],
  );

  // Ensure the most recent period group expands automatically on initial load or when switching cycles
  const prevCycleRef = useRef(cycle);
  const hasInitGroupsRef = useRef(false);
  useEffect(() => {
    if (groupedTasks.length === 0) return;
    if (!hasInitGroupsRef.current || prevCycleRef.current !== cycle) {
      hasInitGroupsRef.current = true;
      prevCycleRef.current = cycle;
      const currentOrFirst = groupedTasks.find((g) => g.isCurrent) || groupedTasks[0];
      setExpandedGroups(new Set([currentOrFirst.key]));
    }
  }, [cycle, groupedTasks]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t._id === selectedTaskId) || null,
    [tasks, selectedTaskId],
  );

  const toggleGroup = (key) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const expandAllGroups = () => {
    setExpandedGroups(new Set(groupedTasks.map((g) => g.key)));
  };

  const collapseAllGroups = () => {
    setExpandedGroups(new Set());
  };

  const handleReopenTask = async (task) => {
    setReopeningId(task._id);
    try {
      await updateTask(task._id, { completed: false });
      setSelectedTaskId((prev) => (prev === task._id ? null : prev));
      pushToast(
        task.plannedDate
          ? `Task reopened (${formatReadableDate(task.plannedDate)})`
          : 'Task reopened and returned to active list',
        'success',
      );
    } catch (err) {
      pushToast(err.message || 'Could not reopen task', 'error');
    } finally {
      setReopeningId(null);
    }
  };

  const handleDeleteTask = async (task) => {
    const ok = await confirm({
      title: `Delete "${task.title}"?`,
      message: 'This removes the task and its completion history permanently.',
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;
    await deleteTask(task._id);
    setSelectedTaskId((prev) => (prev === task._id ? null : prev));
  };

  // ===== NOTES HISTORY STATE (strictly independent of planningCycle) =====
  const [noteSearch, setNoteSearch] = useState('');
  const [pickerDate, setPickerDate] = useState(todayKey);
  const [editingNoteDate, setEditingNoteDate] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSaveState, setNoteSaveState] = useState('idle'); // idle | dirty | saving | saved | error
  const [expandedMonths, setExpandedMonths] = useState(() => new Set([todayKey.slice(0, 7)]));
  const noteTimerRef = useRef(null);
  const noteInFlightRef = useRef(false);

  const nonEmptyNotes = useMemo(
    () =>
      [...dailyNotes]
        .filter((n) => n && typeof n.date === 'string' && String(n.content || '').trim().length > 0)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [dailyNotes],
  );

  const filteredNotes = useMemo(() => {
    const q = noteSearch.trim().toLowerCase();
    if (!q) return nonEmptyNotes;
    return nonEmptyNotes.filter(
      (n) =>
        n.date.toLowerCase().includes(q) ||
        formatReadableDate(n.date).toLowerCase().includes(q) ||
        String(n.content || '').toLowerCase().includes(q),
    );
  }, [nonEmptyNotes, noteSearch]);

  const notesByMonth = useMemo(() => {
    const map = new Map();
    for (const note of filteredNotes) {
      const monthKey = note.date.slice(0, 7);
      if (!map.has(monthKey)) map.set(monthKey, []);
      map.get(monthKey).push(note);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredNotes]);

  const hasInitMonthsRef = useRef(false);
  useEffect(() => {
    if (notesByMonth.length === 0 || hasInitMonthsRef.current) return;
    hasInitMonthsRef.current = true;
    setExpandedMonths(new Set([notesByMonth[0][0]]));
  }, [notesByMonth]);

  const activeNoteRecord = useMemo(
    () => (editingNoteDate ? dailyNotes.find((n) => n.date === editingNoteDate) || null : null),
    [dailyNotes, editingNoteDate],
  );

  const isNoteDirty = editingNoteDate !== null && noteDraft !== (activeNoteRecord?.content || '');

  useEffect(() => {
    return () => {
      if (noteTimerRef.current) clearTimeout(noteTimerRef.current);
    };
  }, []);

  const persistEditingNote = useCallback(
    async (date, content, { showToast = false } = {}) => {
      if (!date || noteInFlightRef.current) return;
      const existing = dailyNotes.find((n) => n.date === date);
      if (!existing && !content.trim()) {
        setNoteSaveState('idle');
        return;
      }

      noteInFlightRef.current = true;
      setNoteSaveState('saving');
      try {
        await saveDailyNote(date, content);
        setNoteSaveState('saved');
        if (showToast) pushToast('Note saved', 'success');
      } catch (err) {
        setNoteSaveState('error');
        if (showToast) pushToast(err.message || 'Could not save note', 'error');
      } finally {
        noteInFlightRef.current = false;
      }
    },
    [dailyNotes, saveDailyNote, pushToast],
  );

  useEffect(() => {
    if (!editingNoteDate || !isNoteDirty) return;
    if (noteTimerRef.current) clearTimeout(noteTimerRef.current);
    noteTimerRef.current = setTimeout(() => {
      persistEditingNote(editingNoteDate, noteDraft);
    }, AUTOSAVE_DELAY_MS);
    return () => {
      if (noteTimerRef.current) clearTimeout(noteTimerRef.current);
    };
  }, [editingNoteDate, noteDraft, isNoteDirty, persistEditingNote]);

  const openNoteEditor = (date) => {
    if (!date) return;
    if (noteTimerRef.current) clearTimeout(noteTimerRef.current);
    const existing = dailyNotes.find((n) => n.date === date);
    setEditingNoteDate(date);
    setNoteDraft(existing?.content || '');
    setNoteSaveState(existing ? 'saved' : 'idle');
    setPickerDate(date);
  };

  const closeNoteEditor = async () => {
    if (noteTimerRef.current) clearTimeout(noteTimerRef.current);
    if (editingNoteDate && isNoteDirty) {
      await persistEditingNote(editingNoteDate, noteDraft);
    }
    setEditingNoteDate(null);
    setNoteDraft('');
    setNoteSaveState('idle');
  };

  const handleDeleteNote = async (date) => {
    const ok = await confirm({
      title: `Delete note for ${formatReadableDate(date)}?`,
      message: 'This permanently removes the daily note from your history.',
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;
    if (noteTimerRef.current) clearTimeout(noteTimerRef.current);
    await deleteDailyNote(date);
    if (editingNoteDate === date) {
      setEditingNoteDate(null);
      setNoteDraft('');
      setNoteSaveState('idle');
    }
  };

  const toggleMonth = (monthKey) => {
    setExpandedMonths((prev) => {
      const next = new Set(prev);
      if (next.has(monthKey)) next.delete(monthKey);
      else next.add(monthKey);
      return next;
    });
  };

  return (
    <div className="max-w-[1160px] mx-auto px-5 sm:px-7 lg:px-8 pt-7 pb-10 space-y-6">
      <PageHeader
        icon={activeTab === 'notes' ? IconBook : IconCheckSquare}
        eyebrow="History"
        character={activeTab === 'notes' ? 'cat' : 'lantern'}
        title={activeTab === 'notes' ? 'Daily Notes History.' : 'Completed Tasks.'}
        count={activeTab === 'notes' ? nonEmptyNotes.length : completedTasks.length}
        countTone="amber"
        subtitle={
          activeTab === 'notes'
            ? 'Your permanent calendar record of daily notes — independent of task planning.'
            : `${activeTaskCount} active in Overview · grouped dynamically by your ${CYCLE_LABEL[cycle].toLowerCase()} planning cycle.`
        }
        actions={
          <div className="inline-flex p-1 gap-1 rounded-[9px] bg-[#F0F0ED] border border-[#E8E7E3]">
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className={`h-8 px-3.5 rounded-[7px] text-[13px] cursor-pointer transition-colors ${
                activeTab === 'tasks'
                  ? 'bg-[#242424] text-white font-semibold'
                  : 'text-[#5D5D59] font-medium hover:text-[#242424]'
              }`}
            >
              Task History{' '}
              <span className="font-mono text-[11px] opacity-75 ml-1">{completedTasks.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setSearchParams({ tab: 'notes' })}
              className={`h-8 px-3.5 rounded-[7px] text-[13px] cursor-pointer transition-colors ${
                activeTab === 'notes'
                  ? 'bg-[#242424] text-white font-semibold'
                  : 'text-[#5D5D59] font-medium hover:text-[#242424]'
              }`}
            >
              Notes History{' '}
              <span className="font-mono text-[11px] opacity-75 ml-1">{nonEmptyNotes.length}</span>
            </button>
          </div>
        }
      />

      {activeTab === 'tasks' ? (
        /* ============================================================
           SECTION 1: COMPLETED TASKS HISTORY (Grouped by planningCycle)
           ============================================================ */
        <div className="space-y-4">
          {/* Controls bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SearchInput
              value={taskSearch}
              onChange={setTaskSearch}
              placeholder="Search completed tasks..."
              className="flex-1 min-w-[220px] max-w-sm"
            />

            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/settings"
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[7px] bg-[#F0F0ED] border border-[#E8E7E3] text-[12px] text-[#5D5D59] hover:border-[#D99543] hover:text-[#242424] transition-colors"
                title="Change grouping preference in Settings"
              >
                <IconSettings className="w-3.5 h-3.5" />
                <span>Grouping: <strong className="text-[#242424]">{CYCLE_LABEL[cycle]}</strong></span>
              </Link>

              {groupedTasks.length > 1 && (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={expandAllGroups}
                    className="nb-btn-ghost h-8 min-h-[32px] px-2.5 text-[12px]"
                  >
                    Expand all
                  </button>
                  <button
                    type="button"
                    onClick={collapseAllGroups}
                    className="nb-btn-ghost h-8 min-h-[32px] px-2.5 text-[12px]"
                  >
                    Collapse all
                  </button>
                </div>
              )}
            </div>
          </div>

          {groupedTasks.length === 0 ? (
            <EmptyState
              character="lantern"
              title={taskSearch.trim() ? 'No completed tasks matched.' : 'No completed tasks yet.'}
              message={
                taskSearch.trim()
                  ? 'Try a different keyword, skill, or date.'
                  : 'Check off tasks on the Overview and they will appear here automatically.'
              }
              actionLabel={taskSearch.trim() ? 'Clear search' : 'Go to Overview'}
              actionIcon={null}
              onAction={() => (taskSearch.trim() ? setTaskSearch('') : navigate('/'))}
            />
          ) : (
            <div className="space-y-3">
              {groupedTasks.map((group) => {
                const isOpen = Boolean(taskSearch.trim()) || expandedGroups.has(group.key);
                return (
                  <section
                    key={group.key}
                    className="rounded-[12px] bg-white border border-[var(--border-default)] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.key)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-3 px-5 py-3.5 bg-[#FAFAF8] hover:bg-[#F4F4F0] transition-colors cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {isOpen ? (
                          <IconChevronDown className="w-4 h-4 text-[#5D5D59] shrink-0" />
                        ) : (
                          <IconChevronRight className="w-4 h-4 text-[#5D5D59] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-[17px] font-semibold text-[#242424] truncate">
                              {group.label}
                            </span>
                            {group.isCurrent && (
                              <span className="px-2 py-0.5 rounded-[5px] bg-[#FEF3C7] border border-[#F0D58C] text-[10.5px] font-semibold text-[#5A3E0A]">
                                Current
                              </span>
                            )}
                          </div>
                          {group.sublabel && (
                            <div className="font-mono text-[11px] text-[#777777] mt-0.5">
                              {group.sublabel}
                            </div>
                          )}
                        </div>
                      </div>

                      <span className="px-2 py-0.5 rounded-[5px] bg-white border border-[#E8E7E3] font-mono text-[11px] text-[#5D5D59] tabular-nums shrink-0">
                        {group.tasks.length} {group.tasks.length === 1 ? 'task' : 'tasks'}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="divide-y divide-[var(--border-light)] border-t border-[var(--border-light)]">
                        {group.tasks.map((task) => {
                          const proj = task.projectId ? projectMap.get(task.projectId) : null;
                          const compDateKey = getTaskCompletionDateKey(task);
                          const compTime = task.completedAt ? formatTimeOnly(task.completedAt) : '';
                          return (
                            <div
                              key={task._id}
                              className="flex items-start justify-between gap-3 px-5 py-3.5 hover:bg-[#FFFBEB]/45 transition-colors"
                            >
                              <button
                                type="button"
                                onClick={() => setSelectedTaskId(task._id)}
                                className="flex items-start gap-3 min-w-0 flex-1 text-left cursor-pointer"
                              >
                                <span className="mt-0.5 w-5 h-5 rounded-[5px] bg-[#A5B49D] border border-[#8FA086] text-white flex items-center justify-center shrink-0">
                                  <IconCheck className="w-3.5 h-3.5" />
                                </span>
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="text-[14px] font-medium text-[#242424] hover:underline decoration-[#D99543] underline-offset-2">
                                    {task.title}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[#777777]">
                                    <span className="inline-flex items-center gap-1 font-mono">
                                      <IconClock className="w-3 h-3" />
                                      Completed {compDateKey}
                                      {compTime ? ` · ${compTime}` : ''}
                                    </span>
                                    {proj && (
                                      <span className="px-1.5 py-0.5 rounded-[4px] bg-[#F8F8F6] border border-[#E8E7E3] text-[#242424] font-medium">
                                        {proj.name}
                                      </span>
                                    )}
                                    {(task.skillNames || []).map((sn) => (
                                      <span
                                        key={sn}
                                        className="px-1.5 py-0.5 rounded-[4px] bg-[#FEF3C7]/70 border border-[#F0D58C] text-[#5A3E0A]"
                                      >
                                        {sn}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </button>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={reopeningId === task._id}
                                  onClick={() => handleReopenTask(task)}
                                  className="nb-btn-ghost h-7 min-h-[28px] px-2 text-[11.5px]"
                                  title="Reopen task and return it to active list"
                                >
                                  <IconRestore className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">Reopen</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTask(task)}
                                  className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#96958F] hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)] cursor-pointer"
                                  aria-label="Delete task"
                                >
                                  <IconTrash className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* ============================================================
           SECTION 2: DAILY NOTES HISTORY (Calendar dates, independent of planningCycle)
           ============================================================ */
        <div className="space-y-4">
          {/* Controls bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SearchInput
              value={noteSearch}
              onChange={setNoteSearch}
              placeholder="Search notes or dates..."
              className="flex-1 min-w-[220px] max-w-sm"
            />

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={pickerDate}
                onChange={(e) => setPickerDate(e.target.value || todayKey)}
                className="nb-input h-9 min-h-[38px] text-[13px] w-[162px]"
                aria-label="Jump to note date"
              />
              <button
                type="button"
                onClick={() => openNoteEditor(pickerDate || todayKey)}
                className="nb-btn-primary h-9 min-h-[36px] px-3 text-[12.5px]"
              >
                {dailyNotes.some((n) => n.date === (pickerDate || todayKey)) ? (
                  <>
                    <IconEdit className="w-3.5 h-3.5" />
                    <span>Open note</span>
                  </>
                ) : (
                  <>
                    <IconPlus className="w-3.5 h-3.5" />
                    <span>Write note</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {notesByMonth.length === 0 ? (
            <EmptyState
              character="cat"
              title={noteSearch.trim() ? 'No notes matched.' : "Leave a record of today's thoughts."}
              message={
                noteSearch.trim()
                  ? 'Try searching for another word or calendar date.'
                  : 'Write a note for today on the Overview or pick any date above to start your journal.'
              }
              actionLabel={noteSearch.trim() ? 'Clear search' : "Open Today's Note"}
              actionIcon={noteSearch.trim() ? null : undefined}
              onAction={
                noteSearch.trim()
                  ? () => setNoteSearch('')
                  : () => openNoteEditor(todayKey)
              }
            />
          ) : (
            <div className="space-y-3">
              {notesByMonth.map(([monthKey, monthNotes]) => {
                const isOpen = Boolean(noteSearch.trim()) || expandedMonths.has(monthKey);
                return (
                  <section
                    key={monthKey}
                    className="rounded-[12px] bg-white border border-[var(--border-default)] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleMonth(monthKey)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-3 px-5 py-3.5 bg-[#FAFAF8] hover:bg-[#F4F4F0] transition-colors cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        {isOpen ? (
                          <IconChevronDown className="w-4 h-4 text-[#5D5D59] shrink-0" />
                        ) : (
                          <IconChevronRight className="w-4 h-4 text-[#5D5D59] shrink-0" />
                        )}
                        <span className="font-display text-[17px] font-semibold text-[#242424]">
                          {formatMonthHeading(monthKey)}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-[5px] bg-white border border-[#E8E7E3] font-mono text-[11px] text-[#5D5D59] tabular-nums">
                        {monthNotes.length} {monthNotes.length === 1 ? 'note' : 'notes'}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="divide-y divide-[var(--border-light)] border-t border-[var(--border-light)]">
                        {monthNotes.map((note) => (
                          <div
                            key={note.date}
                            className="flex items-start justify-between gap-3 px-5 py-4 hover:bg-[#FFFBEB]/45 transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => openNoteEditor(note.date)}
                              className="min-w-0 flex-1 text-left space-y-1.5 cursor-pointer"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[13.5px] font-semibold text-[#242424]">
                                  {note.date === todayKey ? 'Today' : formatReadableDate(note.date)}
                                </span>
                                <span className="font-mono text-[11px] text-[#777777]">
                                  {note.date}
                                </span>
                                {note.updatedAt && (
                                  <span className="text-[11px] text-[#96958F]">
                                    · Updated {formatDateTime(note.updatedAt)}
                                  </span>
                                )}
                              </div>
                              <p className="text-[13.5px] text-[#5D5D59] leading-relaxed whitespace-pre-wrap line-clamp-3">
                                {note.content}
                              </p>
                            </button>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => openNoteEditor(note.date)}
                                className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#777777] hover:text-[#242424] hover:bg-white cursor-pointer"
                                aria-label="Edit note"
                                title="Reopen and edit note"
                              >
                                <IconEdit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteNote(note.date)}
                                className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#96958F] hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)] cursor-pointer"
                                aria-label="Delete note"
                                title="Delete note"
                              >
                                <IconTrash className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          INVENTORY & COLLECTED REWARDS (Always below Task / Notes history)
          ============================================================ */}
      <div className="space-y-6 pt-2 border-t border-[var(--border-default)]">
        <div id="inventory" className="scroll-mt-6">
          <InventoryPreview />
        </div>

        <section
          id="rewards"
          className="scroll-mt-6 rounded-[14px] bg-white border border-[var(--border-default)] p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-[20px] font-semibold tracking-[-0.02em] text-[#242424]">
                  COLLECTED REWARDS
                </h2>
                <span className="px-2 py-0.5 rounded-[5px] bg-[#FEF3C7] border border-[#F0D58C] font-mono text-[11px] font-semibold text-[#5A3E0A] tabular-nums">
                  {rewards.length}
                </span>
              </div>
              <p className="text-[12.5px] text-[#777777]">
                {rs.totalCompleted} completed · {rs.streak}d streak · {rs.remainingToNext} / {rs.rewardStep} tasks until next reward
              </p>
            </div>

            <div className="w-full sm:w-44 h-2 rounded-full bg-[#F0F0ED] border border-[#E8E7E3] overflow-hidden shrink-0">
              <div
                className="h-full rounded-full bg-[#D99543] transition-all duration-500"
                style={{ width: `${Math.round((rs.progressToNext / rs.rewardStep) * 100)}%` }}
              />
            </div>
          </div>

          {rewards.length === 0 ? (
            <div className="rounded-[10px] bg-[#F8F8F6] border border-dashed border-[#D0CEC7] py-6 px-4 text-center">
              <p className="text-[13px] text-[#5D5D59]">
                Complete {rs.rewardStep} tasks to unlock your first reward.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {rewards.map((r) => (
                <div
                  key={r._id}
                  className="rounded-[10px] bg-[#F8F8F6] border border-[#E8E7E3] p-3.5 text-center space-y-1.5 hover:border-[#D99543] transition-colors"
                >
                  <CharacterSprite name={r.itemKey || 'lantern'} className="w-11 h-11 mx-auto" softShadow />
                  <div className="text-[12.5px] font-semibold text-[#242424] truncate">{r.itemName}</div>
                  {r.description && (
                    <p className="text-[11px] text-[#777777] line-clamp-2 leading-snug">{r.description}</p>
                  )}
                  <div className="font-mono text-[10.5px] text-[#7A4A12]">
                    {r.milestoneNumber} tasks
                    {r.unlockedAt ? ` · ${formatReadableDate(getLocalDateKey(new Date(r.unlockedAt))).split(',')[0]}` : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* ============================================================
          TASK INSPECTION MODAL
          ============================================================ */}
      <Modal
        open={Boolean(selectedTask)}
        onClose={() => setSelectedTaskId(null)}
        title={selectedTask?.title || 'Task details'}
        subtitle={
          selectedTask
            ? `Planned for ${formatReadableDate(selectedTask.plannedDate)}${
                selectedTask.periodEndDate ? ` – ${formatReadableDate(selectedTask.periodEndDate)}` : ''
              }`
            : ''
        }
        icon={IconCheckSquare}
        tone="sage"
        size="md"
      >
        {selectedTask && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status="Completed" />
              <span className="font-mono text-[11.5px] text-[#5D5D59]">
                Completed {formatDateTime(selectedTask.completedAt || getTaskCompletionDateKey(selectedTask))}
              </span>
            </div>

            {selectedTask.description && (
              <div className="space-y-1">
                <div className="nb-label mb-0">Description</div>
                <p className="text-[14px] text-[#242424] leading-relaxed whitespace-pre-wrap rounded-[9px] bg-[#F8F8F6] border border-[#E8E7E3] p-3.5">
                  {selectedTask.description}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <DetailRow
                label="Original planned date"
                value={
                  selectedTask.periodEndDate
                    ? `${selectedTask.plannedDate} – ${selectedTask.periodEndDate}`
                    : `${formatReadableDate(selectedTask.plannedDate)} (${selectedTask.plannedDate})`
                }
              />
              <DetailRow
                label="Created"
                value={formatDateTime(selectedTask.createdAt)}
              />
              <DetailRow
                label="Completion date"
                value={getTaskCompletionDateKey(selectedTask)}
              />
              <DetailRow
                label="Completed timestamp"
                value={formatDateTime(selectedTask.completedAt)}
              />
            </div>

            {/* Associated Project */}
            {selectedTask.projectId && (
              <div className="space-y-1">
                <div className="nb-label mb-0">Associated project</div>
                {(() => {
                  const proj = projectMap.get(selectedTask.projectId);
                  if (!proj) {
                    return <div className="text-[13px] text-[#777777]">Linked project is no longer available.</div>;
                  }
                  return (
                    <Link
                      to={`/project/${proj.slug}`}
                      onClick={() => setSelectedTaskId(null)}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[7px] bg-[#F8F8F6] border border-[#E8E7E3] text-[13px] font-medium text-[#242424] hover:border-[#D99543]"
                    >
                      <span>{proj.name}</span>
                      <StatusBadge status={proj.status} />
                    </Link>
                  );
                })()}
              </div>
            )}

            {/* Associated Skills */}
            {selectedTask.skillNames?.length > 0 && (
              <div className="space-y-1.5">
                <div className="nb-label mb-0">Associated skills</div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedTask.skillNames.map((sn) => {
                    const matched = skillByName.get(sn.toLowerCase());
                    return matched ? (
                      <Link
                        key={sn}
                        to={`/toolbox?skill=${encodeURIComponent(matched._id)}`}
                        onClick={() => setSelectedTaskId(null)}
                        className="px-2.5 py-1 rounded-[6px] bg-[#FEF3C7]/70 border border-[#F0D58C] text-[12px] font-medium text-[#5A3E0A] hover:border-[#D99543]"
                      >
                        {sn}
                      </Link>
                    ) : (
                      <span
                        key={sn}
                        className="px-2.5 py-1 rounded-[6px] bg-[#FEF3C7]/70 border border-[#F0D58C] text-[12px] text-[#5A3E0A]"
                      >
                        {sn}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Prior Completion / Reopen History */}
            {Array.isArray(selectedTask.completionHistory) && selectedTask.completionHistory.length > 1 && (
              <div className="space-y-1.5">
                <div className="nb-label mb-0">Completion history</div>
                <div className="rounded-[9px] bg-[#F8F8F6] border border-[#E8E7E3] divide-y divide-[#E8E7E3]">
                  {[...selectedTask.completionHistory].reverse().map((entry, i) => (
                    <div key={`${entry.completedAt}-${i}`} className="px-3 py-2 text-[12px] text-[#5D5D59] flex flex-wrap justify-between gap-2">
                      <span className="font-mono text-[#242424]">
                        Completed {formatDateTime(entry.completedAt)}
                      </span>
                      {entry.reopenedAt && (
                        <span className="font-mono text-[#777777]">
                          Reopened {formatDateTime(entry.reopenedAt)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-light)]">
              <button
                type="button"
                onClick={() => handleDeleteTask(selectedTask)}
                className="nb-btn-ghost text-[12.5px] text-[#7B2F2F] hover:bg-[#F8EFEF]"
              >
                <IconTrash className="w-3.5 h-3.5" />
                <span>Delete task</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTaskId(null)}
                  className="nb-btn-secondary"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={reopeningId === selectedTask._id}
                  onClick={() => handleReopenTask(selectedTask)}
                  className="nb-btn-primary"
                >
                  <IconRestore className="w-3.5 h-3.5" />
                  <span>{reopeningId === selectedTask._id ? 'Reopening...' : 'Reopen task'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* ============================================================
          DAILY NOTE EDITOR MODAL
          ============================================================ */}
      <Modal
        open={Boolean(editingNoteDate)}
        onClose={closeNoteEditor}
        title={
          editingNoteDate === todayKey
            ? "Today's Note"
            : formatReadableDate(editingNoteDate || '')
        }
        subtitle={editingNoteDate || ''}
        icon={IconBook}
        tone="butter"
        size="md"
      >
        {editingNoteDate && (
          <div className="space-y-4">
            <textarea
              rows={8}
              value={noteDraft}
              onChange={(e) => {
                setNoteDraft(e.target.value);
                setNoteSaveState('dirty');
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  if (noteTimerRef.current) clearTimeout(noteTimerRef.current);
                  persistEditingNote(editingNoteDate, noteDraft, { showToast: true });
                }
              }}
              placeholder="Write your note for this day..."
              className="nb-input min-h-[190px] resize-y text-[14px] leading-relaxed"
              autoFocus
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <span
                className={
                  noteSaveState === 'error'
                    ? 'text-[#7B2F2F] font-medium'
                    : noteSaveState === 'saved'
                      ? 'text-[#364430]'
                      : 'text-[#777777]'
                }
              >
                {noteSaveState === 'saving'
                  ? 'Saving...'
                  : noteSaveState === 'error'
                    ? 'Save failed — click Save to retry'
                    : noteSaveState === 'dirty'
                      ? 'Unsaved changes'
                      : activeNoteRecord?.updatedAt
                        ? `Last saved ${formatDateTime(activeNoteRecord.updatedAt)}`
                        : 'Saves automatically as you type'}
              </span>
              {activeNoteRecord?.createdAt && (
                <span className="font-mono text-[11px] text-[#96958F]">
                  Created {formatDateTime(activeNoteRecord.createdAt)}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-light)]">
              {activeNoteRecord ? (
                <button
                  type="button"
                  onClick={() => handleDeleteNote(editingNoteDate)}
                  className="nb-btn-ghost text-[12.5px] text-[#7B2F2F] hover:bg-[#F8EFEF]"
                >
                  <IconTrash className="w-3.5 h-3.5" />
                  <span>Delete note</span>
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button type="button" onClick={closeNoteEditor} className="nb-btn-secondary">
                  Close
                </button>
                <button
                  type="button"
                  disabled={noteSaveState === 'saving' || (!isNoteDirty && noteSaveState !== 'error')}
                  onClick={() => {
                    if (noteTimerRef.current) clearTimeout(noteTimerRef.current);
                    persistEditingNote(editingNoteDate, noteDraft, { showToast: true });
                  }}
                  className="nb-btn-primary"
                >
                  <IconCheck className="w-3.5 h-3.5" />
                  <span>{noteSaveState === 'saving' ? 'Saving...' : 'Save note'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="rounded-[8px] bg-[#F8F8F6] border border-[#E8E7E3] px-3 py-2.5">
      <div className="text-[11px] font-medium uppercase tracking-[0.05em] text-[#777777]">
        {label}
      </div>
      <div className="text-[13px] font-medium text-[#242424] mt-0.5 break-words">
        {value || '—'}
      </div>
    </div>
  );
}
