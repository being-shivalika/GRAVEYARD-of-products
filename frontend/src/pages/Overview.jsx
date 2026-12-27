import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../data/archiveStore';
import {
  PROFICIENCY_SCORE,
  daysUntil,
  relativeTime,
  normalizeProjectStatus,
  CLOSED_JOB_STATUSES,
  CLOSED_OPP_STATUSES,
} from '../types/constants';
import { PipelineBars, SkillRankBars, SkillGrowthChart } from '../Components/ui/Charts';
import StatusBadge from '../Components/ui/StatusBadge';
import DeadlineBadge from '../Components/ui/DeadlineBadge';
import { getToneClass } from '../utils/pastelTokens';
import {
  IconPlus,
  IconSearch,
  IconArrowUpRight,
  IconChevronDown,
  IconCalendar,
  IconEye,
  IconGrave,
  IconVampire,
  IconLantern,
  IconArchiveBox,
  IconLayers,
  IconToolbox,
} from '../Components/ui/Icons';

const ACTIVITY_DOT = {
  project: '#8668B3',
  job: '#5C87AF',
  opportunity: '#658E5D',
  company: '#5C87AF',
  learning: '#AD6878',
  skill: '#B9973B',
  idea: '#AD6878',
};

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
    activities,
    openQuickAdd,
    setCommandOpen,
    setPeekRecord,
  } = useArchive();

  const [showPipelineMobile, setShowPipelineMobile] = useState(false);
  const [showActivityMobile, setShowActivityMobile] = useState(true);
  const [showSkillsMobile, setShowSkillsMobile] = useState(false);

  const stats = useMemo(() => {
    const norm = projects.map((p) => ({ ...p, status: normalizeProjectStatus(p.status) }));
    const activeProjects = norm.filter((p) => ['In Development', 'Planning'].includes(p.status));
    const archivedProjects = norm.filter((p) => ['Abandoned', 'Archived'].includes(p.status));
    const activeJobs = jobs.filter((j) => !CLOSED_JOB_STATUSES.includes(j.status) && j.status !== 'Offer');
    const interviews = jobs.filter((j) => ['Interviewing', 'Assessment'].includes(j.status));
    const activeOpps = opportunities.filter((o) => !CLOSED_OPP_STATUSES.includes(o.status));

    const deadlines = [
      ...opportunities
        .filter((o) => o.deadline && !CLOSED_OPP_STATUSES.includes(o.status) && o.status !== 'Selected')
        .map((o) => ({ id: o._id, label: o.name, sub: o.category, date: o.deadline, days: daysUntil(o.deadline), to: `/opportunities/${o._id}` })),
      ...jobs
        .filter((j) => j.deadline && !CLOSED_JOB_STATUSES.includes(j.status) && j.status !== 'Offer')
        .map((j) => ({ id: j._id, label: `${j.company} — ${j.title}`, sub: j.status, date: j.deadline, days: daysUntil(j.deadline), to: `/jobs/${j._id}` })),
    ]
      .filter((d) => d.days !== null)
      .sort((a, b) => a.days - b.days);

    const pipeline = [
      { label: 'Tracking / Open', match: (s) => ['Not Researched', 'Tracking', 'Open'].includes(s), color: '#96938C' },
      { label: 'Preparing', match: (s) => s === 'Preparing', color: '#B9973B' },
      { label: 'Applied', match: (s) => s === 'Applied', color: '#5C87AF' },
      { label: 'Assessment', match: (s) => s === 'Assessment', color: '#8668B3' },
      { label: 'Interviewing', match: (s) => s === 'Interviewing', color: '#AD6878' },
      { label: 'Offer', match: (s) => s === 'Offer', color: '#658E5D' },
    ].map((st) => ({ label: st.label, color: st.color, count: jobs.filter((j) => st.match(j.status)).length }));

    const mySkillMap = new Map(skills.map((s) => [s.name.toLowerCase(), s]));
    const jobReq = new Map();
    const jobMiss = new Map();
    jobs.forEach((j) => {
      (j.prep?.requiredSkills || []).forEach((s) => jobReq.set(s, (jobReq.get(s) || 0) + 1));
      (j.prep?.missingSkills || []).forEach((s) => jobMiss.set(s, (jobMiss.get(s) || 0) + 1));
    });
    const topGaps = [...jobReq.entries()]
      .map(([name, count]) => {
        const owned = mySkillMap.get(name.toLowerCase());
        return { name, count, isMissing: (jobMiss.get(name) || 0) > 0 || !owned || owned.proficiency === 'Learning', meta: `${count}/${jobs.length} roles` };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const sortedProj = [...norm]
      .filter((p) => (p.skillLinks || []).length > 0)
      .sort((a, b) => new Date(a.startDate || a.createdAt || 0) - new Date(b.startDate || b.createdAt || 0));
    const growthPoints = sortedProj.reduce((acc, p) => {
      const gained = p.skillLinks.reduce((s, l) => s + Math.max(0.5, (PROFICIENCY_SCORE[l.afterLevel] || 1) - (PROFICIENCY_SCORE[l.beforeLevel] || 0)), 0);
      const prev = acc.length ? acc[acc.length - 1].value : 0;
      acc.push({ label: p.name, shortLabel: p.name.length > 9 ? p.name.slice(0, 8) + '…' : p.name, value: Math.round((prev + gained) * 10) / 10 });
      return acc;
    }, []);

    return { activeProjects, archivedProjects, activeJobs, interviews, activeOpps, deadlines, pipeline, topGaps, growthPoints };
  }, [projects, jobs, opportunities, skills]);

  const isEmpty = projects.length === 0 && jobs.length === 0 && opportunities.length === 0 && companies.length === 0;
  const upcomingCount = stats.deadlines.filter((d) => d.days <= 14).length;

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 space-y-7">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[var(--border-default)]">
        <div className="min-w-0 flex items-center gap-3.5">
          <span className="tone-lavender nb-icon-chip w-10 h-10 rounded-[11px] shrink-0">
            <IconEye className="w-5 h-5" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <h1 className="text-[26px] sm:text-[28px] font-semibold text-[var(--ink-primary)] tracking-[-0.025em] leading-[1.15]">
              {user?.name ? `${user.name.split(' ')[0]}'s Workspace` : 'Overview'}
            </h1>
            <p className="text-[14px] text-[var(--ink-secondary)] leading-normal">
              {settings?.ownerLabel || 'Engineering Career Radar'}
              {companies.length > 0 ? ` · ${companies.length} companies tracked` : ''}
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2">
          <button type="button" onClick={() => setCommandOpen(true)} className="nb-btn-blue">
            <IconSearch className="w-3.5 h-3.5" />
            <span>Search</span>
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded-[4px] bg-white/75 text-[#263D52] border border-[#B0CAE2] leading-none">⌘K</kbd>
          </button>
          <button type="button" onClick={() => openQuickAdd('project')} className="nb-btn-lavender">
            <IconPlus className="w-3.5 h-3.5" /> Quick Add
          </button>
        </div>
      </header>

      {/* Five Signature Pastel Stat Cards */}
      <section aria-label="Workspace overview metrics" className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <MetricCard
          label="Active Projects"
          value={stats.activeProjects.length}
          meta={`${projects.filter((p) => p.status === 'Completed').length} completed`}
          to="/projects"
          tone="lavender"
          icon={IconGrave}
        />
        <MetricCard
          label="Applications"
          value={stats.activeJobs.length}
          meta={`${jobs.length} total tracked`}
          to="/jobs"
          tone="blue"
          icon={IconVampire}
        />
        <MetricCard
          label="Deadlines"
          value={upcomingCount}
          meta={stats.deadlines[0] ? `Next in ${stats.deadlines[0].days}d` : 'Nothing urgent'}
          to="/opportunities"
          tone="butter"
          icon={IconCalendar}
        />
        <MetricCard
          label="Opportunities"
          value={stats.activeOpps.length}
          meta={`${stats.interviews.length} interviews`}
          to="/opportunities"
          tone="sage"
          icon={IconLantern}
        />
        <MetricCard
          label="Archived"
          value={stats.archivedProjects.length}
          meta={`${learningLogs.length} learning logs`}
          to="/archive"
          tone="rose"
          icon={IconArchiveBox}
          className="col-span-2 lg:col-span-1"
        />
      </section>

      {isEmpty && (
        <section className="tone-lavender ed-pastel-card p-8 text-center space-y-3">
          <h2 className="text-[18px] font-semibold text-[var(--ink-primary)] tracking-[-0.015em]">Start building your workspace</h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-md mx-auto leading-relaxed">
            Log your first project, job application, or opportunity — or import a personal JSON backup from Settings.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <button type="button" onClick={() => openQuickAdd('project')} className="nb-btn-lavender">
              <IconPlus className="w-3.5 h-3.5" /> Add Project
            </button>
            <button type="button" onClick={() => openQuickAdd('job')} className="nb-btn-blue">
              <IconPlus className="w-3.5 h-3.5" /> Add Job
            </button>
            <button type="button" onClick={() => openQuickAdd('opportunity')} className="nb-btn-sage">
              <IconPlus className="w-3.5 h-3.5" /> Add Opportunity
            </button>
            <Link to="/settings" className="nb-btn-butter">
              Settings &amp; Backup →
            </Link>
          </div>
        </section>
      )}

      {/* Primary Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Column: Current Focus + Application Pipeline */}
        <div className="lg:col-span-7 space-y-6">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="tone-lavender nb-icon-chip w-7 h-7 rounded-[7px]">
                  <IconLayers className="w-3.5 h-3.5" />
                </span>
                <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[var(--ink-primary)]">
                  Current Focus
                </h2>
              </div>
              <Link to="/projects" className="nb-btn-tertiary">
                View projects →
              </Link>
            </div>

            {stats.interviews.length === 0 && stats.activeProjects.length === 0 ? (
              <div className="ed-card px-5 py-9 text-center space-y-1">
                <p className="text-[14px] font-medium text-[var(--ink-primary)]">Nothing in focus right now</p>
                <p className="text-[13px] text-[var(--ink-muted)]">Active projects and active interviews appear here automatically.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {stats.interviews.map((j) => (
                  <button
                    key={j._id}
                    type="button"
                    onClick={() => setPeekRecord({ type: 'job', id: j._id })}
                    className="tone-blue ed-pastel-card w-full text-left px-4 py-3.5 flex items-start justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="nb-icon-chip nb-icon-chip-surface w-8 h-8 rounded-[8px] mt-0.5">
                        <IconVampire className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-[15px] font-semibold text-[var(--ink-primary)] truncate">
                          {j.company} — {j.title}
                        </div>
                        <p className="text-[13px] text-[var(--ink-secondary)]">Active interview stage</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={j.status} />
                      <IconArrowUpRight className="card-arrow w-3.5 h-3.5 text-[var(--ink-secondary)]" />
                    </div>
                  </button>
                ))}

                {stats.activeProjects.slice(0, 5).map((p) => (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => setPeekRecord({ type: 'project', id: p._id })}
                    className="tone-lavender ed-pastel-card w-full text-left px-4 py-3.5 flex items-start justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="nb-icon-chip nb-icon-chip-surface w-8 h-8 rounded-[8px] mt-0.5">
                        <IconGrave className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-[15px] font-semibold text-[var(--ink-primary)] truncate">{p.name}</div>
                        {p.shortDescription && (
                          <p className="text-[13px] text-[var(--ink-secondary)] line-clamp-1">
                            {p.shortDescription}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={p.status} />
                      <IconArrowUpRight className="card-arrow w-3.5 h-3.5 text-[var(--ink-secondary)]" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <CollapsibleSection
            title="Application Pipeline"
            tone="blue"
            icon={IconVampire}
            open={showPipelineMobile}
            onToggle={() => setShowPipelineMobile((v) => !v)}
            action={<Link to="/jobs" className="nb-btn-tertiary">Tracker →</Link>}
          >
            <PipelineBars stages={stats.pipeline} />
          </CollapsibleSection>

          <CollapsibleSection
            title="Skill Development"
            tone="butter"
            icon={IconToolbox}
            open={showSkillsMobile}
            onToggle={() => setShowSkillsMobile((v) => !v)}
            action={<Link to="/toolbox" className="nb-btn-tertiary">Skills →</Link>}
          >
            <div className="space-y-4">
              <SkillGrowthChart points={stats.growthPoints} />
              <div className="pt-3 border-t border-[var(--border-light)]">
                <div className="text-[12px] font-medium text-[var(--ink-muted)] mb-2.5">Role Demand &amp; Gaps</div>
                <SkillRankBars items={stats.topGaps} gapHighlight emptyText="Add required skills to applications to spot gaps." />
              </div>
              <div className="pt-3 border-t border-[var(--border-light)] flex items-center justify-between text-[12.5px] text-[var(--ink-muted)]">
                <span>{skills.length} skills · {learningLogs.length} learning logs</span>
                <Link to="/learning" className="font-medium text-[#562C37] hover:underline">
                  Learning Log →
                </Link>
              </div>
            </div>
          </CollapsibleSection>
        </div>

        {/* Right Column: Deadlines + Recent Activity */}
        <div className="lg:col-span-5 space-y-6">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="tone-butter nb-icon-chip w-7 h-7 rounded-[7px]">
                  <IconCalendar className="w-3.5 h-3.5" />
                </span>
                <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[var(--ink-primary)]">
                  Upcoming Deadlines
                </h2>
              </div>
              <Link to="/opportunities" className="nb-btn-tertiary">
                All →
              </Link>
            </div>

            <div className="ed-card overflow-hidden">
              {stats.deadlines.length === 0 ? (
                <div className="py-8 px-4 flex flex-col items-center text-center gap-1.5">
                  <span className="tone-butter nb-icon-chip w-10 h-10 rounded-[10px] mb-1">
                    <IconCalendar className="w-5 h-5" />
                  </span>
                  <p className="text-[14px] font-medium text-[var(--ink-primary)]">All clear</p>
                  <p className="text-[13px] text-[var(--ink-muted)]">No upcoming deadlines scheduled.</p>
                </div>
              ) : (
                <div className="divide-y divide-[var(--border-light)]">
                  {stats.deadlines.slice(0, 6).map((d) => (
                    <Link
                      key={d.id}
                      to={d.to}
                      className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#F9F3DE]/70 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-[14px] font-medium text-[var(--ink-primary)] truncate">
                          {d.label}
                        </div>
                        <div className="text-[12px] text-[var(--ink-muted)] truncate mt-0.5">{d.sub}</div>
                      </div>
                      <DeadlineBadge date={d.date} compact />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </section>

          <CollapsibleSection
            title="Recent Activity"
            tone="rose"
            icon={IconArchiveBox}
            open={showActivityMobile}
            onToggle={() => setShowActivityMobile((v) => !v)}
            action={<Link to="/records" className="nb-btn-tertiary">All records →</Link>}
          >
            {activities.length === 0 ? (
              <p className="text-[13px] text-[var(--ink-muted)] py-5 text-center">No recent activity yet.</p>
            ) : (
              <div className="divide-y divide-[var(--border-light)] -my-1">
                {activities.slice(0, 7).map((act) => (
                  <div key={act._id} className="py-2.5 flex items-start gap-2.5">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0 mt-[7px]"
                      style={{ backgroundColor: ACTIVITY_DOT[act.entityType] || '#8E8E89' }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[13.5px] font-medium text-[var(--ink-primary)] truncate">
                          {act.entityName}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--ink-faint)] shrink-0">
                          {relativeTime(act.timestamp)}
                        </span>
                      </div>
                      <div className="text-[12.5px] text-[var(--ink-muted)] truncate">
                        {act.summary}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CollapsibleSection>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value, meta, to, tone = 'lavender', icon: Icon, className = '' }) {
  const toneClass = getToneClass(tone);
  return (
    <Link
      to={to}
      className={`${toneClass} ed-pastel-card block px-4 py-4 ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12.5px] font-medium text-[#252525]/80 truncate">{label}</span>
        {Icon && (
          <span className="nb-icon-chip nb-icon-chip-surface w-7 h-7 rounded-[7px]">
            <Icon className="w-3.5 h-3.5" />
          </span>
        )}
      </div>
      <div className="text-[32px] font-bold text-[#252525] tabular-nums tracking-[-0.03em] leading-none mt-3 mb-1.5">
        {value}
      </div>
      <div className="text-[12px] text-[var(--ink-secondary)] truncate">{meta}</div>
    </Link>
  );
}

function CollapsibleSection({ title, tone = 'lavender', icon: Icon, open, onToggle, action, children }) {
  const toneClass = getToneClass(tone);
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-2.5 text-[18px] font-semibold tracking-[-0.015em] text-[var(--ink-primary)] lg:pointer-events-none cursor-pointer"
        >
          {Icon && (
            <span className={`${toneClass} nb-icon-chip w-7 h-7 rounded-[7px]`}>
              <Icon className="w-3.5 h-3.5" />
            </span>
          )}
          <IconChevronDown className={`w-4 h-4 text-[var(--ink-faint)] lg:hidden transition-transform ${open ? '' : '-rotate-90'}`} />
          <span>{title}</span>
        </button>
        {action}
      </div>
      <div className={`${open ? 'block' : 'hidden'} lg:block ed-card p-4 sm:p-5`}>
        {children}
      </div>
    </section>
  );
}
