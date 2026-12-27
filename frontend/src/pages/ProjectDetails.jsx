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
import { IconArrowLeft, IconTrash, IconExternal, IconPlus, IconEdit } from '../Components/ui/Icons';

export default function ProjectDetails() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { projects, updateProject, deleteProject, openEdit, confirm, pushToast } = useArchive();

  const [showSkillEditor, setShowSkillEditor] = useState(false);
  const [timelineTitle, setTimelineTitle] = useState('');
  const [timelineDesc, setTimelineDesc] = useState('');
  const [timelineDate, setTimelineDate] = useState(() => new Date().toISOString().split('T')[0]);

  const project = useMemo(() => projects.find((p) => p.slug === slug || p._id === slug), [projects, slug]);

  if (!project) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-20 text-center space-y-3">
        <h1 className="text-lg font-semibold text-[#1c1c1a]">Project not found</h1>
        <Link to="/projects" className="nb-btn-secondary"><IconArrowLeft className="w-3.5 h-3.5" /> Back to Projects</Link>
      </div>
    );
  }

  const status = normalizeProjectStatus(project.status);
  const filledCount = PROJECT_DOC_SECTIONS.filter((s) => project.docs?.[s.key]?.trim()).length;
  const save = (patch) => updateProject(project._id, patch);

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
        <div className="flex items-center gap-1.5 shrink-0">
          <button type="button" onClick={() => openEdit('project', project)} className="nb-btn-butter">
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

      {/* Milestones */}
      <section className="space-y-4 pt-5 border-t border-[#ece9e1]">
        <h2 className="text-[16px] font-semibold text-[#252525] tracking-[-0.015em]">Milestones</h2>
        <form onSubmit={addTimelineEvent} className="flex flex-wrap gap-2">
          <input type="date" value={timelineDate} onChange={(e) => setTimelineDate(e.target.value)} className="nb-input w-auto h-9 text-xs" />
          <input type="text" value={timelineTitle} onChange={(e) => setTimelineTitle(e.target.value)} placeholder="Milestone title..." className="nb-input flex-1 min-w-[160px] h-9 text-xs" />
          <input type="text" value={timelineDesc} onChange={(e) => setTimelineDesc(e.target.value)} placeholder="Optional note..." className="nb-input flex-1 min-w-[160px] h-9 text-xs" />
          <button type="submit" className="nb-btn-lavender h-9"><IconPlus className="w-3.5 h-3.5" /> Add</button>
        </form>
        {(project.timeline || []).length > 0 && (
          <div className="border-l border-[var(--border-strong)] pl-4 space-y-3.5">
            {project.timeline.map((item, idx) => (
              <div key={item.id || idx} className="relative">
                <span className="absolute -left-[21px] top-1.5 w-2 h-2 rounded-full bg-[var(--accent-periwinkle)]" />
                <div className="font-mono text-[11px] text-[#a09d97]">{formatDate(item.date)}</div>
                <div className="text-[14px] font-semibold text-[#252525]">{item.title}</div>
                {item.description && <p className="text-[13px] text-[#777570]">{item.description}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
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
