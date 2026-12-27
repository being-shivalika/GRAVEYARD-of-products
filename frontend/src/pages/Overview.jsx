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
import {
  IconPlus,
  IconSearch,
  IconArrowUpRight,
  IconChevronDown,
  IconGrave,
  IconVampire,
  IconLantern,
  IconCalendar,
} from '../Components/ui/Icons';

const ACTIVITY_DOT_STYLE = {
  project: 'var(--pastel-lavender-dot)',
  job: 'var(--pastel-blue-dot)',
  opportunity: 'var(--pastel-sage-dot)',
  company: 'var(--pastel-peach-dot)',
  learning: 'var(--pastel-rose-dot)',
  skill: 'var(--pastel-butter-dot)',
  idea: 'var(--pastel-lavender-dot)',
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
      { label: 'Tracking / Open', match: (s) => ['Not Researched', 'Tracking', 'Open'].includes(s), color: '#8f8b83' },
      { label: 'Preparing', match: (s) => s === 'Preparing', color: '#c2a24c' },
      { label: 'Applied', match: (s) => s === 'Applied', color: '#6b93b8' },
      { label: 'Assessment', match: (s) => s === 'Assessment', color: '#8f74b8' },
      { label: 'Interviewing', match: (s) => s === 'Interviewing', color: '#b57380' },
      { label: 'Offer', match: (s) => s === 'Offer', color: '#73996b' },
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

    return { activeProjects, activeJobs, interviews, activeOpps, deadlines, pipeline, topGaps, growthPoints };
  }, [projects, jobs, opportunities, skills]);

  const isEmpty = projects.length === 0 && jobs.length === 0 && opportunities.length === 0 && companies.length === 0;
  const upcomingCount = stats.deadlines.filter((d) => d.days <= 14).length;

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-5 pb-6 sm:py-7 space-y-6 sm:space-y-7">
      {/* Notebook Introduction */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h1 className="text-[24px] sm:text-[28px] font-bold text-[var(--ink-primary)] tracking-[-0.025em] leading-tight">
            {user?.name ? `${user.name.split(' ')[0]}'s Notebook` : 'Overview'}
          </h1>
          <p className="text-[15px] text-[var(--ink-secondary)] leading-snug">
            {settings?.ownerLabel || 'Engineering Career Radar'}
            {companies.length > 0 ? ` · ${companies.length} companies` : ''}
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2">
          <button type="button" onClick={() => setCommandOpen(true)} className="nb-btn-secondary h-9 rounded-xl px-3.5">
            <IconSearch className="w-3.5 h-3.5" /> Search <kbd className="font-mono text-[10px] text-[var(--ink-faint)]">⌘K</kbd>
          </button>
          <button type="button" onClick={() => openQuickAdd('project')} className="nb-btn-primary h-9 rounded-xl px-3.5">
            <IconPlus className="w-3.5 h-3.5" /> Quick Add
          </button>
        </div>
      </header>

      {/* Mobile Quick Shortcut Pills */}
      <div className="grid grid-cols-3 gap-2.5 sm:hidden">
        <button
          type="button"
          onClick={() => openQuickAdd('project')}
          className="h-12 rounded-2xl bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(37,37,37,0.03)] active:scale-[0.98] transition flex items-center justify-center gap-2 text-[14px] font-medium"
        >
          <span className="w-6 h-6 rounded-lg bg-[var(--pastel-lavender)] text-[var(--pastel-lavender-ink)] flex items-center justify-center">
            <IconGrave className="w-3.5 h-3.5" />
          </span>
          Project
        </button>
        <button
          type="button"
          onClick={() => openQuickAdd('job')}
          className="h-12 rounded-2xl bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(37,37,37,0.03)] active:scale-[0.98] transition flex items-center justify-center gap-2 text-[14px] font-medium"
        >
          <span className="w-6 h-6 rounded-lg bg-[var(--pastel-blue)] text-[var(--pastel-blue-ink)] flex items-center justify-center">
            <IconVampire className="w-3.5 h-3.5" />
          </span>
          Job
        </button>
        <button
          type="button"
          onClick={() => openQuickAdd('opportunity')}
          className="h-12 rounded-2xl bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(37,37,37,0.03)] active:scale-[0.98] transition flex items-center justify-center gap-2 text-[14px] font-medium"
        >
          <span className="w-6 h-6 rounded-lg bg-[var(--pastel-sage)] text-[var(--pastel-sage-ink)] flex items-center justify-center">
            <IconLantern className="w-3.5 h-3.5" />
          </span>
          Opp
        </button>
      </div>

      {/* Primary Soft Pastel Statistics Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4" aria-label="Workspace overview metrics">
        <PastelStat
          label="Active Projects"
          value={stats.activeProjects.length}
          meta={`${projects.filter((p) => p.status === 'Completed').length} completed`}
          to="/projects"
          bg="var(--pastel-lavender)"
          ink="var(--pastel-lavender-ink)"
        />
        <PastelStat
          label="Applications"
          value={stats.activeJobs.length}
          meta={`${jobs.length} total tracked`}
          to="/jobs"
          bg="var(--pastel-blue)"
          ink="var(--pastel-blue-ink)"
        />
        <PastelStat
          label="Deadlines"
          value={upcomingCount}
          meta={stats.deadlines[0] ? `Next in ${stats.deadlines[0].days}d` : 'Clear'}
          to="/opportunities"
          bg="var(--pastel-butter)"
          ink="var(--pastel-butter-ink)"
        />
        <PastelStat
          label="Opportunities"
          value={stats.activeOpps.length}
          meta={`${stats.interviews.length} interviews`}
          to="/opportunities"
          bg="var(--pastel-sage)"
          ink="var(--pastel-sage-ink)"
        />
        <div className="hidden lg:block">
          <PastelStat
            label="Companies"
            value={companies.length}
            meta={`${companies.filter((c) => c.dreamCompany).length} dream targets`}
            to="/companies"
            bg="var(--pastel-peach)"
            ink="var(--pastel-peach-ink)"
          />
        </div>
      </section>

      {isEmpty && (
        <section className="p-6 rounded-[20px] bg-[var(--bg-surface)] text-center space-y-3">
          <img src="/icons/logo.png" alt="" className="w-10 h-10 rounded-xl mx-auto opacity-90" />
          <h2 className="text-[17px] font-semibold text-[var(--ink-primary)]">An empty archive</h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-md mx-auto leading-relaxed">
            Nothing buried here yet. Start building something, or import a personal backup from Settings.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <button type="button" onClick={() => openQuickAdd('project')} className="nb-btn-primary rounded-xl px-4">
              <IconPlus className="w-3.5 h-3.5" /> Add first project
            </button>
            <Link to="/settings" className="nb-btn-secondary rounded-xl px-4">
              Settings &amp; Backup
            </Link>
          </div>
        </section>
      )}

      {/* Priority Editorial Row: Current Focus, Upcoming Deadlines, Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Current Focus */}
        <EditorialSection
          title="Current Focus"
          action={
            <Link to="/projects" className="text-[13px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors">
              Projects →
            </Link>
          }
          className="lg:col-span-5"
        >
          <div className="space-y-3">
            {stats.interviews.map((j) => (
              <div
                key={j._id}
                onClick={() => setPeekRecord({ type: 'job', id: j._id })}
                className="p-4 rounded-[18px] cursor-pointer flex items-start justify-between gap-3 transition-transform active:scale-[0.99]"
                style={{ backgroundColor: 'var(--pastel-rose)' }}
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-[17px] font-semibold text-[var(--ink-primary)] leading-snug">
                    {j.company} — {j.title}
                  </div>
                  <div className="text-[13px] font-medium" style={{ color: 'var(--pastel-rose-ink)' }}>
                    {j.status}
                  </div>
                </div>
                <IconArrowUpRight className="w-4 h-4 shrink-0 mt-1" style={{ color: 'var(--pastel-rose-ink)' }} />
              </div>
            ))}

            {stats.activeProjects.slice(0, 4).map((p, idx) => {
              const isLavender = idx % 2 === 0;
              return (
                <div
                  key={p._id}
                  onClick={() => setPeekRecord({ type: 'project', id: p._id })}
                  className="p-4 rounded-[18px] cursor-pointer transition-transform active:scale-[0.99] space-y-2.5"
                  style={{
                    backgroundColor: isLavender ? 'var(--pastel-lavender)' : 'var(--pastel-sage)',
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-[17px] font-semibold text-[var(--ink-primary)] leading-snug">
                      {p.name}
                    </h3>
                    <IconArrowUpRight className="w-4 h-4 shrink-0 mt-1 text-[var(--ink-secondary)]" />
                  </div>
                  <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed line-clamp-2">
                    {p.shortDescription || 'No description added yet.'}
                  </p>
                  <div className="pt-0.5">
                    <StatusBadge
                      status={p.status}
                      className="bg-[var(--bg-surface)]/80 border-transparent text-[var(--ink-secondary)]"
                    />
                  </div>
                </div>
              );
            })}

            {stats.interviews.length === 0 && stats.activeProjects.length === 0 && (
              <div className="py-8 text-center space-y-1.5">
                <p className="text-[14px] text-[var(--ink-secondary)]">Nothing in focus right now.</p>
                <p className="text-[12px] text-[var(--ink-faint)]">Active projects and interviews will surface here.</p>
              </div>
            )}
          </div>
        </EditorialSection>

        {/* Upcoming Deadlines (Warm White Surface + Butter Yellow Accent) */}
        <EditorialSection
          title="Upcoming Deadlines"
          action={
            <Link to="/opportunities" className="text-[13px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors">
              All →
            </Link>
          }
          className="lg:col-span-4"
        >
          {stats.deadlines.length === 0 ? (
            <div className="py-7 flex flex-col items-center justify-center text-center gap-2.5">
              <span
                className="w-10 h-10 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'var(--pastel-butter)', color: 'var(--pastel-butter-ink)' }}
              >
                <IconCalendar className="w-4 h-4" />
              </span>
              <div>
                <p className="text-[14px] font-medium text-[var(--ink-primary)]">All clear for now</p>
                <p className="text-[13px] text-[var(--ink-faint)] mt-0.5">No upcoming deadlines scheduled.</p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-light)]">
              {stats.deadlines.slice(0, 5).map((d) => (
                <Link
                  key={d.id}
                  to={d.to}
                  className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1 active:opacity-75 transition-opacity"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0 mt-[7px]"
                      style={{
                        backgroundColor: d.days <= 7 ? 'var(--pastel-butter-dot)' : 'var(--border-strong)',
                      }}
                    />
                    <div className="min-w-0">
                      <div className="text-[14px] font-medium text-[var(--ink-primary)] leading-snug truncate">
                        {d.label}
                      </div>
                      <div className="text-[12px] text-[var(--ink-faint)] truncate mt-0.5">{d.sub}</div>
                    </div>
                  </div>
                  <DeadlineBadge date={d.date} compact />
                </Link>
              ))}
            </div>
          )}
        </EditorialSection>

        {/* Recent Activity Timeline */}
        <CollapsibleEditorialSection
          title="Recent Activity"
          open={showActivityMobile}
          onToggle={() => setShowActivityMobile((v) => !v)}
          action={
            <Link to="/records" className="text-[13px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors">
              All →
            </Link>
          }
          className="lg:col-span-3"
        >
          {activities.length === 0 ? (
            <p className="text-[13px] text-[var(--ink-faint)] py-6 text-center">No recent activity yet.</p>
          ) : (
            <div className="divide-y divide-[var(--border-light)]">
              {activities.slice(0, 6).map((act) => (
                <div key={act._id} className="py-3 first:pt-1 last:pb-1 flex items-start gap-2.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0 mt-[6px]"
                    style={{
                      backgroundColor: ACTIVITY_DOT_STYLE[act.entityType] || 'var(--pastel-lavender-dot)',
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="text-[14px] font-semibold text-[var(--ink-primary)] truncate leading-snug">
                        {act.entityName}
                      </div>
                      <span className="font-mono text-[11px] text-[var(--ink-faint)] shrink-0">
                        {relativeTime(act.timestamp)}
                      </span>
                    </div>
                    <div className="text-[13px] text-[var(--ink-secondary)] truncate mt-0.5">
                      {act.summary}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CollapsibleEditorialSection>
      </section>

      {/* Secondary Row (collapsible on mobile to keep dashboard calm & scannable) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <CollapsibleEditorialSection
          title="Application Pipeline"
          open={showPipelineMobile}
          onToggle={() => setShowPipelineMobile((v) => !v)}
          action={
            <Link to="/jobs" className="text-[13px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors">
              Tracker →
            </Link>
          }
          className="lg:col-span-5"
        >
          <PipelineBars stages={stats.pipeline} />
        </CollapsibleEditorialSection>

        <CollapsibleEditorialSection
          title="Skill Development"
          open={showSkillsMobile}
          onToggle={() => setShowSkillsMobile((v) => !v)}
          action={
            <Link to="/toolbox" className="text-[13px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors">
              Skills →
            </Link>
          }
          className="lg:col-span-7"
        >
          <div className="space-y-4">
            <SkillGrowthChart points={stats.growthPoints} />
            <div className="pt-3 border-t border-[var(--border-light)]">
              <div className="text-[12px] font-medium text-[var(--ink-secondary)] mb-2">Role Demand &amp; Gaps</div>
              <SkillRankBars items={stats.topGaps} gapHighlight emptyText="Add required skills to applications to spot gaps." />
            </div>
            <div className="pt-3 border-t border-[var(--border-light)] flex items-center justify-between text-[13px] text-[var(--ink-secondary)]">
              <span>{skills.length} skills · {learningLogs.length} learning logs</span>
              <Link to="/learning" className="font-medium hover:underline" style={{ color: 'var(--accent-text)' }}>
                Learning Log →
              </Link>
            </div>
          </div>
        </CollapsibleEditorialSection>
      </section>
    </div>
  );
}

function PastelStat({ label, value, meta, to, bg, ink }) {
  return (
    <Link
      to={to}
      className="block p-4 sm:p-5 rounded-[20px] transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
      style={{ backgroundColor: bg }}
    >
      <div className="text-[15px] font-medium leading-snug truncate" style={{ color: ink }}>
        {label}
      </div>
      <div className="text-[36px] font-bold text-[var(--ink-primary)] tabular-nums tracking-[-0.03em] leading-none mt-2.5 mb-2">
        {value}
      </div>
      <div className="text-[13px] sm:text-[14px] truncate" style={{ color: ink, opacity: 0.85 }}>
        {meta}
      </div>
    </Link>
  );
}

function EditorialSection({ title, action, className = '', children }) {
  return (
    <section className={`p-5 rounded-[20px] bg-[var(--bg-surface)] flex flex-col ${className}`}>
      <div className="flex items-center justify-between gap-2 mb-4">
        <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-[var(--ink-primary)]">
          {title}
        </h2>
        {action}
      </div>
      <div className="flex-1 min-w-0">{children}</div>
    </section>
  );
}

function CollapsibleEditorialSection({ title, open, onToggle, action, className = '', children }) {
  return (
    <section className={`rounded-[20px] bg-[var(--bg-surface)] flex flex-col ${className}`}>
      <div className="flex items-center justify-between gap-2 px-5 py-4">
        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.015em] text-[var(--ink-primary)] lg:pointer-events-none cursor-pointer min-h-[28px]"
        >
          <IconChevronDown className={`w-4 h-4 text-[var(--ink-faint)] lg:hidden transition-transform ${open ? '' : '-rotate-90'}`} />
          {title}
        </button>
        {action}
      </div>
      <div className={`${open ? 'block' : 'hidden'} lg:block px-5 pb-5 flex-1 min-w-0`}>{children}</div>
    </section>
  );
}
