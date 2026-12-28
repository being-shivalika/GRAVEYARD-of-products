import { useMemo } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { ARCHIVED_PROJECT_STATUSES, CLOSED_JOB_STATUSES, CLOSED_OPP_STATUSES, relativeTime } from '../types/constants';
import CategoryBadge from '../Components/ui/CategoryBadge';
import StatusBadge from '../Components/ui/StatusBadge';
import EmptyState from '../Components/ui/EmptyState';
import CharacterSprite from '../Components/world/CharacterSprite';
import { ParallaxStage, ParallaxLayer, ScrollReveal } from '../Components/world/DepthPrimitives';
import { useWorld } from '../Components/world/WorldEffects';
import { IconRestore, IconArrowUpRight, IconEdit } from '../Components/ui/Icons';

const GRAVESTONE_VARIANTS = ['gravestoneRip', 'gravestoneCross', 'ravenGravestone', 'gravestoneSkull', 'woodenCross'];

export default function ArchiveView() {
  const { projects, jobs, opportunities, updateProject, updateJob, updateOpportunity, openEdit, pushToast } = useArchive();
  const { celebrate } = useWorld();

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
      restore: () => {
        updateProject(p._id, { status: 'In Development' });
        pushToast(`Revived "${p.name}"`, 'success');
        celebrate({ character: 'friendly', title: 'Back from the dead.', subtitle: `${p.name} is active again.`, xp: 35 });
      },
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
      restore: () => {
        updateJob(j._id, { status: 'Tracking' });
        pushToast(`Restored "${j.company}"`, 'success');
        celebrate({ character: 'disappearing', title: 'Application restored.', subtitle: j.company });
      },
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
      restore: () => {
        updateOpportunity(o._id, { status: 'Shortlisted' });
        pushToast(`Restored "${o.name}"`, 'success');
        celebrate({ character: 'lantern', title: 'Opportunity restored.', subtitle: o.name });
      },
    })),
  ].sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0)), [projects, jobs, opportunities, updateProject, updateJob, updateOpportunity, pushToast, celebrate]);

  return (
    <div className="max-w-[1140px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10 space-y-7">
      {/* Atmospheric Layered Graveyard Banner */}
      <ParallaxStage className="rounded-[16px] bg-white border border-[var(--border-default)] overflow-hidden shadow-[var(--shadow-depth-sm)]">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 80% 20%, rgba(252,211,77,0.14), transparent 45%), linear-gradient(180deg, rgba(248,248,246,0.2) 0%, rgba(240,240,237,0.6) 100%)',
          }}
        />
        <div className="relative grid grid-cols-1 md:grid-cols-12 items-center gap-4 p-6 sm:p-8 lg:p-9 min-h-[206px]">
          <div className="relative z-20 md:col-span-7 space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-[#FEF3C7] border border-[#F0D58C] text-[#5A3E0A] text-[11px] font-semibold">
              <span>Graveyard</span>
              <span className="font-mono tabular-nums">· {archived.length} entries</span>
            </div>
            <h1 className="font-display text-[30px] sm:text-[38px] font-semibold text-[#242424] tracking-[-0.028em] leading-[1.08]">
              Not every idea makes it. Every idea teaches something.
            </h1>
            <p className="text-[14.5px] text-[#5D5D59] leading-relaxed max-w-lg">
              Abandoned ideas and what they taught you.
            </p>
          </div>

          <div aria-hidden="true" className="hidden md:block md:col-span-5 relative h-[182px] pointer-events-none select-none">
            <ParallaxLayer depth={-10} className="absolute right-[110px] top-[-6px] z-0">
              <CharacterSprite name="moonGothic" className="w-28 h-28 opacity-90" softShadow priority />
            </ParallaxLayer>
            <ParallaxLayer depth={6} className="absolute right-[12px] bottom-[-22px] z-10">
              <CharacterSprite name="mistGrey" className="w-48 h-32 opacity-45 animate-mist-drift" softShadow priority />
            </ParallaxLayer>
            <ParallaxLayer depth={12} className="absolute right-[16px] bottom-[-10px] z-20">
              <CharacterSprite name="cemeteryGate" className="w-40 h-38" priority />
            </ParallaxLayer>
            <ParallaxLayer depth={18} className="absolute right-[150px] bottom-[-4px] z-30">
              <CharacterSprite name="ravenGravestone" className="w-28 h-36 animate-gravestone-settle" priority />
            </ParallaxLayer>
            <ParallaxLayer depth={-16} className="absolute right-[215px] top-[14px] z-20">
              <CharacterSprite name="batGothic" className="w-16 h-12 animate-float-slow" softShadow priority />
            </ParallaxLayer>
          </div>
        </div>
      </ParallaxStage>

      {archived.length === 0 ? (
        <EmptyState
          character="gravestoneRip"
          title="Nothing buried yet."
          message="Archived projects and closed applications rest here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {archived.map((item, idx) => {
            const stone = item.type === 'project'
              ? GRAVESTONE_VARIANTS[idx % GRAVESTONE_VARIANTS.length]
              : item.type === 'job'
                ? 'gravestoneCross'
                : 'rose';
            return (
              <ScrollReveal key={`${item.label}-${item.id}`} delay={Math.min(idx * 40, 200)}>
                <article className="h-full flex flex-col justify-between bg-white border border-[var(--border-default)] rounded-[12px] p-6 sm:p-7 gap-4 hover:border-[#D99543] hover:shadow-[var(--shadow-card-hover)] transition-all duration-200 group">
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-20 shrink-0 flex items-end justify-center">
                      <CharacterSprite
                        name={stone}
                        className="w-16 h-20 transition-transform duration-300 group-hover:-translate-y-1"
                        softShadow
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <CategoryBadge tone="neutral">{item.label}</CategoryBadge>
                        <StatusBadge status={item.status} />
                        <span className="font-mono text-[11px] text-[var(--ink-faint)]">
                          {relativeTime(item.updatedAt)}
                        </span>
                      </div>
                      <h2 className="font-display text-[20px] font-semibold text-[var(--ink-primary)] tracking-[-0.02em] leading-snug">
                        <Link to={item.to} className="hover:underline decoration-[#D99543] underline-offset-4">
                          {item.name}
                        </Link>
                      </h2>
                      {item.reason && (
                        <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed line-clamp-2">
                          {item.reason}
                        </p>
                      )}
                    </div>
                  </div>

                  {item.lesson && (
                    <div className="rounded-[9px] bg-[#FAF8F4] border border-[var(--border-light)] px-3.5 py-2.5 text-[12.5px] text-[var(--ink-secondary)] leading-relaxed">
                      <span className="font-semibold text-[var(--ink-primary)]">What we learned: </span>
                      {item.lesson}
                    </div>
                  )}

                  {item.revival && (
                    <div className="rounded-[9px] bg-[#FFFBEB] border border-[#F0D58C] px-4 py-2.5 text-[12.5px] text-[#5A3E0A]">
                      <span className="font-semibold">Revival note: </span>
                      {item.revival}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-[var(--border-light)]">
                    <button
                      type="button"
                      onClick={() => openEdit(item.type, item.raw)}
                      className="nb-btn-ghost h-8 min-h-[32px] px-2.5 text-[12.5px]"
                    >
                      <IconEdit className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={item.restore}
                      className="nb-btn-primary h-8 min-h-[32px] px-3 text-[12.5px]"
                    >
                      <IconRestore className="w-3.5 h-3.5" />
                      {item.label === 'Project' ? 'Revive idea' : 'Restore'}
                    </button>
                    <Link
                      to={item.to}
                      className="nb-btn-secondary w-8 h-8 min-h-[32px] px-0"
                      aria-label="Open details"
                    >
                      <IconArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
              </ScrollReveal>
            );
          })}
        </div>
      )}
    </div>
  );
}
