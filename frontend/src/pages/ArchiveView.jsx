import { useMemo } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { ARCHIVED_PROJECT_STATUSES, CLOSED_JOB_STATUSES, CLOSED_OPP_STATUSES, relativeTime } from '../types/constants';
import StatusBadge from '../Components/ui/StatusBadge';
import EmptyState from '../Components/ui/EmptyState';
import { IconArchiveBox, IconRestore, IconArrowUpRight } from '../Components/ui/Icons';

export default function ArchiveView() {
  const { projects, jobs, opportunities, updateProject, updateJob, updateOpportunity, pushToast } = useArchive();

  const archived = useMemo(() => [
    ...projects.filter((p) => ARCHIVED_PROJECT_STATUSES.includes(p.status)).map((p) => ({ id: p._id, label: 'Project', name: p.name, status: p.status, note: p.docs?.finalOutcome || p.shortDescription, updatedAt: p.updatedAt, to: `/project/${p.slug}`, restore: () => { updateProject(p._id, { status: 'In Development' }); pushToast(`Restored "${p.name}"`, 'success'); } })),
    ...jobs.filter((j) => CLOSED_JOB_STATUSES.includes(j.status)).map((j) => ({ id: j._id, label: 'Job', name: `${j.company} — ${j.title}`, status: j.status, note: j.outcome || j.prepSections?.finalReflection || 'Closed application.', updatedAt: j.updatedAt, to: `/jobs/${j._id}`, restore: () => { updateJob(j._id, { status: 'Tracking' }); pushToast(`Restored "${j.company}"`, 'success'); } })),
    ...opportunities.filter((o) => CLOSED_OPP_STATUSES.includes(o.status)).map((o) => ({ id: o._id, label: 'Opportunity', name: o.name, status: o.status, note: o.organization, updatedAt: o.updatedAt, to: `/opportunities/${o._id}`, restore: () => { updateOpportunity(o._id, { status: 'Shortlisted' }); pushToast(`Restored "${o.name}"`, 'success'); } })),
  ].sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0)), [projects, jobs, opportunities, updateProject, updateJob, updateOpportunity, pushToast]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-[#1c1c1a] tracking-tight flex items-center gap-2"><IconArchiveBox className="w-4 h-4 text-[#52524c]" /> Archive <span className="font-mono text-xs font-normal text-[#84847c]">{archived.length}</span></h1>
        <p className="text-xs text-[#787870]">Abandoned builds, rejected applications, and expired opportunities — preserved for reflection.</p>
      </div>

      {archived.length === 0 ? (
        <EmptyState icon={<IconArchiveBox className="w-8 h-8" />} title="Archive is empty" message="Closed or abandoned records appear here automatically." />
      ) : (
        <div className="rounded-lg border border-[#e8e8e3] bg-white overflow-x-auto">
          <table className="nb-table">
            <thead><tr><th>Type</th><th>Record</th><th>Status</th><th>Updated</th><th className="text-right">Actions</th></tr></thead>
            <tbody>
              {archived.map((item) => (
                <tr key={`${item.label}-${item.id}`}>
                  <td className="font-mono text-[10px] uppercase text-[#7c7c74]">{item.label}</td>
                  <td><Link to={item.to} className="font-medium text-[#1c1c1a] hover:underline block">{item.name}</Link><div className="text-[11px] text-[#7c7c74] truncate max-w-md">{item.note}</div></td>
                  <td><StatusBadge status={item.status} /></td>
                  <td className="font-mono text-[11px] text-[#84847c] whitespace-nowrap">{relativeTime(item.updatedAt)}</td>
                  <td className="text-right whitespace-nowrap"><div className="inline-flex gap-1"><button type="button" onClick={item.restore} className="nb-btn-secondary h-7 px-2 text-[11px]"><IconRestore className="w-3 h-3" /> Restore</button><Link to={item.to} className="nb-btn-ghost h-7 px-1.5"><IconArrowUpRight className="w-3.5 h-3.5" /></Link></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
