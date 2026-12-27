import { useEffect } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../../data/archiveStore';
import { PROJECT_STATUSES, JOB_STATUSES, OPPORTUNITY_STATUSES, PRIORITIES, formatDate } from '../../types/constants';
import StatusBadge from './StatusBadge';
import PriorityBadge from './PriorityBadge';
import DeadlineBadge from './DeadlineBadge';
import {
  IconX,
  IconArrowUpRight,
  IconExternal,
  IconTrash,
  IconEdit,
  IconBuilding,
  IconGrave,
  IconVampire,
  IconLantern,
  IconBook,
} from './Icons';

import { getToneClass, getButtonClass } from '../../utils/pastelTokens';

const TYPE_META = {
  company: { icon: IconBuilding, label: 'Company', tone: 'blue' },
  project: { icon: IconGrave, label: 'Project', tone: 'lavender' },
  job: { icon: IconVampire, label: 'Application', tone: 'blue' },
  opportunity: { icon: IconLantern, label: 'Opportunity', tone: 'sage' },
  learning: { icon: IconBook, label: 'Learning', tone: 'rose' },
};

export default function RecordPeekDrawer() {
  const {
    peekRecord, setPeekRecord,
    companies, projects, jobs, opportunities, learningLogs,
    updateCompany, updateProject, updateJob, updateOpportunity, updateLearningLog,
    deleteCompany, deleteProject, deleteJob, deleteOpportunity, deleteLearningLog,
    openEdit, confirm, pushToast,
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
      onDelete = async () => { if (await confirm({ title: `Delete "${item.name}"?`, message: 'Remove this company research profile.', confirmLabel: 'Delete', tone: 'danger' })) await deleteCompany(id); };
    }
  } else if (type === 'project') {
    item = projects.find((x) => x._id === id);
    if (item) {
      fullUrl = `/project/${item.slug}`;
      statuses = PROJECT_STATUSES;
      onStatus = (s) => { updateProject(id, { status: s }); pushToast(`Status → ${s}`, 'success'); };
      onPriority = (p) => updateProject(id, { priority: p });
      onDelete = async () => { if (await confirm({ title: `Delete "${item.name}"?`, message: 'Remove this project permanently.', confirmLabel: 'Delete', tone: 'danger' })) await deleteProject(id); };
    }
  } else if (type === 'job') {
    item = jobs.find((x) => x._id === id);
    if (item) {
      fullUrl = `/jobs/${item._id}`;
      statuses = JOB_STATUSES;
      onStatus = (s) => { updateJob(id, { status: s }); pushToast(`Status → ${s}`, 'success'); };
      onPriority = (p) => updateJob(id, { priority: p });
      onDelete = async () => { if (await confirm({ title: `Delete "${item.title}"?`, message: 'Remove this application permanently.', confirmLabel: 'Delete', tone: 'danger' })) await deleteJob(id); };
    }
  } else if (type === 'opportunity') {
    item = opportunities.find((x) => x._id === id);
    if (item) {
      fullUrl = `/opportunities/${item._id}`;
      statuses = OPPORTUNITY_STATUSES;
      onStatus = (s) => { updateOpportunity(id, { status: s }); pushToast(`Status → ${s}`, 'success'); };
      onPriority = (p) => updateOpportunity(id, { priority: p });
      onDelete = async () => { if (await confirm({ title: `Delete "${item.name}"?`, message: 'Remove this opportunity permanently.', confirmLabel: 'Delete', tone: 'danger' })) await deleteOpportunity(id); };
    }
  } else if (type === 'learning') {
    item = learningLogs.find((x) => x._id === id);
    if (item) {
      fullUrl = '/learning';
      statuses = ['Queued', 'In Progress', 'Completed'];
      onStatus = (s) => updateLearningLog(id, { status: s });
      onPriority = (p) => updateLearningLog(id, { priority: p });
      onDelete = async () => { if (await confirm({ title: `Delete "${item.title}"?`, message: 'Remove this learning record.', confirmLabel: 'Delete', tone: 'danger' })) await deleteLearningLog(id); };
    }
  }

  if (!item) return null;
  const meta = TYPE_META[type] || TYPE_META.project;
  const TypeIcon = meta.icon;
  const toneClass = getToneClass(meta.tone);
  const title = item.name || item.title;
  const sub = type === 'job' ? item.company : type === 'opportunity' ? item.organization : item.industry || item.category || item.type;
  const summary = item.shortDescription || item.description || item.summary || item.researchNotes || '';
  const extUrl = item.liveUrl || item.githubUrl || item.postingUrl || item.careersUrl || item.website || item.url || '';

  return (
    <div className="fixed inset-0 z-50 flex justify-end pointer-events-none">
      <div className="fixed inset-0 bg-[#252525]/22 pointer-events-auto" onClick={() => setPeekRecord(null)} />
      <aside className={`${toneClass} relative z-10 w-full max-w-md h-full bg-[var(--bg-surface)] border-l border-[var(--border-default)] shadow-[var(--shadow-popover)] flex flex-col pointer-events-auto animate-slide-in-right`}>
        <div className="h-13 px-4 border-b border-[var(--border-default)] flex items-center justify-between gap-2 shrink-0 bg-[var(--bg-sidebar)]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openEdit(type, item)}
              className="nb-btn-butter h-8 min-h-[32px] px-2.5 text-[12.5px]"
            >
              <IconEdit className="w-3.5 h-3.5" /> Edit
            </button>
            {type !== 'learning' && (
              <Link to={fullUrl} onClick={() => setPeekRecord(null)} className={`${getButtonClass(meta.tone)} h-8 min-h-[32px] px-2.5 text-[12.5px]`}>
                Open <IconArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            )}
            {extUrl && (
              <a href={extUrl} target="_blank" rel="noopener noreferrer" className="nb-btn-ghost w-8 h-8 min-h-[32px] px-0" aria-label="External link"><IconExternal className="w-3.5 h-3.5" /></a>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button type="button" onClick={onDelete} className="w-8 h-8 flex items-center justify-center rounded-[8px] text-[var(--ink-secondary)] hover:text-[#562C37] hover:bg-[#EBCFD7] cursor-pointer transition-colors" aria-label="Delete"><IconTrash className="w-4 h-4" /></button>
            <button type="button" onClick={() => setPeekRecord(null)} className="w-8 h-8 flex items-center justify-center rounded-[8px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors" aria-label="Close"><IconX className="w-4 h-4" /></button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-2.5">
              <span className="nb-icon-chip w-6 h-6 rounded-[6px]">
                <TypeIcon className="w-3.5 h-3.5" />
              </span>
              <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
                {meta.label}{sub ? ` · ${sub}` : ''}
              </span>
            </div>
            <h2 className="text-[20px] font-semibold text-[var(--ink-primary)] leading-snug tracking-[-0.02em]">{title}</h2>
            <div className="flex flex-wrap gap-1.5 mt-3">
              {item.status && <StatusBadge status={item.status} />}
              <PriorityBadge priority={item.priority || 'Medium'} />
              {item.deadline && <DeadlineBadge date={item.deadline} compact />}
              {item.remoteIndia && <span className="px-2 py-0.5 rounded-[5px] bg-[var(--accent-sage-tint)] border border-[var(--accent-sage-border)] text-[11.5px] font-medium text-[var(--accent-sage-ink)]">Remote India</span>}
            </div>
          </div>

          <div className="border-y border-[var(--border-default)] divide-y divide-[var(--border-light)] text-[13px]">
            {onStatus && (
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-[var(--ink-muted)]">Status</span>
                <select value={item.status} onChange={(e) => onStatus(e.target.value)} className="nb-select-inline">
                  {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            )}
            {onPriority && (
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-[var(--ink-muted)]">Priority</span>
                <select value={item.priority || 'Medium'} onChange={(e) => onPriority(e.target.value)} className="nb-select-inline">
                  {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            )}
            <div className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-[var(--ink-muted)]">Updated</span>
              <span className="font-mono text-[12px] text-[var(--ink-secondary)]">{formatDate(item.updatedAt || item.createdAt)}</span>
            </div>
          </div>

          {summary && (
            <div className="space-y-1.5">
              <div className="nb-label mb-0">Summary</div>
              <p className="text-[14px] text-[var(--ink-primary)] leading-relaxed whitespace-pre-wrap">{summary}</p>
            </div>
          )}

          {item.takeaways && (
            <div className="p-3.5 rounded-[8px] bg-[var(--accent-orange-tint)] border border-[var(--accent-orange-border)] space-y-1">
              <div className="text-[12px] font-semibold text-[var(--accent-orange-ink)]">Key Takeaways</div>
              <p className="text-[13.5px] text-[var(--ink-primary)] leading-relaxed whitespace-pre-wrap">{item.takeaways}</p>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
