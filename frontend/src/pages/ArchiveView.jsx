import { useMemo } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { ARCHIVED_PROJECT_STATUSES, CLOSED_JOB_STATUSES, CLOSED_OPP_STATUSES, relativeTime } from '../types/constants';
import PageHeader from '../Components/ui/PageHeader';
import CategoryBadge from '../Components/ui/CategoryBadge';
import StatusBadge from '../Components/ui/StatusBadge';
import EmptyState from '../Components/ui/EmptyState';
import { IconArchiveBox, IconRestore, IconArrowUpRight, IconEdit } from '../Components/ui/Icons';

export default function ArchiveView() {
  const { projects, jobs, opportunities, updateProject, updateJob, updateOpportunity, openEdit, pushToast } = useArchive();

  const archived = useMemo(() => [
    ...projects.filter((p) => ARCHIVED_PROJECT_STATUSES.includes(p.status)).map((p) => ({
      id: p._id,
      type: 'project',
      raw: p,
      label: 'Project',
      name: p.name,
      status: p.status,
      reason: p.abandonmentReason || p.docs?.finalOutcome || p.shortDescription || '',
      lesson: p.docs?.learned || p.lessonsLearned || '',
      revival: p.docs?.futureResurrection || '',
      updatedAt: p.updatedAt,
      to: `/project/${p.slug}`,
      restore: () => { updateProject(p._id, { status: 'In Development' }); pushToast(`Revived "${p.name}"`, 'success'); },
    })),
    ...jobs.filter((j) => CLOSED_JOB_STATUSES.includes(j.status)).map((j) => ({
      id: j._id,
      type: 'job',
      raw: j,
      label: 'Application',
      name: `${j.company} — ${j.title}`,
      status: j.status,
      reason: j.outcome || 'Closed application.',
      lesson: j.prepSections?.finalReflection || '',
      revival: '',
      updatedAt: j.updatedAt,
      to: `/jobs/${j._id}`,
      restore: () => { updateJob(j._id, { status: 'Tracking' }); pushToast(`Restored "${j.company}"`, 'success'); },
    })),
    ...opportunities.filter((o) => CLOSED_OPP_STATUSES.includes(o.status)).map((o) => ({
      id: o._id,
      type: 'opportunity',
      raw: o,
      label: 'Opportunity',
      name: o.name,
      status: o.status,
      reason: o.organization || '',
      lesson: o.notes || o.prep?.notes || '',
      revival: '',
      updatedAt: o.updatedAt,
      to: `/opportunities/${o._id}`,
      restore: () => { updateOpportunity(o._id, { status: 'Shortlisted' }); pushToast(`Restored "${o.name}"`, 'success'); },
    })),
  ].sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0)), [projects, jobs, opportunities, updateProject, updateJob, updateOpportunity, pushToast]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 space-y-6">
      <PageHeader
        icon={IconArchiveBox}
        title="Archive"
        count={archived.length}
        countTone="rose"
        subtitle="Retired projects, closed applications, and expired opportunities — preserved with lessons and revival notes."
      />

      {archived.length === 0 ? (
        <EmptyState
          icon={<IconArchiveBox className="w-5 h-5" />}
          tone="rose"
          title="The archive is empty"
          message="Abandoned projects, rejected applications, and expired opportunities appear here automatically for future reflection."
        />
      ) : (
        <div className="space-y-4">
          {archived.map((item) => (
            <article
              key={`${item.label}-${item.id}`}
              className="tone-rose ed-card-interactive p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <CategoryBadge tone="rose">{item.label}</CategoryBadge>
                    <StatusBadge status={item.status} />
                    <span className="font-mono text-[11.5px] text-[var(--ink-secondary)]">
                      {relativeTime(item.updatedAt)}
                    </span>
                  </div>
                  <h2 className="text-[18px] font-semibold text-[var(--ink-primary)] tracking-[-0.015em] leading-snug">
                    <Link to={item.to} className="hover:underline decoration-[#AD6878] underline-offset-4">
                      {item.name}
                    </Link>
                  </h2>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(item.type, item.raw)}
                    className="nb-btn-butter h-8 min-h-[32px] px-2.5 text-[12.5px]"
                  >
                    <IconEdit className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={item.restore}
                    className="nb-btn-sage h-8 min-h-[32px] px-2.5 text-[12.5px]"
                  >
                    <IconRestore className="w-3.5 h-3.5" />
                    {item.label === 'Project' ? 'Revive' : 'Restore'}
                  </button>
                  <Link
                    to={item.to}
                    className="nb-btn-ghost w-8 h-8 min-h-[32px] px-0"
                    aria-label="Open details"
                  >
                    <IconArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {(item.reason || item.lesson || item.revival) && (
                <dl className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-3 border-t border-[var(--border-light)] text-[13.5px]">
                  {item.reason && (
                    <div className="p-3 rounded-[10px] bg-[#F6EBEE] border border-[#DAB4C0]/60 space-y-1">
                      <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#562C37]">
                        {item.label === 'Project' ? 'Outcome / Reason' : 'Summary'}
                      </dt>
                      <dd className="text-[#252525]/85 leading-relaxed line-clamp-3">{item.reason}</dd>
                    </div>
                  )}
                  {item.lesson && (
                    <div className="p-3 rounded-[10px] bg-[#F9F3DE] border border-[#DECB86]/60 space-y-1">
                      <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#4D401E]">
                        Lessons Learned
                      </dt>
                      <dd className="text-[#252525]/85 leading-relaxed line-clamp-3">{item.lesson}</dd>
                    </div>
                  )}
                  {item.revival && (
                    <div className="p-3 rounded-[10px] bg-[#EDF4EB] border border-[#B4CFB0]/60 space-y-1">
                      <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#2E442A]">
                        Revival Potential
                      </dt>
                      <dd className="text-[#252525]/85 leading-relaxed line-clamp-3">{item.revival}</dd>
                    </div>
                  )}
                </dl>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
