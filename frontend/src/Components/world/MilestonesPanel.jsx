import { useState } from 'react';
import { useArchive } from '../../data/archiveStore';
import { useWorld } from './WorldEffects';
import { formatDate } from '../../types/constants';
import { IconPlus, IconCheck, IconTrash, IconChevronDown } from '../ui/Icons';

/**
 * Self-explaining, backend-persisted Goals & Milestones journal panel.
 * Persists directly to `user.settings.goals` via existing `/api/auth/me` PATCH.
 */
export default function MilestonesPanel() {
  const { settings, updateSettings, pushToast } = useArchive();
  const { celebrate } = useWorld();

  const goals = Array.isArray(settings.goals) ? settings.goals : [];

  const [showGuide, setShowGuide] = useState(false);
  const [addingGoal, setAddingGoal] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalDesc, setGoalDesc] = useState('');
  const [goalDate, setGoalDate] = useState('');

  const [activeGoalForMs, setActiveGoalForMs] = useState(null);
  const [msTitle, setMsTitle] = useState('');
  const [msDesc, setMsDesc] = useState('');
  const [msDate, setMsDate] = useState('');

  const saveGoals = async (nextGoals) => {
    await updateSettings({ goals: nextGoals });
  };

  const handleAddGoal = async (e) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    const newGoal = {
      id: `goal-${Date.now()}`,
      title: goalTitle.trim(),
      description: goalDesc.trim(),
      targetDate: goalDate,
      milestones: [],
    };
    await saveGoals([newGoal, ...goals]);
    setGoalTitle('');
    setGoalDesc('');
    setGoalDate('');
    setAddingGoal(false);
    setActiveGoalForMs(newGoal.id);
    pushToast('Goal added to your notebook', 'success');
  };

  const handleDeleteGoal = async (goalId) => {
    await saveGoals(goals.filter((g) => g.id !== goalId));
    pushToast('Goal removed', 'success');
  };

  const handleAddMilestone = async (e, goalId) => {
    e.preventDefault();
    if (!msTitle.trim()) return;
    const next = goals.map((g) => {
      if (g.id !== goalId) return g;
      return {
        ...g,
        milestones: [
          ...(g.milestones || []),
          {
            id: `ms-${Date.now()}`,
            title: msTitle.trim(),
            description: msDesc.trim(),
            targetDate: msDate,
            completed: false,
            completedAt: '',
          },
        ],
      };
    });
    await saveGoals(next);
    setMsTitle('');
    setMsDesc('');
    setMsDate('');
    pushToast('Milestone checkpoint added', 'success');
  };

  const handleToggleMilestone = async (goalId, msId) => {
    let justCompletedTitle = '';
    const next = goals.map((g) => {
      if (g.id !== goalId) return g;
      const updated = (g.milestones || []).map((m) => {
        if (m.id !== msId) return m;
        const willComplete = !m.completed;
        if (willComplete) justCompletedTitle = m.title;
        return {
          ...m,
          completed: willComplete,
          completedAt: willComplete ? new Date().toISOString().split('T')[0] : '',
        };
      });
      return { ...g, milestones: updated };
    });
    await saveGoals(next);
    if (justCompletedTitle) {
      celebrate({
        character: 'cat',
        title: 'Checkpoint complete.',
        subtitle: justCompletedTitle,
      });
    }
  };

  const handleDeleteMilestone = async (goalId, msId) => {
    const next = goals.map((g) => {
      if (g.id !== goalId) return g;
      return { ...g, milestones: (g.milestones || []).filter((m) => m.id !== msId) };
    });
    await saveGoals(next);
  };

  return (
    <section id="milestones" className="rounded-[12px] bg-white border border-[var(--border-default)] p-6 space-y-5">
      {/* Header + Info Toggle */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 max-w-xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-[22px] font-semibold text-[var(--ink-primary)] tracking-[-0.02em] leading-tight">
              Your progress, one milestone at a time.
            </h2>
            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-[#FEF3C7] border border-[#F0D58C] text-[11px] font-semibold text-[#5A3E0A] hover:bg-[#FDE68A] transition-colors cursor-pointer"
              aria-expanded={showGuide}
            >
              <span>How it works</span>
              <IconChevronDown className={`w-3 h-3 transition-transform ${showGuide ? 'rotate-180' : ''}`} />
            </button>
          </div>
          <p className="text-[13.5px] text-[var(--ink-secondary)] leading-relaxed">
            Break big goals into small checkpoints and mark them done as you go.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddingGoal((v) => !v)}
          className="nb-btn-primary"
        >
          <IconPlus className="w-3.5 h-3.5" />
          <span>{addingGoal ? 'Close' : 'New Goal'}</span>
        </button>
      </div>

      {/* Expandable 4-step explanation */}
      {showGuide && (
        <div className="rounded-[10px] bg-[#F8F8F6] border border-[var(--border-default)] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in">
          {[
            { n: '1', t: 'Set a goal', d: 'Define something concrete you want to accomplish.' },
            { n: '2', t: 'Create milestones', d: 'Break that goal into smaller, measurable checkpoints.' },
            { n: '3', t: 'Update your progress', d: 'Check off milestones as you genuinely complete them.' },
            { n: '4', t: 'Review your journey', d: 'See completed steps, remaining work and target dates.' },
          ].map((step) => (
            <div key={step.n} className="space-y-1">
              <div className="inline-flex items-center justify-center w-6 h-6 rounded-[6px] bg-[#FCD34D] text-[#242424] text-[11px] font-bold">
                {step.n}
              </div>
              <div className="text-[13px] font-semibold text-[var(--ink-primary)] pt-0.5">{step.t}</div>
              <p className="text-[12px] text-[var(--ink-secondary)] leading-relaxed">{step.d}</p>
            </div>
          ))}
        </div>
      )}

      {/* New Goal Form */}
      {addingGoal && (
        <form
          onSubmit={handleAddGoal}
          className="rounded-[10px] bg-[#F8F8F6] border border-[var(--border-default)] p-5 space-y-3.5 animate-fade-in"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="nb-label">Goal title *</label>
              <input
                type="text"
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                placeholder="e.g., Build and launch Wimble"
                className="nb-input"
                autoFocus
                required
              />
            </div>
            <div>
              <label className="nb-label">Target date</label>
              <input
                type="date"
                value={goalDate}
                onChange={(e) => setGoalDate(e.target.value)}
                className="nb-input"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="nb-label">Short description (optional)</label>
              <input
                type="text"
                value={goalDesc}
                onChange={(e) => setGoalDesc(e.target.value)}
                placeholder="Why this goal matters to you right now"
                className="nb-input"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddingGoal(false)} className="nb-btn-ghost">Cancel</button>
            <button type="submit" className="nb-btn-amber">Save Goal</button>
          </div>
        </form>
      )}

      {/* Empty State */}
      {goals.length === 0 ? (
        <div className="rounded-[10px] bg-[#F8F8F6] border border-dashed border-[var(--border-strong)] p-6">
          <p className="text-[13.5px] text-[var(--ink-secondary)]">
            No goals yet. Set a goal and break it into smaller checkpoints you can track over time.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {goals.map((goal) => {
            const list = goal.milestones || [];
            const done = list.filter((m) => m.completed).length;
            const pct = list.length ? Math.round((done / list.length) * 100) : 0;
            const isAddingHere = activeGoalForMs === goal.id;

            return (
              <div
                key={goal.id}
                className="rounded-[11px] bg-[#F8F8F6] border border-[var(--border-default)] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[15.5px] font-semibold text-[var(--ink-primary)]">{goal.title}</h3>
                      {goal.targetDate && (
                        <span className="px-2 py-0.5 rounded-[5px] bg-white border border-[var(--border-default)] font-mono text-[11px] text-[var(--ink-muted)]">
                          Target {formatDate(goal.targetDate)}
                        </span>
                      )}
                    </div>
                    {goal.description && (
                      <p className="text-[13px] text-[var(--ink-secondary)]">{goal.description}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2.5 py-1 rounded-[6px] bg-[#FEF3C7] border border-[#F0D58C] text-[12px] font-semibold text-[#5A3E0A] tabular-nums">
                      {done} / {list.length} done
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteGoal(goal.id)}
                      className="w-8 h-8 flex items-center justify-center rounded-[7px] text-[var(--ink-muted)] hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)] cursor-pointer transition-colors"
                      title="Remove goal"
                      aria-label="Remove goal"
                    >
                      <IconTrash className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-2 rounded-full bg-white border border-[var(--border-default)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: pct === 100 && list.length > 0 ? '#A5B49D' : '#D99543',
                    }}
                  />
                </div>

                {/* Milestone Checkpoints */}
                {list.length > 0 && (
                  <div className="space-y-2">
                    {list.map((m) => (
                      <div
                        key={m.id}
                        className={`flex items-start justify-between gap-3 rounded-[9px] border px-3.5 py-3 transition-colors ${
                          m.completed
                            ? 'bg-[#ECF0E9]/60 border-[#C6D1BF]'
                            : 'bg-white border-[var(--border-default)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleMilestone(goal.id, m.id)}
                          className="flex items-start gap-3 text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <span
                            className={`mt-0.5 w-5 h-5 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${
                              m.completed
                                ? 'bg-[#A5B49D] border-[#8FA086] text-white'
                                : 'bg-white border-[var(--border-strong)] hover:border-[#D99543]'
                            }`}
                          >
                            {m.completed && <IconCheck className="w-3.5 h-3.5" />}
                          </span>
                          <div className="min-w-0">
                            <div
                              className={`text-[13.5px] font-medium ${
                                m.completed ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink-primary)]'
                              }`}
                            >
                              {m.title}
                            </div>
                            {m.description && (
                              <div className="text-[12px] text-[var(--ink-secondary)] mt-0.5">{m.description}</div>
                            )}
                            {(m.targetDate || m.completedAt) && (
                              <div className="font-mono text-[11px] text-[var(--ink-muted)] mt-1">
                                {m.completed && m.completedAt
                                  ? `Completed ${formatDate(m.completedAt)}`
                                  : `Due ${formatDate(m.targetDate)}`}
                              </div>
                            )}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMilestone(goal.id, m.id)}
                          className="w-7 h-7 flex items-center justify-center rounded-[6px] text-[var(--ink-faint)] hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)] cursor-pointer shrink-0 transition-colors"
                          aria-label="Delete milestone"
                        >
                          <IconTrash className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add Milestone inline */}
                {isAddingHere ? (
                  <form
                    onSubmit={(e) => handleAddMilestone(e, goal.id)}
                    className="rounded-[9px] bg-white border border-[var(--border-default)] p-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <input
                          type="text"
                          value={msTitle}
                          onChange={(e) => setMsTitle(e.target.value)}
                          placeholder="Checkpoint title (e.g., Complete authentication)"
                          className="nb-input"
                          autoFocus
                          required
                        />
                      </div>
                      <input
                        type="date"
                        value={msDate}
                        onChange={(e) => setMsDate(e.target.value)}
                        className="nb-input"
                      />
                      <div className="sm:col-span-3">
                        <input
                          type="text"
                          value={msDesc}
                          onChange={(e) => setMsDesc(e.target.value)}
                          placeholder="Notes or definition of done (optional)"
                          className="nb-input"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setActiveGoalForMs(null)} className="nb-btn-ghost">
                        Cancel
                      </button>
                      <button type="submit" className="nb-btn-amber">
                        Add Milestone
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveGoalForMs(goal.id)}
                    className="nb-btn-secondary h-9 min-h-[36px] text-[12.5px]"
                  >
                    <IconPlus className="w-3.5 h-3.5" />
                    Add milestone
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
