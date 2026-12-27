import { useMemo } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { ARCHIVED_PROJECT_STATUSES, CLOSED_JOB_STATUSES, CLOSED_OPP_STATUSES, relativeTime } from '../types/constants';
import PageHeader from '../Components/ui/PageHeader';
import CategoryBadge from '../Components/ui/CategoryBadge';
import StatusBadge from '../Components/ui/StatusBadge';
import EmptyState from '../Components/ui/EmptyState';
import { IconArchiveBox, IconRestore, IconArrowUpRight } from '../Components/ui/Icons';

const ARCHIVE_SURFACES = [
  'var(--pastel-rose)',
  'var(--pastel-peach)',
  'var(--pastel-lavender)',
  'var(--bg-surface)',
];

export default function ArchiveView() {
  const { projects, jobs, opportunities, updateProject, updateJob, updateOpportunity, pushToast } = useArchive();

  const archived = useMemo(() => [
    ...projects.filter((p) => ARCHIVED_PROJECT_STATUSES.includes(p.status)).map((p) => ({
      id: p._id,
      label: 'Project',
      name: p.name,
      status: p.status,
      note: p.docs?.finalOutcome || p.shortDescription,
      lesson: p.docs?.learned || p.docs?.futureResurrection || '',
      updatedAt: p.updatedAt,
      to: `/project/${p.slug}`,
      restore: () => { updateProject(p._id, { status: 'In Development' }); pushToast(`Revived "${p.name}"`, 'success'); },
    })),
    ...jobs.filter((j) => CLOSED_JOB_STATUSES.includes(j.status)).map((j) => ({
      id: j._id,
      label: 'Application',
      name: `${j.company} — ${j.title}`,
      status: j.status,
      note: j.outcome || j.prepSections?.finalReflection || 'Closed application.',
      lesson: '',
      updatedAt: j.updatedAt,
      to: `/jobs/${j._id}`,
      restore: () => { updateJob(j._id, { status: 'Tracking' }); pushToast(`Restored "${j.company}"`, 'success'); },
    })),
    ...opportunities.filter((o) => CLOSED_OPP_STATUSES.includes(o.status)).map((o) => ({
      id: o._id,
      label: 'Opportunity',
      name: o.name,
      status: o.status,
      note: o.organization,
      lesson: '',
      updatedAt: o.updatedAt,
      to: `/opportunities/${o._id}`,
      restore: () => { updateOpportunity(o._id, { status: 'Shortlisted' }); pushToast(`Restored "${o.name}"`, 'success'); },
    })),
  ].sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0)), [projects, jobs, opportunities, updateProject, updateJob, updateOpportunity, pushToast]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-6 sm:py-7 space-y-5">
      <PageHeader
        icon={IconArchiveBox}
        title="Archive"
        count={archived.length}
        countTone="rose"
        subtitle="Abandoned builds, closed applications, and expired opportunities — preserved for reflection."
      />

      {archived.length === 0 ? (
        <EmptyState
          icon={<IconArchiveBox className="w-6 h-6" />}
          tone="rose"
          title="The archive shelf is quiet"
          message="Abandoned projects, rejected applications, and expired opportunities are preserved here automatically."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {archived.map((item, idx) => (
            <article
              key={`${item.label}-${item.id}`}
              className="p-5 rounded-[20px] flex flex-col gap-3 transition-transform hover:-translate-y-0.5"
              style={{ backgroundColor: ARCHIVE_SURFACES[idx % ARCHIVE_SURFACES.length] }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <CategoryBadge tone="surface">{item.label}</CategoryBadge>
                  <h2 className="text-[17px] font-semibold text-[var(--ink-primary)] leading-snug">
                    <Link to={item.to} className="hover:underline">{item.name}</Link>
                  </h2>
                </div>
                <StatusBadge status={item.status} className="bg-[var(--bg-surface)]/80" />
              </div>

              {item.note && (
                <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed line-clamp-3">
                  {item.note}
                </p>
              )}

              {item.lesson && (
                <div className="p-3 rounded-xl bg-[var(--bg-surface)]/65 text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                  <span className="font-semibold text-[var(--ink-primary)]">Notes: </span>
                  <span className="line-clamp-2">{item.lesson}</span>
                </div>
              )}

              <div className="pt-2 mt-auto border-t border-black/5 flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
                  {relativeTime(item.updatedAt)}
                </span>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={item.restore}
                    className="h-8 px-3 rounded-full bg-[var(--bg-surface)] text-[var(--ink-primary)] text-[12px] font-medium inline-flex items-center gap-1.5 hover:bg-[var(--ink-primary)] hover:text-white transition-colors cursor-pointer"
                  >
                    <IconRestore className="w-3 h-3" /> {item.label === 'Project' ? 'Revive' : 'Restore'}
                  </button>
                  <Link
                    to={item.to}
                    className="w-8 h-8 rounded-full bg-[var(--bg-surface)]/80 flex items-center justify-center text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
                    aria-label="Open details"
                  >
                    <IconArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
