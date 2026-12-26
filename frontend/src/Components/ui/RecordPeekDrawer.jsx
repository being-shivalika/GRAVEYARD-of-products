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
      <aside className="relative z-10 w-full max-w-md h-full bg-white border-l border-[#e4e4de] shadow-2xl flex flex-col pointer-events-auto animate-slide-in-right">
        <div className="h-12 px-4 border-b border-[#ecece7] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            {type !== 'learning' && (
              <Link to={fullUrl} onClick={() => setPeekRecord(null)} className="nb-btn-secondary h-7 px-2.5 text-[11px]">
                Open page <IconArrowUpRight className="w-3 h-3" />
              </Link>
            )}
            {extUrl && (
              <a href={extUrl} target="_blank" rel="noopener noreferrer" className="nb-btn-ghost h-7 px-2"><IconExternal className="w-3.5 h-3.5" /></a>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button type="button" onClick={onDelete} className="nb-btn-ghost h-7 px-2 text-[#9f2d3f] hover:bg-[#fff1f2]"><IconTrash className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => setPeekRecord(null)} className="nb-btn-ghost h-7 px-2"><IconX className="w-4 h-4" /></button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#84847c] mb-1">{type} · {sub}</div>
            <h2 className="text-xl font-semibold text-[#1c1c1a] leading-snug">{title}</h2>
            <div className="flex flex-wrap gap-1.5 mt-3">
              {item.status && <StatusBadge status={item.status} />}
              <PriorityBadge priority={item.priority || 'Medium'} />
              {item.deadline && <DeadlineBadge date={item.deadline} compact />}
              {item.remoteIndia && <span className="px-2 py-0.5 rounded-full border border-[#bbf7d0] bg-[#f0fdf4] text-[10px] font-mono text-[#166534]">Remote India</span>}
            </div>
          </div>

          <div className="rounded-md border border-[#e8e8e3] bg-[#fafaf8] divide-y divide-[#ecece7] text-xs">
            {onStatus && (
              <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-[#787870]">Status</span>
                <select value={item.status} onChange={(e) => onStatus(e.target.value)} className="nb-select-inline">
                  {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            )}
            {onPriority && (
              <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-[#787870]">Priority</span>
                <select value={item.priority || 'Medium'} onChange={(e) => onPriority(e.target.value)} className="nb-select-inline">
                  {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            )}
            <div className="px-3 py-2 flex items-center justify-between">
              <span className="text-[#787870]">Updated</span>
              <span className="font-mono text-[#44443f]">{formatDate(item.updatedAt || item.createdAt)}</span>
            </div>
          </div>

          {summary && (
            <div className="space-y-1">
              <div className="nb-label">Summary</div>
              <p className="text-sm text-[#40403b] leading-relaxed whitespace-pre-wrap">{summary}</p>
            </div>
          )}

          {item.takeaways && (
            <div className="space-y-1">
              <div className="nb-label">Key Takeaways</div>
              <p className="text-sm text-[#40403b] leading-relaxed whitespace-pre-wrap">{item.takeaways}</p>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
