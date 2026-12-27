import { useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router';
import { useArchive } from '../data/archiveStore';
import {
  JOB_STATUSES,
  JOB_PREP_SECTIONS,
  JOB_ACTIVITY_TYPES,
  JOB_ROLE_CATEGORIES,
  JOB_WORK_MODES,
  PRIORITIES,
  formatDate,
  makeClientId,
  ensureUrlProtocol,
} from '../types/constants';
import NotebookEditor from '../Components/ui/NotebookEditor';
import CollapsibleSection from '../Components/ui/CollapsibleSection';
import SkillPicker from '../Components/ui/SkillPicker';
import DeadlineBadge from '../Components/ui/DeadlineBadge';
import { IconArrowLeft, IconExternal, IconPlus, IconTrash, IconEdit } from '../Components/ui/Icons';

export default function JobDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { jobs, companies, projects, skills, updateJob, deleteJob, openEdit, confirm, pushToast } = useArchive();

  const [actDate, setActDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [actType, setActType] = useState('Interview');
  const [actTitle, setActTitle] = useState('');
  const [actNotes, setActNotes] = useState('');
  const [actFollowUp, setActFollowUp] = useState('');

  const job = useMemo(() => jobs.find((j) => j._id === id || j.slug === id), [jobs, id]);

  if (!job) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-20 text-center space-y-3">
        <h1 className="text-lg font-semibold text-[#1c1c1a]">Application not found</h1>
        <Link to="/jobs" className="nb-btn-secondary"><IconArrowLeft className="w-3.5 h-3.5" /> Back to Applications</Link>
      </div>
    );
  }

  const linkedCompany = companies.find((c) => c._id === job.companyId);
  const relevantProjectIds = job.prep?.relevantProjectIds || [];
  const requiredSkills = job.prep?.requiredSkills || [];
  const matchingSkills = job.prep?.matchingSkills || [];
  const missingSkills = job.prep?.missingSkills || [];

  const saveField = (patch) => updateJob(job._id, patch);

  const savePrepSection = (key, value) => {
    saveField({ prepSections: { ...(job.prepSections || {}), [key]: value } });
    pushToast('Section saved', 'success');
  };

  const handleRequiredSkills = (nextReq) => {
    const owned = new Set(skills.filter((s) => s.proficiency !== 'Learning').map((s) => s.name.toLowerCase()));
    saveField({
      prep: {
        ...(job.prep || {}),
        requiredSkills: nextReq,
        matchingSkills: nextReq.filter((s) => owned.has(s.toLowerCase())),
        missingSkills: nextReq.filter((s) => !owned.has(s.toLowerCase())),
      },
    });
  };

  const toggleProject = (projId) => {
    const next = relevantProjectIds.includes(projId)
      ? relevantProjectIds.filter((x) => x !== projId)
      : [...relevantProjectIds, projId];
    saveField({ prep: { ...(job.prep || {}), relevantProjectIds: next } });
  };

  const handleStatusChange = (nextStatus) => {
    const entry = {
      id: makeClientId('ja'),
      date: new Date().toISOString().split('T')[0],
      type: 'Outcome',
      title: `Status moved to ${nextStatus}`,
      notes: '',
      outcome: nextStatus,
      followUpDate: '',
    };
    saveField({
      status: nextStatus,
      ...(nextStatus === 'Applied' && !job.dateApplied ? { dateApplied: new Date().toISOString().split('T')[0] } : {}),
      activities: [entry, ...(job.activities || [])],
    });
    pushToast(`Status → ${nextStatus}`, 'success');
  };

  const handleAddActivity = (e) => {
    e.preventDefault();
    if (!actTitle.trim()) return;
    saveField({
      activities: [
        { id: makeClientId('ja'), date: actDate, type: actType, title: actTitle.trim(), notes: actNotes.trim(), outcome: '', followUpDate: actFollowUp },
        ...(job.activities || []),
      ],
    });
    setActTitle('');
    setActNotes('');
    setActFollowUp('');
    pushToast('Activity logged', 'success');
  };

  const handleDelete = async () => {
    if (await confirm({ title: `Delete "${job.title}"?`, message: 'Remove this application and its preparation page permanently.', confirmLabel: 'Delete' })) {
      await deleteJob(job._id);
      navigate('/jobs');
    }
  };

  const filledSections = JOB_PREP_SECTIONS.filter((s) => job.prepSections?.[s.key]?.trim()).length;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 space-y-8">
      {/* Slim Breadcrumb */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#ece9e1]">
        <div className="flex items-center gap-2 text-[13px] text-[#777570] min-w-0">
          <Link to="/jobs" className="hover:text-[#252525] inline-flex items-center gap-1 shrink-0">
            <IconArrowLeft className="w-3.5 h-3.5" /> Applications
          </Link>
          <span className="text-[#a09d97]">/</span>
          <span className="text-[#252525] font-medium truncate max-w-[200px]">{job.company}</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button type="button" onClick={() => openEdit('job', job)} className="nb-btn-butter">
            <IconEdit className="w-3.5 h-3.5" /> Edit
          </button>
          {job.postingUrl && (
            <a href={job.postingUrl} target="_blank" rel="noopener noreferrer" className="nb-btn-blue">
              Posting <IconExternal className="w-3 h-3" />
            </a>
          )}
          <button type="button" onClick={handleDelete} className="nb-btn-danger" aria-label="Delete application">
            <IconTrash className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Notion-style Header & Complete Properties */}
      <header key={`${job._id}-${job.updatedAt || ''}`} className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          {linkedCompany ? (
            <Link to={`/companies/${linkedCompany._id}`} className="font-semibold text-[#354c61] bg-[#e6eff7] px-2.5 py-0.5 rounded-full hover:underline">
              {linkedCompany.name}
            </Link>
          ) : (
            <span className="font-medium text-[#777570]">{job.company}</span>
          )}
          {job.deadline && <DeadlineBadge date={job.deadline} compact />}
        </div>

        <input
          type="text"
          defaultValue={job.title}
          onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== job.title) saveField({ title: v }); }}
          className="w-full bg-transparent text-[26px] sm:text-[32px] font-bold text-[#252525] tracking-[-0.03em] leading-tight focus:outline-none focus:bg-[#f4f2ec] rounded-[10px] px-1.5 -mx-1.5"
        />

        <div className="ed-card divide-y divide-[var(--border-light)] text-[13px] overflow-hidden">
          <Prop label="Related Company">
            <select
              value={job.companyId || ''}
              onChange={(e) => {
                const c = companies.find((x) => x._id === e.target.value);
                saveField({ companyId: c?._id || '', company: c ? c.name : job.company });
              }}
              className="nb-select-inline"
            >
              <option value="">— Unlinked ({job.company}) —</option>
              {companies.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </Prop>
          <Prop label="Application Status">
            <select value={job.status} onChange={(e) => handleStatusChange(e.target.value)} className="nb-select-inline">
              {JOB_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Prop>
          <Prop label="Priority">
            <select value={job.priority || 'Medium'} onChange={(e) => saveField({ priority: e.target.value })} className="nb-select-inline">
              {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </Prop>
          <Prop label="Role Category">
            <select value={job.roleCategory || 'Full-Stack'} onChange={(e) => saveField({ roleCategory: e.target.value })} className="nb-select-inline">
              {JOB_ROLE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Prop>
          <Prop label="Work Mode / Location">
            <div className="flex flex-wrap items-center gap-2">
              <select value={job.workMode || 'Remote'} onChange={(e) => saveField({ workMode: e.target.value })} className="nb-select-inline">
                {JOB_WORK_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              <input type="text" defaultValue={job.location || ''} onBlur={(e) => saveField({ location: e.target.value })} placeholder="Location..." className="flex-1 bg-transparent text-[#1c1c1a] focus:outline-none" />
            </div>
          </Prop>
          <Prop label="Salary / Stipend">
            <input type="text" defaultValue={job.salaryRange || ''} onBlur={(e) => saveField({ salaryRange: e.target.value })} placeholder="e.g., $130k – $160k" className="w-full bg-transparent text-[#1c1c1a] focus:outline-none" />
          </Prop>
          <Prop label="Posting URL">
            <input type="text" defaultValue={job.postingUrl || ''} onBlur={(e) => saveField({ postingUrl: ensureUrlProtocol(e.target.value.trim()) })} placeholder="https://..." className="w-full bg-transparent text-[#1c1c1a] focus:outline-none" />
          </Prop>
          <Prop label="Dates">
            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              <label className="flex items-center gap-1.5 text-[#787870]">Opens <input type="date" value={job.applicationOpens || ''} onChange={(e) => saveField({ applicationOpens: e.target.value })} className="nb-select-inline" /></label>
              <label className="flex items-center gap-1.5 text-[#787870]">Deadline <input type="date" value={job.deadline || ''} onChange={(e) => saveField({ deadline: e.target.value })} className="nb-select-inline" /></label>
              <label className="flex items-center gap-1.5 text-[#787870]">Applied <input type="date" value={job.dateApplied || ''} onChange={(e) => saveField({ dateApplied: e.target.value })} className="nb-select-inline" /></label>
            </div>
          </Prop>
          <Prop label="Resume Version">
            <input type="text" defaultValue={job.resumeVersion || ''} onBlur={(e) => saveField({ resumeVersion: e.target.value })} placeholder="Resume_v4_ProductEng.pdf" className="w-full bg-transparent text-[#1c1c1a] focus:outline-none" />
          </Prop>
          <Prop label="Final Outcome">
            <input type="text" defaultValue={job.outcome || ''} onBlur={(e) => saveField({ outcome: e.target.value })} placeholder="Pending / Offer / Lessons..." className="w-full bg-transparent text-[#1c1c1a] focus:outline-none" />
          </Prop>
        </div>
      </header>

      {/* Relational Skill Matching */}
      <section className="space-y-3">
        <SkillPicker label="Required Skills (auto-classified against your Skill Toolbox)" selected={requiredSkills} onChange={handleRequiredSkills} />
        {requiredSkills.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
            <div className="p-4 rounded-[8px] bg-[var(--accent-sage-tint)] border border-[var(--accent-sage-border)]">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-sage-ink)] mb-1">Matching Skills ({matchingSkills.length})</div>
              <div className="text-[var(--ink-primary)]">{matchingSkills.length ? matchingSkills.join(', ') : 'None yet'}</div>
            </div>
            <div className="p-4 rounded-[8px] bg-[var(--accent-rose-tint)] border border-[var(--accent-rose-border)]">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-rose-ink)] mb-1">Missing Skills ({missingSkills.length})</div>
              <div className="text-[var(--ink-primary)]">{missingSkills.length ? missingSkills.join(', ') : 'Zero gaps!'}</div>
            </div>
          </div>
        )}
      </section>

      {/* Relevant Projects Relationship */}
      {projects.length > 0 && (
        <section className="space-y-2.5">
          <div className="nb-label">Relevant Projects</div>
          <div className="flex flex-wrap gap-1.5">
            {projects.map((p) => {
              const active = relevantProjectIds.includes(p._id);
              return (
                <button
                  key={p._id}
                  type="button"
                  onClick={() => toggleProject(p._id)}
                  className={`px-2.5 py-1 rounded-[6px] border text-[12.5px] font-medium transition-colors cursor-pointer ${active ? 'bg-[var(--accent-periwinkle-tint)] border-[var(--accent-periwinkle-border)] text-[var(--accent-periwinkle-ink)]' : 'bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'}`}
                >
                  {p.name}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Exact 14-Section Application Preparation Page */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-[#252525] tracking-[-0.015em]">
            Application Preparation <span className="text-[#a09d97] font-normal text-[14px]">({filledSections}/14 filled)</span>
          </h2>
        </div>
        <div className="space-y-2">
          {JOB_PREP_SECTIONS.map((sec) => {
            const val = job.prepSections?.[sec.key] || '';
            return (
              <CollapsibleSection
                key={sec.key}
                number={sec.number}
                title={sec.label}
                tone="blue"
                subtitle={val ? val.slice(0, 75) + (val.length > 75 ? '…' : '') : sec.hint}
                defaultOpen={Boolean(val) && Number(sec.number) <= 3}
                badge={val ? <span className="w-2 h-2 rounded-full bg-[var(--pastel-sage-dot)]" title="Filled" /> : null}
              >
                <NotebookEditor
                  value={val}
                  onSave={(next) => savePrepSection(sec.key, next)}
                  placeholder={sec.hint}
                />
              </CollapsibleSection>
            );
          })}
        </div>
      </section>

      {/* Activity Timeline */}
      <section className="space-y-4 pt-5 border-t border-[#ece9e1]">
        <h2 className="text-[16px] font-semibold text-[#252525] tracking-[-0.015em]">Application Activity</h2>
        <form onSubmit={handleAddActivity} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <input type="date" value={actDate} onChange={(e) => setActDate(e.target.value)} className="nb-input sm:col-span-2 h-9 text-xs" />
          <select value={actType} onChange={(e) => setActType(e.target.value)} className="nb-input sm:col-span-2 h-9 text-xs">
            {JOB_ACTIVITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <input type="text" value={actTitle} onChange={(e) => setActTitle(e.target.value)} placeholder="Round or update..." className="nb-input sm:col-span-3 h-9 text-xs" />
          <input type="text" value={actNotes} onChange={(e) => setActNotes(e.target.value)} placeholder="Notes / feedback..." className="nb-input sm:col-span-3 h-9 text-xs" />
          <button type="submit" className="nb-btn-blue sm:col-span-2 h-9"><IconPlus className="w-3.5 h-3.5" /> Log</button>
        </form>
        {(job.activities || []).length > 0 && (
          <div className="border-l-2 border-[#e6eff7] pl-4 space-y-3.5">
            {job.activities.map((a, idx) => (
              <div key={a.id || idx} className="relative">
                <span className="absolute -left-[22px] top-1.5 w-2.5 h-2.5 rounded-full bg-[#6b93b8]" />
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#a09d97]">
                  <span className="font-mono">{formatDate(a.date)}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#e6eff7] text-[#354c61] font-medium">{a.type}</span>
                  {a.followUpDate && <span className="px-2 py-0.5 rounded-full bg-[#f6efd9] text-[#5f5230] font-medium">Follow-up {formatDate(a.followUpDate)}</span>}
                </div>
                <div className="text-[14px] font-semibold text-[#252525] mt-0.5">{a.title}</div>
                {a.notes && <p className="text-[13px] text-[#777570]">{a.notes}</p>}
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
