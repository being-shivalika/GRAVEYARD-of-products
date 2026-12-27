import { useEffect } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../../data/archiveStore';
import { PROJECT_STATUSES, JOB_STATUSES, OPPORTUNITY_STATUSES, PRIORITIES, formatDate } from '../../types/constants';
import StatusBadge from './StatusBadge';
import PriorityBadge from './PriorityBadge';
import DeadlineBadge from './DeadlineBadge';
import { IconX, IconArrowUpRight, IconExternal, IconTrash } from './Icons';

export default function RecordPeekDrawer() {
  const {
    peekRecord, setPeekRecord,
    companies, projects, jobs, opportunities, learningLogs,
    updateCompany, updateProject, updateJob, updateOpportunity, updateLearningLog,
    deleteCompany, deleteProject, deleteJob, deleteOpportunity, deleteLearningLog,
    confirm, pushToast,
  } = useArchive();

  useEffect(() => {
    if (!peekRecord) return;
    const onKey = (e) => { if (e.key === 'Escape') setPeekRecord(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [peekRecord, setPeekRecord]);

  if (!peekRecord) return null;
  const { type, id } = peekRecord;
  let item = null, fullUrl = '/', statuses = [], onStatus = null, onPriority = null, onDelete = async () => {};

  if (type === 'company') {
    item = companies.find((x) => x._id === id);
    if (item) {
      fullUrl = `/companies/${item._id}`;
      onPriority = (p) => { updateCompany(id, { priority: p }); pushToast(`Priority → ${p}`, 'info'); };
      onDelete = async () => { if (await confirm({ title: `Delete "${item.name}"?`, message: 'Remove this company research profile.', confirmLabel: 'Delete' })) await deleteCompany(id); };
    }
  } else if (type === 'project') {
    item = projects.find((x) => x._id === id);
    if (item) {
      fullUrl = `/project/${item.slug}`;
      statuses = PROJECT_STATUSES;
      onStatus = (s) => { updateProject(id, { status: s }); pushToast(`Status → ${s}`, 'success'); };
      onPriority = (p) => updateProject(id, { priority: p });
      onDelete = async () => { if (await confirm({ title: `Delete "${item.name}"?`, message: 'Remove this project permanently.', confirmLabel: 'Delete' })) await deleteProject(id); };
    }
  } else if (type === 'job') {
    item = jobs.find((x) => x._id === id);
    if (item) {
      fullUrl = `/jobs/${item._id}`;
      statuses = JOB_STATUSES;
      onStatus = (s) => { updateJob(id, { status: s }); pushToast(`Status → ${s}`, 'success'); };
      onPriority = (p) => updateJob(id, { priority: p });
      onDelete = async () => { if (await confirm({ title: `Delete "${item.title}"?`, message: 'Remove this application permanently.', confirmLabel: 'Delete' })) await deleteJob(id); };
    }
  } else if (type === 'opportunity') {
    item = opportunities.find((x) => x._id === id);
    if (item) {
      fullUrl = `/opportunities/${item._id}`;
      statuses = OPPORTUNITY_STATUSES;
      onStatus = (s) => { updateOpportunity(id, { status: s }); pushToast(`Status → ${s}`, 'success'); };
      onPriority = (p) => updateOpportunity(id, { priority: p });
      onDelete = async () => { if (await confirm({ title: `Delete "${item.name}"?`, message: 'Remove this opportunity permanently.', confirmLabel: 'Delete' })) await deleteOpportunity(id); };
    }
  } else if (type === 'learning') {
    item = learningLogs.find((x) => x._id === id);
    if (item) {
      fullUrl = '/learning';
      statuses = ['Queued', 'In Progress', 'Completed'];
      onStatus = (s) => updateLearningLog(id, { status: s });
      onPriority = (p) => updateLearningLog(id, { priority: p });
      onDelete = async () => { if (await confirm({ title: `Delete "${item.title}"?`, message: 'Remove this learning record.', confirmLabel: 'Delete' })) await deleteLearningLog(id); };
    }
  }

  if (!item) return null;
  const title = item.name || item.title;
  const sub = type === 'job' ? item.company : type === 'opportunity' ? item.organization : item.industry || item.category || item.type;
  const summary = item.shortDescription || item.description || item.summary || item.researchNotes || '';
  const extUrl = item.liveUrl || item.githubUrl || item.postingUrl || item.careersUrl || item.website || item.url || '';

  return (
    <div className="fixed inset-0 z-50 flex justify-end pointer-events-none">
      <div className="fixed inset-0 bg-black/20 pointer-events-auto" onClick={() => setPeekRecord(null)} />
      <aside className="relative z-10 w-full max-w-md h-full bg-[var(--bg-page)] shadow-[0_0_50px_rgba(37,37,37,0.14)] flex flex-col pointer-events-auto animate-slide-in-right">
        <div className="h-14 px-5 border-b border-[var(--border-light)] flex items-center justify-between gap-2 shrink-0 bg-[var(--bg-page)]">
          <div className="flex items-center gap-2">
            {type !== 'learning' && (
              <Link to={fullUrl} onClick={() => setPeekRecord(null)} className="nb-btn-secondary h-9 px-3 text-[12px]">
                Open page <IconArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            )}
            {extUrl && (
              <a href={extUrl} target="_blank" rel="noopener noreferrer" className="nb-btn-ghost w-9 h-9 px-0"><IconExternal className="w-4 h-4" /></a>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button type="button" onClick={onDelete} className="w-9 h-9 flex items-center justify-center rounded-xl text-[var(--danger-ink)] hover:bg-[var(--danger-bg)] cursor-pointer"><IconTrash className="w-4 h-4" /></button>
            <button type="button" onClick={() => setPeekRecord(null)} className="w-9 h-9 flex items-center justify-center rounded-xl text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"><IconX className="w-4 h-4" /></button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          <div>
            <div className="text-[12px] font-medium uppercase tracking-wider text-[var(--ink-faint)] mb-1.5">{type}{sub ? ` · ${sub}` : ''}</div>
            <h2 className="text-[22px] font-bold text-[var(--ink-primary)] leading-snug tracking-[-0.02em]">{title}</h2>
            <div className="flex flex-wrap gap-2 mt-3">
              {item.status && <StatusBadge status={item.status} />}
              <PriorityBadge priority={item.priority || 'Medium'} />
              {item.deadline && <DeadlineBadge date={item.deadline} compact />}
              {item.remoteIndia && <span className="px-2.5 py-0.5 rounded-full bg-[var(--pastel-sage)] text-[11px] font-medium text-[var(--pastel-sage-ink)]">Remote India</span>}
            </div>
          </div>

          <div className="ed-card divide-y divide-[var(--border-light)] text-[13px] overflow-hidden">
            {onStatus && (
              <div className="px-4 py-3 flex items-center justify-between gap-2">
                <span className="text-[var(--ink-secondary)]">Status</span>
                <select value={item.status} onChange={(e) => onStatus(e.target.value)} className="nb-select-inline">
                  {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            )}
            {onPriority && (
              <div className="px-4 py-3 flex items-center justify-between gap-2">
                <span className="text-[var(--ink-secondary)]">Priority</span>
                <select value={item.priority || 'Medium'} onChange={(e) => onPriority(e.target.value)} className="nb-select-inline">
                  {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            )}
            <div className="px-4 py-3 flex items-center justify-between gap-2">
              <span className="text-[var(--ink-secondary)]">Updated</span>
              <span className="font-mono text-[12px] text-[var(--ink-primary)]">{formatDate(item.updatedAt || item.createdAt)}</span>
            </div>
          </div>

          {summary && (
            <div className="ed-card p-4 space-y-1.5">
              <div className="nb-label mb-0">Summary</div>
              <p className="text-[14px] text-[var(--ink-primary)] leading-relaxed whitespace-pre-wrap">{summary}</p>
            </div>
          )}

          {item.takeaways && (
            <div className="p-4 rounded-[18px] bg-[var(--pastel-butter)]/70 space-y-1.5">
              <div className="text-[12px] font-semibold text-[var(--pastel-butter-ink)]">Key Takeaways</div>
              <p className="text-[14px] text-[var(--ink-primary)] leading-relaxed whitespace-pre-wrap">{item.takeaways}</p>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
