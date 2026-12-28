import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../../data/archiveStore';
import { useWorld } from './WorldEffects';
import CharacterSprite from './CharacterSprite';
import { getLocalDateKey, getPlanningBounds, isTaskInPeriod } from '../../utils/dateUtils';
import { IconPlus, IconCheck, IconTrash, IconEdit, IconX } from '../ui/Icons';

const CYCLE_HEADING = {
  daily: "TODAY'S QUESTS",
  weekly: "THIS WEEK'S QUESTS",
  monthly: "THIS MONTH'S QUESTS",
};

function ChestIllustration({ ready = false }) {
  return (
    <svg
      viewBox="0 0 64 56"
      className={`w-14 h-12 shrink-0 transition-transform duration-300 ${ready ? 'scale-105' : ''}`}
      fill="none"
      aria-hidden="true"
    >
      {/* Subtle amber glow when close to reward */}
      {ready && <ellipse cx="32" cy="28" rx="26" ry="20" fill="#FCD34D" fillOpacity="0.24" />}
      {/* Chest body */}
      <rect x="10" y="24" width="44" height="24" rx="4" fill="#FFFFFF" stroke="#242424" strokeWidth="2.2" />
      {/* Chest lid */}
      <path d="M8 24c0-9 10-14 24-14s24 5 24 14H8Z" fill="#F0F0ED" stroke="#242424" strokeWidth="2.2" strokeLinejoin="round" />
      {/* Amber straps */}
      <rect x="18" y="12" width="5" height="36" fill="#FCD34D" stroke="#242424" strokeWidth="1.6" />
      <rect x="41" y="12" width="5" height="36" fill="#FCD34D" stroke="#242424" strokeWidth="1.6" />
      {/* Clasp */}
      <rect x="27" y="21" width="10" height="10" rx="2.5" fill="#D99543" stroke="#242424" strokeWidth="1.8" />
      <circle cx="32" cy="26" r="1.6" fill="#242424" />
    </svg>
  );
}

export default function QuestsPanel() {
  const {
    settings,
    tasks,
    projects,
    skills,
    rewards,
    rewardStats,
    addTask,
    updateTask,
    deleteTask,
    reorderTasks,
    confirm,
    pushToast,
  } = useArchive();
  const { celebrate } = useWorld();

  const cycle = ['daily', 'weekly', 'monthly'].includes(settings.planningCycle)
    ? settings.planningCycle
    : 'weekly';
  const bounds = useMemo(() => getPlanningBounds(cycle), [cycle]);

  const [filter, setFilter] = useState('all'); // all | pending | completed
  const [showAdd, setShowAdd] = useState(false);
  const [showVault, setShowVault] = useState(false);

  // Add / Edit state
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState('');
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [plannedDate, setPlannedDate] = useState(() => getLocalDateKey());
  const [saving, setSaving] = useState(false);

  const periodTasks = useMemo(
    () => tasks.filter((t) => isTaskInPeriod(t, cycle)),
    [tasks, cycle],
  );

  const visibleTasks = useMemo(() => {
    if (filter === 'pending') return periodTasks.filter((t) => !t.completed);
    if (filter === 'completed') return periodTasks.filter((t) => t.completed);
    return periodTasks;
  }, [periodTasks, filter]);

  const completedCount = periodTasks.filter((t) => t.completed).length;
  const totalCount = periodTasks.length;
  const remainingCount = totalCount - completedCount;
  const pct = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

  const projectMap = useMemo(() => new Map(projects.map((p) => [p._id, p])), [projects]);
  const activeProjects = useMemo(
    () => projects.filter((p) => !['Abandoned', 'Archived'].includes(p.status)),
    [projects],
  );

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setProjectId('');
    setSelectedSkills([]);
    setPlannedDate(getLocalDateKey());
    setShowAdd(false);
  };

  const openEdit = (t) => {
    setEditingId(t._id);
    setTitle(t.title || '');
    setDescription(t.description || '');
    setProjectId(t.projectId || '');
    setSelectedSkills(Array.isArray(t.skillNames) ? t.skillNames : []);
    setPlannedDate(t.plannedDate || getLocalDateKey());
    setShowAdd(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        projectId: projectId || null,
        skillNames: selectedSkills,
        plannedDate: plannedDate || getLocalDateKey(),
      };
      if (editingId) {
        await updateTask(editingId, payload);
        pushToast('Task updated', 'success');
      } else {
        await addTask(payload);
      }
      resetForm();
    } catch (err) {
      pushToast(err.message || 'Could not save task', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleComplete = async (task) => {
    try {
      const out = await updateTask(task._id, { completed: !task.completed });
      if (out?.newlyUnlocked?.length) {
        const relic = out.newlyUnlocked[0];
        celebrate({
          character: relic.itemKey || 'lantern',
          title: `Chest unlocked: ${relic.itemName}`,
          subtitle: `${relic.milestoneNumber} tasks completed.`,
        });
      }
    } catch (err) {
      pushToast(err.message || 'Could not update task', 'error');
    }
  };

  const handleMove = async (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= periodTasks.length) return;
    const swapped = [...periodTasks];
    const [moved] = swapped.splice(index, 1);
    swapped.splice(target, 0, moved);
    const otherIds = tasks.filter((t) => !periodTasks.some((p) => p._id === t._id)).map((t) => t._id);
    await reorderTasks([...swapped.map((t) => t._id), ...otherIds]);
  };

  const toggleSkillChip = (name) => {
    setSelectedSkills((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name],
    );
  };

  const rs = rewardStats || {
    totalCompleted: 0,
    streak: 0,
    completedThisMonth: 0,
    rewardStep: 5,
    progressToNext: 0,
    remainingToNext: 5,
  };

  return (
    <section className="rounded-[14px] bg-white border border-[var(--border-default)] p-6 sm:p-7 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#242424]">
              {CYCLE_HEADING[cycle]}
            </h2>
            <span className="px-2 py-0.5 rounded-[5px] bg-[#F0F0ED] border border-[#E8E7E3] font-mono text-[11px] text-[#5D5D59]">
              {bounds.label}
            </span>
          </div>
          <p className="text-[13.5px] text-[#777777]">Small steps. Real progress.</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex p-0.5 rounded-[8px] bg-[#F0F0ED] border border-[#E8E7E3] text-[12px]">
            {['all', 'pending', 'completed'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-2.5 h-7 rounded-[6px] capitalize cursor-pointer transition-colors ${
                  filter === f ? 'bg-[#242424] text-white font-semibold' : 'text-[#5D5D59] hover:text-[#242424]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => { resetForm(); setShowAdd(true); }}
            className="nb-btn-primary h-8 min-h-[34px] px-3 text-[12.5px]"
          >
            <IconPlus className="w-3.5 h-3.5" />
            <span>Add task</span>
          </button>
        </div>
      </div>

      {/* Add / Edit Task Form */}
      {showAdd && (
        <form onSubmit={handleSaveTask} className="rounded-[10px] bg-[#F8F8F6] border border-[#E8E7E3] p-5 space-y-3.5 animate-fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="nb-label">Task title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Revise SQL joins"
                className="nb-input"
                autoFocus
                required
              />
            </div>
            <div>
              <label className="nb-label">Planned date</label>
              <input
                type="date"
                value={plannedDate}
                onChange={(e) => setPlannedDate(e.target.value)}
                className="nb-input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="nb-label">Notes (optional)</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief details..."
                className="nb-input"
              />
            </div>
            <div>
              <label className="nb-label">Project (optional)</label>
              <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="nb-input">
                <option value="">None</option>
                {activeProjects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
              </select>
            </div>
          </div>

          {skills.length > 0 && (
            <div className="space-y-1.5">
              <span className="nb-label mb-0">Linked skills</span>
              <div className="flex flex-wrap gap-1.5">
                {skills.slice(0, 16).map((s) => {
                  const active = selectedSkills.includes(s.name);
                  return (
                    <button
                      key={s._id}
                      type="button"
                      onClick={() => toggleSkillChip(s.name)}
                      className={`px-2.5 py-1 rounded-[6px] text-[12px] border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#FEF3C7] border-[#D99543] text-[#5A3E0A] font-semibold'
                          : 'bg-white border-[#E8E7E3] text-[#5D5D59] hover:border-[#D99543]'
                      }`}
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={resetForm} className="nb-btn-ghost">Cancel</button>
            <button type="submit" disabled={saving} className="nb-btn-amber">
              {saving ? 'Saving...' : editingId ? 'Save task' : 'Add task'}
            </button>
          </div>
        </form>
      )}

      {/* Task List */}
      {visibleTasks.length === 0 ? (
        <div className="rounded-[10px] bg-[#F8F8F6] border border-dashed border-[#D0CEC7] py-8 px-4 text-center">
          <p className="text-[13.5px] text-[#777777]">
            {filter === 'completed'
              ? 'No completed tasks yet.'
              : filter === 'pending'
                ? 'Everything planned is done.'
                : 'No tasks for this period yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {visibleTasks.map((task) => {
            const linkedProj = task.projectId ? projectMap.get(task.projectId) : null;
            const periodIdx = periodTasks.findIndex((t) => t._id === task._id);
            return (
              <div
                key={task._id}
                className={`flex items-start gap-3 rounded-[10px] border px-4 py-3.5 transition-colors ${
                  task.completed
                    ? 'bg-[#ECF0E9]/45 border-[#C6D1BF]'
                    : 'bg-[#F8F8F6]/70 border-[#E8E7E3] hover:border-[#D99543]/70'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleToggleComplete(task)}
                  className={`mt-0.5 w-5 h-5 rounded-[5px] border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                    task.completed
                      ? 'bg-[#A5B49D] border-[#8FA086] text-white'
                      : 'bg-white border-[#D0CEC7] hover:border-[#D99543]'
                  }`}
                  aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                >
                  {task.completed && <IconCheck className="w-3.5 h-3.5" />}
                </button>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className={`text-[14px] font-medium ${task.completed ? 'line-through text-[#777777]' : 'text-[#242424]'}`}>
                    {task.title}
                  </div>
                  {task.description && (
                    <p className="text-[12.5px] text-[#777777] leading-snug">{task.description}</p>
                  )}
                  {(linkedProj || task.skillNames?.length > 0) && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {linkedProj && (
                        <Link
                          to={`/project/${linkedProj.slug}`}
                          className="px-2 py-0.5 rounded-[5px] bg-white border border-[#E8E7E3] text-[11px] font-medium text-[#242424] hover:border-[#D99543]"
                        >
                          {linkedProj.name}
                        </Link>
                      )}
                      {(task.skillNames || []).map((sn) => (
                        <span
                          key={sn}
                          className="px-2 py-0.5 rounded-[5px] bg-[#FEF3C7]/70 border border-[#F0D58C] text-[11px] text-[#5A3E0A]"
                        >
                          {sn}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  {filter === 'all' && periodTasks.length > 1 && (
                    <>
                      <button
                        type="button"
                        disabled={periodIdx <= 0}
                        onClick={() => handleMove(periodIdx, -1)}
                        className="w-7 h-7 rounded-[6px] text-[11px] text-[#96958F] hover:text-[#242424] hover:bg-white disabled:opacity-30 cursor-pointer"
                        title="Move up"
                        aria-label="Move up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={periodIdx >= periodTasks.length - 1}
                        onClick={() => handleMove(periodIdx, 1)}
                        className="w-7 h-7 rounded-[6px] text-[11px] text-[#96958F] hover:text-[#242424] hover:bg-white disabled:opacity-30 cursor-pointer"
                        title="Move down"
                        aria-label="Move down"
                      >
                        ↓
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(task)}
                    className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#777777] hover:text-[#242424] hover:bg-white cursor-pointer"
                    aria-label="Edit task"
                  >
                    <IconEdit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (await confirm({ title: `Delete "${task.title}"?`, message: '', confirmLabel: 'Delete', tone: 'danger' })) {
                        await deleteTask(task._id);
                      }
                    }}
                    className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#777777] hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)] cursor-pointer"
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

      {/* Progress & Consistency Reward Chest */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2 border-t border-[var(--border-light)]">
        {/* Progress Indicator */}
        <div className="md:col-span-7 rounded-[11px] bg-[#F8F8F6] border border-[#E8E7E3] p-5 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#777777]">
              Your Progress
            </span>
            <span className="font-mono text-[12.5px] font-semibold text-[#242424] tabular-nums">
              {completedCount} / {totalCount} COMPLETED
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-white border border-[#E8E7E3] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${pct}%`,
                backgroundColor: totalCount > 0 && completedCount === totalCount ? '#A5B49D' : '#D99543',
              }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#777777]">
            <span>{completedCount} completed · {remainingCount} remaining</span>
            <span className="tabular-nums">
              {rs.totalCompleted} total · {rs.streak}d streak · {rs.completedThisMonth} this month
            </span>
          </div>
        </div>

        {/* Consistency Chest */}
        <div className="md:col-span-5 rounded-[11px] bg-[#FFFBEB] border border-[#F0D58C] p-5 flex items-center gap-3.5">
          <ChestIllustration ready={rs.remainingToNext === 1} />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#242424]">Consistency Chest</span>
              {rewards.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowVault((v) => !v)}
                  className="text-[11px] font-semibold text-[#7A4A12] underline underline-offset-2 cursor-pointer"
                >
                  {rewards.length} unlocked
                </button>
              )}
            </div>
            <div className="h-1.5 rounded-full bg-white border border-[#F0D58C] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#D99543] transition-all duration-500"
                style={{ width: `${Math.round((rs.progressToNext / rs.rewardStep) * 100)}%` }}
              />
            </div>
            <p className="text-[12px] text-[#5A3E0A]">
              {rs.remainingToNext} / {rs.rewardStep} tasks until your next reward.
            </p>
          </div>
        </div>
      </div>

      {/* Expandable Unlocked Relics Shelf */}
      {showVault && rewards.length > 0 && (
        <div className="rounded-[10px] bg-[#F8F8F6] border border-[#E8E7E3] p-4 space-y-3 animate-fade-in">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#5D5D59]">
              Collected Rewards
            </span>
            <button type="button" onClick={() => setShowVault(false)} className="text-[#96958F] hover:text-[#242424] cursor-pointer">
              <IconX className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {rewards.map((r) => (
              <div key={r._id} className="rounded-[9px] bg-white border border-[#E8E7E3] p-3 text-center space-y-1">
                <CharacterSprite name={r.itemKey || 'lantern'} className="w-10 h-10 mx-auto" softShadow />
                <div className="text-[12px] font-semibold text-[#242424] truncate">{r.itemName}</div>
                <div className="font-mono text-[10px] text-[#96958F]">{r.milestoneNumber} tasks</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
