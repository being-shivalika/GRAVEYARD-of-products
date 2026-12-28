import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../data/archiveStore';
import {
  daysUntil,
  normalizeProjectStatus,
  CLOSED_JOB_STATUSES,
  CLOSED_OPP_STATUSES,
} from '../types/constants';
import { PipelineBars } from '../Components/ui/Charts';
import StatusBadge from '../Components/ui/StatusBadge';
import DeadlineBadge from '../Components/ui/DeadlineBadge';
import CharacterSprite from '../Components/world/CharacterSprite';
import QuestsPanel from '../Components/world/QuestsPanel';
import InventoryPreview from '../Components/world/InventoryPreview';
import DailyNoteCard from '../Components/world/DailyNoteCard';
import MilestonesPanel from '../Components/world/MilestonesPanel';
import { ParallaxStage, ParallaxLayer, ScrollReveal } from '../Components/world/DepthPrimitives';
import {
  IconPlus,
  IconSearch,
  IconArrowUpRight,
  IconChevronDown,
  IconGrave,
  IconVampire,
  IconLantern,
  IconBook,
  IconLayers,
} from '../Components/ui/Icons';

export default function Overview() {
  const {
    user,
    settings,
    companies,
    projects,
    jobs,
    opportunities,
    skills,
    learningLogs,
    openQuickAdd,
    setCommandOpen,
    setPeekRecord,
  } = useArchive();

  const [showPipelineMobile, setShowPipelineMobile] = useState(false);

  const stats = useMemo(() => {
    const norm = projects.map((p) => ({ ...p, status: normalizeProjectStatus(p.status) }));
    const activeProjects = norm.filter((p) => ['In Development', 'Planning', 'Idea', 'On Hold'].includes(p.status));
    const completedProjects = norm.filter((p) => p.status === 'Completed');
    const archivedProjects = norm.filter((p) => ['Abandoned', 'Archived'].includes(p.status));
    const activeJobs = jobs.filter((j) => !CLOSED_JOB_STATUSES.includes(j.status) && j.status !== 'Offer');
    const interviews = jobs.filter((j) => ['Interviewing', 'Interview', 'Assessment'].includes(j.status));
    const activeOpps = opportunities.filter((o) => !CLOSED_OPP_STATUSES.includes(o.status) && o.status !== 'Closed');

    const deadlines = [
      ...opportunities
        .filter((o) => o.deadline && !CLOSED_OPP_STATUSES.includes(o.status) && o.status !== 'Selected' && o.status !== 'Closed')
        .map((o) => ({ id: o._id, label: o.name, sub: o.category, kind: 'Deadline', date: o.deadline, days: daysUntil(o.deadline), to: `/opportunities/${o._id}` })),
      ...jobs
        .filter((j) => j.deadline && !CLOSED_JOB_STATUSES.includes(j.status) && j.status !== 'Offer')
        .map((j) => ({ id: j._id, label: `${j.company} — ${j.title}`, sub: j.status, kind: 'Application', date: j.deadline, days: daysUntil(j.deadline), to: `/jobs/${j._id}` })),
    ]
      .filter((d) => d.days !== null)
      .sort((a, b) => a.days - b.days);

    const pipeline = [
      { label: 'Interested / Open', match: (s) => ['Not Researched', 'Tracking', 'Interested', 'Open'].includes(s), color: '#B5B4AE' },
      { label: 'Preparing', match: (s) => s === 'Preparing', color: '#D99543' },
      { label: 'Applied', match: (s) => s === 'Applied', color: '#FCD34D' },
      { label: 'Assessment', match: (s) => s === 'Assessment', color: '#777777' },
      { label: 'Interview', match: (s) => ['Interviewing', 'Interview'].includes(s), color: '#242424' },
      { label: 'Offer', match: (s) => s === 'Offer', color: '#A5B49D' },
    ].map((st) => ({ label: st.label, color: st.color, count: jobs.filter((j) => st.match(j.status)).length }));

    return { activeProjects, completedProjects, archivedProjects, activeJobs, interviews, activeOpps, deadlines, pipeline };
  }, [projects, jobs, opportunities]);

  const isEmpty = projects.length === 0 && jobs.length === 0 && opportunities.length === 0 && companies.length === 0;
  const urgentSoon = stats.deadlines.some((d) => d.days <= 7);
  const firstName = user?.name ? user.name.split(' ')[0] : '';

  return (
    <div className="max-w-[1260px] mx-auto px-5 sm:px-7 lg:px-10 pt-7 pb-10 space-y-8">
      {/* ============================================================
          WELCOME HERO — Ghost + Tombstone Identity (Calm & Compact)
          ============================================================ */}
      <ParallaxStage className="rounded-[14px] bg-white border border-[var(--border-default)] overflow-hidden shadow-[var(--shadow-depth-sm)]">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 86% 35%, rgba(252,211,77,0.16), transparent 42%), radial-gradient(circle at 96% 85%, rgba(217,149,67,0.09), transparent 36%)',
          }}
        />

        <div className="relative grid grid-cols-1 md:grid-cols-12 items-center gap-6 p-7 sm:p-9">
          <div className="relative z-20 md:col-span-8 space-y-3.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-[#FEF3C7] border border-[#F0D58C] text-[11px] font-semibold text-[#5A3E0A]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D99543]" />
              <span>{settings?.ownerLabel || 'Personal Notebook & Career Journal'}</span>
              {firstName && <span className="opacity-70">· {firstName}</span>}
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-[30px] sm:text-[38px] font-semibold text-[#242424] tracking-[-0.028em] leading-[1.08]">
                Everything you&apos;re working towards, in one place.
              </h1>
              <p className="text-[14.5px] sm:text-[15.5px] text-[#5D5D59] leading-relaxed max-w-xl">
                Organise your goals, build your skills, manage your projects and keep track of every opportunity — and preserve the progress you make along the way.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1.5">
              <button type="button" onClick={() => openQuickAdd('project')} className="nb-btn-primary">
                <IconPlus className="w-3.5 h-3.5" />
                <span>New entry</span>
              </button>
              <button type="button" onClick={() => setCommandOpen(true)} className="nb-btn-secondary">
                <IconSearch className="w-3.5 h-3.5" />
                <span>Search</span>
                <kbd className="hidden sm:inline font-mono text-[10px] px-1.5 py-0.5 rounded-[4px] bg-[#F0F0ED] text-[#5D5D59] border border-[#E8E7E3] leading-none">
                  ⌘K
                </kbd>
              </button>
            </div>
          </div>

          {/* Cute Ghost + Tombstone Duo */}
          <div
            aria-hidden="true"
            className="hidden md:flex md:col-span-4 relative h-[168px] items-end justify-center select-none pointer-events-none"
          >
            <ParallaxLayer depth={-8} className="absolute right-[24px] bottom-[-6px] z-10">
              <CharacterSprite name="gravestoneRip" className="w-32 h-36" priority />
            </ParallaxLayer>
            <ParallaxLayer depth={14} className="absolute right-[122px] bottom-[2px] z-20">
              <CharacterSprite name="friendly" className="w-28 h-28 animate-ghost-enter" priority />
            </ParallaxLayer>
            <ParallaxLayer depth={-12} className="absolute right-[14px] top-[6px] z-0">
              <CharacterSprite name="bat" className="w-12 h-8 opacity-75 animate-float-slow" softShadow priority />
            </ParallaxLayer>
          </div>

          {/* Mobile compact Ghost + Tombstone */}
          <div className="flex md:hidden items-end justify-center gap-1 pt-2 -mb-2 pointer-events-none">
            <CharacterSprite name="friendly" className="w-20 h-20 animate-ghost-enter" priority />
            <CharacterSprite name="gravestoneRip" className="w-20 h-24 -ml-2" priority />
          </div>
        </div>
      </ParallaxStage>

      {/* ============================================================
          NEW PERSONAL PROGRESS SYSTEM (Quests → Progress/Chest → Inventory → Daily Note)
          ============================================================ */}
      <QuestsPanel />
      <InventoryPreview />
      <DailyNoteCard />

      {/* ============================================================
          RESTRAINED SNAPSHOT (4 calm cards — preserved below new sections)
          ============================================================ */}
      <section aria-label="Notebook snapshot" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SnapshotCard
          label="Active projects"
          value={stats.activeProjects.length}
          meta={`${stats.completedProjects.length} completed · ${stats.archivedProjects.length} in graveyard`}
          to="/projects"
          icon={IconGrave}
        />
        <SnapshotCard
          label="Applications"
          value={stats.activeJobs.length}
          meta={`${stats.interviews.length} active interviews`}
          to="/jobs"
          icon={IconVampire}
        />
        <SnapshotCard
          label="Saved opportunities"
          value={stats.activeOpps.length}
          meta={stats.deadlines[0] ? `Next due in ${stats.deadlines[0].days}d` : 'No upcoming deadlines'}
          to="/opportunities"
          icon={IconLantern}
          highlight={urgentSoon}
        />
        <SnapshotCard
          label="Learning notes"
          value={learningLogs.length}
          meta={`${skills.length} skills · ${companies.length} dream companies`}
          to="/learning"
          icon={IconBook}
        />
      </section>

      {isEmpty && (
        <section className="rounded-[12px] bg-white border border-[var(--border-default)] p-8 sm:p-10 text-center space-y-3.5">
          <div className="flex items-end justify-center gap-1">
            <CharacterSprite name="friendly" className="w-20 h-20" animation="float" />
            <CharacterSprite name="gravestoneRip" className="w-18 h-22 -ml-2 opacity-90" />
          </div>
          <h2 className="font-display text-[22px] font-semibold text-[#242424]">
            Start building your record.
          </h2>
          <p className="text-[14px] text-[#777777] max-w-md mx-auto leading-relaxed">
            Add a project, an idea, a skill, or an opportunity worth pursuing.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <button type="button" onClick={() => openQuickAdd('project')} className="nb-btn-primary">
              <IconPlus className="w-3.5 h-3.5" /> Add Project
            </button>
            <button type="button" onClick={() => openQuickAdd('idea')} className="nb-btn-amber">
              <IconPlus className="w-3.5 h-3.5" /> Save an Idea
            </button>
            <button type="button" onClick={() => openQuickAdd('opportunity')} className="nb-btn-secondary">
              <IconPlus className="w-3.5 h-3.5" /> Save Opportunity
            </button>
            <Link to="/settings" className="nb-btn-ghost">
              Settings &amp; Backup →
            </Link>
          </div>
        </section>
      )}

      {/* ============================================================
          MAIN NOTEBOOK LAYOUT
          ============================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Current Focus + Application Summary */}
        <div className="lg:col-span-7 space-y-6">
          <ScrollReveal>
            <section className="rounded-[12px] bg-white border border-[var(--border-default)] p-6 space-y-4">
              <div className="flex items-end justify-between gap-2 pb-1">
                <div>
                  <h2 className="font-display text-[22px] font-semibold text-[#242424] leading-tight">
                    What I&apos;m working on.
                  </h2>
                  <p className="text-[13px] text-[#777777] mt-0.5">
                    Active projects and open interviews.
                  </p>
                </div>
                <Link to="/projects" className="nb-btn-tertiary shrink-0">
                  Projects →
                </Link>
              </div>

              {stats.interviews.length === 0 && stats.activeProjects.length === 0 ? (
                <div className="rounded-[10px] bg-[#F8F8F6] border border-[var(--border-default)] px-5 py-9 text-center space-y-2">
                  <CharacterSprite name="sleeping" className="w-18 h-18 mx-auto" softShadow />
                  <p className="text-[14px] font-medium text-[#242424]">Nothing active yet.</p>
                  <p className="text-[13px] text-[#777777]">Projects you&apos;re building and active interviews will show up here.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {stats.interviews.map((j) => (
                    <button
                      key={j._id}
                      type="button"
                      onClick={() => setPeekRecord({ type: 'job', id: j._id })}
                      className="ed-pastel-card w-full text-left px-4 py-4 flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="w-9 h-9 rounded-[8px] bg-[#FEF3C7] border border-[#F0D58C] flex items-center justify-center shrink-0">
                          <IconVampire className="w-4 h-4 text-[#5A3E0A]" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[14.5px] font-semibold text-[#242424] truncate">
                            {j.company} — {j.title}
                          </div>
                          <p className="text-[12.5px] text-[#777777]">Active interview stage</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge status={j.status} />
                        <IconArrowUpRight className="card-arrow w-3.5 h-3.5 text-[#96958F]" />
                      </div>
                    </button>
                  ))}

                  {stats.activeProjects.slice(0, 5).map((p) => (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => setPeekRecord({ type: 'project', id: p._id })}
                      className="ed-pastel-card w-full text-left px-4 py-4 flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="w-9 h-9 rounded-[8px] bg-[#F0F0ED] border border-[#E8E7E3] flex items-center justify-center shrink-0">
                          <IconGrave className="w-4 h-4 text-[#242424]" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[14.5px] font-semibold text-[#242424] truncate">{p.name}</div>
                          {p.shortDescription && (
                            <p className="text-[12.5px] text-[#777777] line-clamp-1 mt-0.5">
                              {p.shortDescription}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge status={p.status} />
                        <IconArrowUpRight className="card-arrow w-3.5 h-3.5 text-[#96958F]" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </ScrollReveal>

          <ScrollReveal delay={50}>
            <CollapsibleSection
              title="Application Tracker"
              icon={IconLayers}
              open={showPipelineMobile}
              onToggle={() => setShowPipelineMobile((v) => !v)}
              action={<Link to="/jobs" className="nb-btn-tertiary">View all →</Link>}
            >
              <PipelineBars stages={stats.pipeline} />
            </CollapsibleSection>
          </ScrollReveal>
        </div>

        {/* Right: Reminders / Deadlines */}
        <div className="lg:col-span-5 space-y-6">
          <ScrollReveal delay={40}>
            <section className="rounded-[12px] bg-white border border-[var(--border-default)] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <CharacterSprite
                    name="lantern"
                    className="w-9 h-12 -my-1 shrink-0"
                    animation={urgentSoon ? 'glow' : 'none'}
                    softShadow
                  />
                  <div>
                    <h2 className="font-display text-[21px] font-semibold text-[#242424] leading-tight">
                      What needs attention.
                    </h2>
                    <p className="text-[12.5px] text-[#777777]">Upcoming deadlines &amp; follow-ups.</p>
                  </div>
                </div>
                <Link to="/opportunities" className="nb-btn-tertiary shrink-0">
                  All →
                </Link>
              </div>

              {stats.deadlines.length === 0 ? (
                <div className="rounded-[10px] bg-[#F8F8F6] border border-[var(--border-default)] py-8 px-4 flex flex-col items-center text-center gap-1.5">
                  <CharacterSprite name="sleeping" className="w-18 h-18 mb-1" softShadow />
                  <p className="text-[14px] font-medium text-[#242424]">You&apos;re all caught up.</p>
                  <p className="text-[12.5px] text-[#777777]">Upcoming deadlines and follow-ups will appear here.</p>
                </div>
              ) : (
                <div className="divide-y divide-[var(--border-light)] rounded-[10px] border border-[var(--border-default)] overflow-hidden">
                  {stats.deadlines.slice(0, 6).map((d) => (
                    <Link
                      key={d.id}
                      to={d.to}
                      className="flex items-center justify-between gap-3 px-4 py-3.5 bg-white hover:bg-[#FFFBEB] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-[14px] font-medium text-[#242424] truncate">
                          {d.label}
                        </div>
                        <div className="text-[12px] text-[#777777] truncate mt-0.5">
                          {d.kind} · {d.sub}
                        </div>
                      </div>
                      <DeadlineBadge date={d.date} compact />
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </ScrollReveal>
        </div>
      </div>

      {/* ============================================================
          SELF-EXPLAINING, PERSISTED GOALS & MILESTONES JOURNAL
          ============================================================ */}
      <ScrollReveal delay={100}>
        <MilestonesPanel />
      </ScrollReveal>
    </div>
  );
}

function SnapshotCard({ label, value, meta, to, icon: Icon, highlight = false }) {
  return (
    <Link
      to={to}
      className={`block rounded-[12px] border p-5 shadow-[var(--shadow-subtle)] hover:shadow-[var(--shadow-card-hover)] hover:border-[#D99543] transition-all duration-200 ${
        highlight ? 'bg-[#FFFBEB] border-[#F0D58C]' : 'bg-white border-[var(--border-default)]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12.5px] font-medium text-[#5D5D59] truncate">{label}</span>
        {Icon && (
          <span
            className={`w-8 h-8 rounded-[8px] flex items-center justify-center border ${
              highlight
                ? 'bg-[#FEF3C7] border-[#F0D58C] text-[#5A3E0A]'
                : 'bg-[#F0F0ED] border-[#E8E7E3] text-[#242424]'
            }`}
          >
            <Icon className="w-4 h-4" />
          </span>
        )}
      </div>
      <div className="font-display text-[32px] font-semibold text-[#242424] tabular-nums tracking-[-0.03em] leading-none mt-3.5 mb-2">
        {value}
      </div>
      <div className="text-[12px] text-[#777777] truncate">{meta}</div>
    </Link>
  );
}

function CollapsibleSection({ title, icon: Icon, open, onToggle, action, children }) {
  return (
    <section className="rounded-[12px] bg-white border border-[var(--border-default)] p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-2.5 font-display text-[20px] font-semibold tracking-[-0.02em] text-[#242424] lg:pointer-events-none cursor-pointer"
        >
          {Icon && (
            <span className="nb-icon-chip w-7 h-7 rounded-[7px]">
              <Icon className="w-3.5 h-3.5" />
            </span>
          )}
          <IconChevronDown className={`w-4 h-4 text-[#96958F] lg:hidden transition-transform ${open ? '' : '-rotate-90'}`} />
          <span>{title}</span>
        </button>
        {action}
      </div>
      <div className={`${open ? 'block' : 'hidden'} lg:block`}>
        {children}
      </div>
    </section>
  );
}
