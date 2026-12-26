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
import { IconArrowLeft, IconTrash, IconExternal, IconPlus } from '../Components/ui/Icons';

export default function ProjectDetails() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { projects, updateProject, deleteProject, confirm, pushToast } = useArchive();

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
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#ecece7]">
        <div className="flex items-center gap-2 text-xs text-[#787870]">
          <Link to="/projects" className="hover:text-[#1c1c1a] inline-flex items-center gap-1"><IconArrowLeft className="w-3.5 h-3.5" /> Projects</Link>
          <span>/</span>
          <span className="text-[#1c1c1a] font-medium truncate">{project.name}</span>
        </div>
        <button type="button" onClick={handleDelete} className="nb-btn-danger"><IconTrash className="w-3.5 h-3.5" /></button>
      </div>

      <header className="space-y-4">
        <input
          type="text"
          defaultValue={project.name}
          onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== project.name) save({ name: v }); }}
          className="w-full bg-transparent text-2xl sm:text-3xl font-semibold text-[#1c1c1a] tracking-tight focus:outline-none focus:bg-[#f7f7f4] rounded px-1 -mx-1"
        />
        <textarea
          rows={2}
          defaultValue={project.shortDescription}
          onBlur={(e) => { if (e.target.value !== project.shortDescription) save({ shortDescription: e.target.value }); }}
          placeholder="Add a short description..."
          className="w-full bg-transparent text-sm text-[#52524c] leading-relaxed resize-none focus:outline-none focus:bg-[#f7f7f4] rounded px-1 -mx-1"
        />

        <div className="rounded-lg border border-[#e8e8e3] bg-[#fafaf8] divide-y divide-[#ecece7] text-xs">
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
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5c5c56]">Skills &amp; Growth ({(project.skillLinks || []).length})</h2>
          <button type="button" onClick={() => setShowSkillEditor((v) => !v)} className="nb-btn-ghost text-xs">
            {showSkillEditor ? 'Done' : '+ Edit skills'}
          </button>
        </div>

        {showSkillEditor && (
          <div className="p-4 rounded-lg border border-[#e8e8e3] bg-[#fafaf8]">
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
                <div key={sl.name} className="p-3 rounded-md border border-[#e8e8e3] bg-white">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-[#1c1c1a]">{sl.name}</span>
                    {delta > 0 && <span className="font-mono text-[10px] text-[#166534] bg-[#f0fdf4] px-1.5 py-0.5 rounded">+{delta} lvl</span>}
                  </div>
                  <div className="text-[11px] font-mono text-[#787870]">{sl.beforeLevel} → <span className="text-[#1c1c1a]">{sl.afterLevel}</span></div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Structured Documentation */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5c5c56]">Documentation ({filledCount}/9 sections)</h2>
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
              badge={val ? <span className="w-1.5 h-1.5 rounded-full bg-[#2f6f55]" /> : null}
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
      <section className="space-y-4 pt-4 border-t border-[#ecece7]">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5c5c56]">Milestones</h2>
        <form onSubmit={addTimelineEvent} className="flex flex-wrap gap-2">
          <input type="date" value={timelineDate} onChange={(e) => setTimelineDate(e.target.value)} className="nb-input w-auto h-8 text-xs" />
          <input type="text" value={timelineTitle} onChange={(e) => setTimelineTitle(e.target.value)} placeholder="Milestone title..." className="nb-input flex-1 min-w-[160px] h-8 text-xs" />
          <input type="text" value={timelineDesc} onChange={(e) => setTimelineDesc(e.target.value)} placeholder="Optional note..." className="nb-input flex-1 min-w-[160px] h-8 text-xs" />
          <button type="submit" className="nb-btn-secondary h-8"><IconPlus className="w-3.5 h-3.5" /> Add</button>
        </form>
        {(project.timeline || []).length > 0 && (
          <div className="border-l border-[#deded8] pl-4 space-y-3">
            {project.timeline.map((item, idx) => (
              <div key={item.id || idx} className="relative">
                <span className="absolute -left-[21px] top-1.5 w-2 h-2 rounded-full bg-[#1c1c1a]" />
                <div className="font-mono text-[10px] text-[#7c7c74]">{formatDate(item.date)}</div>
                <div className="text-xs font-medium text-[#1c1c1a]">{item.title}</div>
                {item.description && <p className="text-xs text-[#66665f]">{item.description}</p>}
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
    <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center px-3.5 py-2.5 sm:py-2 gap-1 sm:gap-3">
      <span className="sm:col-span-3 text-[11px] sm:text-xs font-medium sm:font-normal text-[#787870]">{label}</span>
      <div className="sm:col-span-9 min-w-0">{children}</div>
    </div>
  );
}
