import { useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router';
import { useArchive } from '../data/archiveStore';
import {
  PROJECT_STATUSES,
  PROJECT_CATEGORIES,
  PROJECT_DOC_SECTIONS,
  PRIORITIES,
  PROFICIENCY_SCORE,
  normalizeProjectStatus,
  formatDate,
  makeClientId,
  ensureUrlProtocol,
} from '../types/constants';
import CollapsibleSection from '../Components/ui/CollapsibleSection';
import NotebookEditor from '../Components/ui/NotebookEditor';
import SkillPicker from '../Components/ui/SkillPicker';
import Modal from '../Components/ui/Modal';
import { getLocalDateKey } from '../utils/dateUtils';
import { IconArrowLeft, IconTrash, IconExternal, IconPlus, IconEdit, IconCheck, IconStar, IconArchiveBox } from '../Components/ui/Icons';

export default function ProjectDetails() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const {
    projects,
    tasks,
    achievements,
    updateProject,
    deleteProject,
    addTask,
    updateTask,
    deleteTask,
    addAchievement,
    openEdit,
    confirm,
    pushToast,
  } = useArchive();

  const [showSkillEditor, setShowSkillEditor] = useState(false);
  const [timelineTitle, setTimelineTitle] = useState('');
  const [timelineDesc, setTimelineDesc] = useState('');
  const [timelineDate, setTimelineDate] = useState(() => getLocalDateKey());
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSkills, setTaskSkills] = useState('');
  const [discontinueOpen, setDiscontinueOpen] = useState(false);
  const [discReason, setDiscReason] = useState('');
  const [discWorked, setDiscWorked] = useState('');
  const [discFailed, setDiscFailed] = useState('');
  const [discLearned, setDiscLearned] = useState('');
  const [discRevisit, setDiscRevisit] = useState('');

  const project = useMemo(() => projects.find((p) => p.slug === slug || p._id === slug), [projects, slug]);

  const projectTasks = useMemo(
    () => (project ? tasks.filter((t) => t.projectId === project._id) : []),
    [tasks, project]
  );

  const existingAchievement = useMemo(
    () => (project ? achievements.find((a) => a.projectId === project._id) : null),
    [achievements, project]
  );

  if (!project) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-20 text-center space-y-3">
        <h1 className="text-lg font-semibold text-[#1c1c1a]">Project not found</h1>
        <Link to="/projects" className="nb-btn-secondary"><IconArrowLeft className="w-3.5 h-3.5" /> Back to Projects</Link>
      </div>
    );
  }

  const status = normalizeProjectStatus(project.status);
  const isDiscontinued = ['Abandoned', 'Archived'].includes(status);
  const filledCount = PROJECT_DOC_SECTIONS.filter((s) => project.docs?.[s.key]?.trim()).length;
  const save = (patch) => updateProject(project._id, patch);

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await addTask({
      title: taskTitle.trim(),
      projectId: project._id,
      skillNames: taskSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      plannedDate: getLocalDateKey(),
    });
    setTaskTitle('');
    setTaskSkills('');
  };

  const openDiscontinueModal = () => {
    setDiscReason(project.abandonmentReason || '');
    setDiscWorked(project.whatWorked || '');
    setDiscFailed(project.whatFailed || '');
    setDiscLearned(project.docs?.learned || project.lessonsLearned || '');
    setDiscRevisit(project.shouldRevisit || '');
    setDiscontinueOpen(true);
  };

  const handleConfirmDiscontinue = async (e) => {
    e.preventDefault();
    await save({
      status: 'Abandoned',
      previousStatus: isDiscontinued ? (project.previousStatus || 'In Development') : status,
      discontinuedAt: getLocalDateKey(),
      abandonmentReason: discReason.trim(),
      whatWorked: discWorked.trim(),
      whatFailed: discFailed.trim(),
      shouldRevisit: discRevisit.trim(),
      docs: { ...(project.docs || {}), learned: discLearned.trim() || project.docs?.learned || '' },
    });
    setDiscontinueOpen(false);
    pushToast(`Moved "${project.name}" to Graveyard`, 'info');
  };

  const handleSaveAsAchievement = async () => {
    if (existingAchievement) {
      navigate('/archive?tab=achievements');
      return;
    }
    const skillNames = (project.skillLinks || []).map((s) => s.name);
    await addAchievement({
      title: `Completed ${project.name}`,
      description: project.shortDescription || project.docs?.finalOutcome || '',
      category: 'Project',
      skills: skillNames.length ? skillNames : (project.technologies || []),
      projectId: project._id,
      completedAt: project.endDate || getLocalDateKey(),
      evidenceUrl: project.liveUrl || project.githubUrl || '',
      reflection: project.docs?.learned || '',
    });
    pushToast('Saved to Achievements', 'success');
  };

  const addTimelineEvent = (e) => {
    e.preventDefault();
    if (!timelineTitle.trim()) return;
    save({ timeline: [{ id: makeClientId('tl'), date: timelineDate, title: timelineTitle.trim(), description: timelineDesc.trim() }, ...(project.timeline || [])] });
    setTimelineTitle('');
    setTimelineDesc('');
    pushToast('Milestone added', 'success');
  };

  const handleDelete = async () => {
    if (await confirm({ title: `Delete "${project.name}"?`, message: 'Remove this project and its documentation permanently.', confirmLabel: 'Delete' })) {
      await deleteProject(project._id);
      navigate('/projects');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 space-y-8">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#ece9e1]">
        <div className="flex items-center gap-2 text-[13px] text-[#777570] min-w-0">
          <Link to="/projects" className="hover:text-[#252525] inline-flex items-center gap-1 shrink-0"><IconArrowLeft className="w-3.5 h-3.5" /> Projects</Link>
          <span className="text-[#a09d97]">/</span>
          <span className="text-[#252525] font-medium truncate">{project.name}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {status === 'Completed' && (
            <button type="button" onClick={handleSaveAsAchievement} className="nb-btn-secondary h-9 min-h-[36px] text-[12.5px]">
              <IconStar className="w-3.5 h-3.5 text-[#D99543]" />
              {existingAchievement ? 'View Achievement' : 'Save as Achievement'}
            </button>
          )}
          {!isDiscontinued && (
            <button type="button" onClick={openDiscontinueModal} className="nb-btn-secondary h-9 min-h-[36px] text-[12.5px]">
              <IconArchiveBox className="w-3.5 h-3.5" /> Discontinue
            </button>
          )}
          <button type="button" onClick={() => openEdit('project', project)} className="nb-btn-butter h-9 min-h-[36px]">
            <IconEdit className="w-3.5 h-3.5" /> Edit Project
          </button>
          <button type="button" onClick={handleDelete} className="nb-btn-danger" aria-label="Delete project"><IconTrash className="w-3.5 h-3.5" /></button>
        </div>
      </div>

      <header key={`${project._id}-${project.updatedAt || ''}`} className="space-y-4">
        <input
          type="text"
          defaultValue={project.name}
          onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== project.name) save({ name: v }); }}
          className="w-full bg-transparent text-[26px] sm:text-[32px] font-bold text-[#252525] tracking-[-0.03em] leading-tight focus:outline-none focus:bg-[#f4f2ec] rounded-[10px] px-1.5 -mx-1.5"
        />
        <textarea
          rows={2}
          defaultValue={project.shortDescription}
          onBlur={(e) => { if (e.target.value !== project.shortDescription) save({ shortDescription: e.target.value }); }}
          placeholder="Add a short description..."
          className="w-full bg-transparent text-[14.5px] text-[#777570] leading-relaxed resize-none focus:outline-none focus:bg-[#f4f2ec] rounded-[10px] px-1.5 -mx-1.5"
        />

        <div className="ed-card divide-y divide-[var(--border-light)] text-[13px] overflow-hidden">
          <Prop label="Status">
            <select value={status} onChange={(e) => { save({ status: e.target.value }); pushToast(`Status → ${e.target.value}`, 'success'); }} className="nb-select-inline">
              {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Prop>
          <Prop label="Priority">
            <select value={project.priority || 'Medium'} onChange={(e) => save({ priority: e.target.value })} className="nb-select-inline">
              {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </Prop>
          <Prop label="Category">
            <select value={project.category || project.type} onChange={(e) => save({ category: e.target.value, type: e.target.value })} className="nb-select-inline">
              {PROJECT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Prop>
          <Prop label="Dates">
            <div className="flex flex-wrap gap-3 text-[11px] text-[#787870]">
              <label className="flex items-center gap-1.5">Start <input type="date" value={project.startDate || ''} onChange={(e) => save({ startDate: e.target.value })} className="nb-select-inline" /></label>
              <label className="flex items-center gap-1.5">End <input type="date" value={project.endDate || ''} onChange={(e) => save({ endDate: e.target.value })} className="nb-select-inline" /></label>
            </div>
          </Prop>
          <Prop label="GitHub URL">
            <div className="flex items-center gap-2">
              <input type="text" defaultValue={project.githubUrl || ''} onBlur={(e) => save({ githubUrl: ensureUrlProtocol(e.target.value.trim()) })} placeholder="https://github.com/..." className="flex-1 bg-transparent text-[#1c1c1a] focus:outline-none" />
              {project.githubUrl && <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="text-[#2563eb]"><IconExternal className="w-3.5 h-3.5" /></a>}
            </div>
          </Prop>
          <Prop label="Live URL">
            <div className="flex items-center gap-2">
              <input type="text" defaultValue={project.liveUrl || ''} onBlur={(e) => save({ liveUrl: ensureUrlProtocol(e.target.value.trim()) })} placeholder="https://..." className="flex-1 bg-transparent text-[#1c1c1a] focus:outline-none" />
              {project.liveUrl && <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="text-[#2563eb]"><IconExternal className="w-3.5 h-3.5" /></a>}
            </div>
          </Prop>
        </div>
      </header>

      {/* Skills Before -> After */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-[#252525] tracking-[-0.015em]">Skills &amp; Growth <span className="text-[#a09d97] font-normal text-[14px]">({(project.skillLinks || []).length})</span></h2>
          <button type="button" onClick={() => setShowSkillEditor((v) => !v)} className={showSkillEditor ? 'nb-btn-butter' : 'nb-btn-lavender'}>
            {showSkillEditor ? 'Done' : 'Edit skills'}
          </button>
        </div>

        {showSkillEditor && (
          <div className="ed-card p-4 bg-[#FAFAF8]">
            <SkillPicker
              withProgression
              links={project.skillLinks || []}
              onChangeLinks={(next) => save({ skillLinks: next, technologies: next.map((s) => s.name) })}
            />
          </div>
        )}

        {(project.skillLinks || []).length > 0 && !showSkillEditor && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {project.skillLinks.map((sl) => {
              const delta = (PROFICIENCY_SCORE[sl.afterLevel] || 1) - (PROFICIENCY_SCORE[sl.beforeLevel] || 1);
              return (
                <div key={sl.name} className="ed-card p-3.5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[13.5px] font-semibold text-[var(--ink-primary)]">{sl.name}</span>
                    {delta > 0 && <span className="font-mono text-[10.5px] font-medium text-[var(--accent-sage-ink)] bg-[var(--accent-sage-tint)] border border-[var(--accent-sage-border)] px-1.5 py-0.5 rounded-[5px]">+{delta} lvl</span>}
                  </div>
                  <div className="text-[11.5px] font-mono text-[var(--ink-muted)]">{sl.beforeLevel} → <span className="text-[var(--ink-primary)] font-medium">{sl.afterLevel}</span></div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Structured Documentation */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-[#252525] tracking-[-0.015em]">Documentation <span className="text-[#a09d97] font-normal text-[14px]">({filledCount}/9 sections)</span></h2>
        </div>
        {PROJECT_DOC_SECTIONS.map((sec) => {
          const val = project.docs?.[sec.key] || '';
          return (
            <CollapsibleSection
              key={sec.key}
              number={sec.number}
              title={sec.label}
              subtitle={val ? val.slice(0, 75) + (val.length > 75 ? '…' : '') : sec.hint}
              defaultOpen={Boolean(val) && Number(sec.number) <= 3}
              badge={val ? <span className="w-2 h-2 rounded-full bg-[#73996b]" /> : null}
            >
              <NotebookEditor
                value={val}
                onSave={(next) => { save({ docs: { ...(project.docs || {}), [sec.key]: next } }); pushToast('Section saved', 'success'); }}
                placeholder={sec.hint}
              />
            </CollapsibleSection>
          );
        })}
      </section>

      {/* Project Tasks (shared with Overview Quests) */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-semibold text-[#242424] tracking-[-0.015em]">
              Tasks <span className="text-[#96958F] font-normal text-[14px]">({projectTasks.filter((t) => t.completed).length}/{projectTasks.length})</span>
            </h2>
            <p className="text-[12px] text-[#777777]">Synced directly with your Overview quests.</p>
          </div>
        </div>
        <div className="ed-card overflow-hidden">
          {projectTasks.length > 0 && (
            <div className="divide-y divide-[#E8E7E3]">
              {projectTasks.map((t) => (
                <div key={t._id} className="px-4 py-2.5 flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => updateTask(t._id, { completed: !t.completed })}
                    className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <span className={`w-4 h-4 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${t.completed ? 'bg-[#242424] border-[#242424] text-[#FCD34D]' : 'border-[#CFCBC2] bg-white'}`}>
                      {t.completed && <IconCheck className="w-3 h-3" />}
                    </span>
                    <span className={`text-[13.5px] truncate ${t.completed ? 'line-through text-[#96958F]' : 'text-[#242424]'}`}>
                      {t.title}
                    </span>
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(t.skillNames || []).slice(0, 2).map((s) => (
                      <span key={s} className="hidden sm:inline px-1.5 py-0.5 rounded-[4px] bg-[#F0F0ED] text-[10.5px] text-[#5D5D59]">{s}</span>
                    ))}
                    <button
                      type="button"
                      onClick={() => deleteTask(t._id)}
                      className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#96958F] hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)] cursor-pointer"
                      aria-label="Delete task"
                    >
                      <IconTrash className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <form onSubmit={handleAddTask} className="p-2.5 flex flex-wrap gap-2 bg-[#F8F8F6] border-t border-[#E8E7E3]">
            <input type="text" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Add a project task..." className="nb-input flex-1 min-w-[180px] h-9 text-[13px]" />
            <input type="text" value={taskSkills} onChange={(e) => setTaskSkills(e.target.value)} placeholder="Skills (comma-separated)" className="nb-input w-48 h-9 text-[13px]" />
            <button type="submit" className="nb-btn-primary h-9 min-h-[36px] text-[12.5px]"><IconPlus className="w-3.5 h-3.5" /> Add Task</button>
          </form>
        </div>
      </section>

      {/* Milestones */}
      <section className="space-y-4 pt-5 border-t border-[#ece9e1]">
        <h2 className="text-[16px] font-semibold text-[#252525] tracking-[-0.015em]">Milestones</h2>
        <form onSubmit={addTimelineEvent} className="flex flex-wrap gap-2">
          <input type="date" value={timelineDate} onChange={(e) => setTimelineDate(e.target.value)} className="nb-input w-auto h-9 text-xs" />
          <input type="text" value={timelineTitle} onChange={(e) => setTimelineTitle(e.target.value)} placeholder="Milestone title..." className="nb-input flex-1 min-w-[160px] h-9 text-xs" />
          <input type="text" value={timelineDesc} onChange={(e) => setTimelineDesc(e.target.value)} placeholder="Optional note..." className="nb-input flex-1 min-w-[160px] h-9 text-xs" />
          <button type="submit" className="nb-btn-secondary h-9"><IconPlus className="w-3.5 h-3.5" /> Add</button>
        </form>
        {(project.timeline || []).length > 0 && (
          <div className="border-l border-[var(--border-strong)] pl-4 space-y-3.5">
            {project.timeline.map((item, idx) => (
              <div key={item.id || idx} className="relative">
                <span className="absolute -left-[21px] top-1.5 w-2 h-2 rounded-full bg-[#D99543]" />
                <div className="font-mono text-[11px] text-[#a09d97]">{formatDate(item.date)}</div>
                <div className="text-[14px] font-semibold text-[#252525]">{item.title}</div>
                {item.description && <p className="text-[13px] text-[#777570]">{item.description}</p>}
              </div>
            ))}
          </div>
        )}
      </section>

      <Modal open={discontinueOpen} onClose={() => setDiscontinueOpen(false)} title={`Discontinue "${project.name}"?`} icon={IconArchiveBox} tone="amber" size="md">
        <form onSubmit={handleConfirmDiscontinue} className="space-y-4">
          <p className="text-[13px] text-[#5D5D59]">
            All notes, tasks and milestones stay saved. You can restore this project anytime.
          </p>
          <div className="space-y-3">
            <div>
              <label className="nb-label">Why was this discontinued?</label>
              <textarea rows={2} value={discReason} onChange={(e) => setDiscReason(e.target.value)} className="nb-input" placeholder="Optional..." />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="nb-label">What worked / completed?</label>
                <textarea rows={2} value={discWorked} onChange={(e) => setDiscWorked(e.target.value)} className="nb-input" />
              </div>
              <div>
                <label className="nb-label">What didn&apos;t work?</label>
                <textarea rows={2} value={discFailed} onChange={(e) => setDiscFailed(e.target.value)} className="nb-input" />
              </div>
            </div>
            <div>
              <label className="nb-label">What was learned?</label>
              <textarea rows={2} value={discLearned} onChange={(e) => setDiscLearned(e.target.value)} className="nb-input" />
            </div>
            <div>
              <label className="nb-label">Should this idea be revisited?</label>
              <input type="text" value={discRevisit} onChange={(e) => setDiscRevisit(e.target.value)} className="nb-input" placeholder="e.g., Yes, after finishing backend course" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDiscontinueOpen(false)} className="nb-btn-secondary">Cancel</button>
            <button type="submit" className="nb-btn-primary">Move to Discontinued</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function Prop({ label, children }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center px-4 py-3 sm:py-2.5 gap-1 sm:gap-3">
      <span className="sm:col-span-3 text-[12px] font-medium text-[#777570]">{label}</span>
      <div className="sm:col-span-9 min-w-0">{children}</div>
    </div>
  );
}
