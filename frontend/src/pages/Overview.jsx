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
import { IconPlus, IconSearch, IconArrowUpRight, IconChevronDown, IconGrave, IconVampire, IconLantern } from '../Components/ui/Icons';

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
      { label: 'Tracking / Open', match: (s) => ['Not Researched', 'Tracking', 'Open'].includes(s), color: '#78716c' },
      { label: 'Preparing', match: (s) => s === 'Preparing', color: '#ca8a04' },
      { label: 'Applied', match: (s) => s === 'Applied', color: '#2563eb' },
      { label: 'Assessment', match: (s) => s === 'Assessment', color: '#7c3aed' },
      { label: 'Interviewing', match: (s) => s === 'Interviewing', color: '#be123c' },
      { label: 'Offer', match: (s) => s === 'Offer', color: '#15803d' },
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

  return (
    <div className="max-w-[1360px] mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-semibold text-[#1c1c1a] tracking-tight truncate">
            {user?.name ? `${user.name.split(' ')[0]}'s Notebook` : 'Overview'}
          </h1>
          <p className="text-xs text-[#787870] truncate">
            {settings?.ownerLabel || 'Personal Workspace'} · {companies.length} companies
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-2">
          <button type="button" onClick={() => setCommandOpen(true)} className="nb-btn-secondary">
            <IconSearch className="w-3.5 h-3.5" /> Search <kbd className="font-mono text-[10px] text-[#8c8c84]">⌘K</kbd>
          </button>
          <button type="button" onClick={() => openQuickAdd('project')} className="nb-btn-primary">
            <IconPlus className="w-3.5 h-3.5" /> Quick Add
          </button>
        </div>
      </header>

      {/* Mobile Quick Actions Strip */}
      <div className="grid grid-cols-3 gap-2 sm:hidden">
        <button
          type="button"
          onClick={() => openQuickAdd('project')}
          className="h-11 rounded-lg border border-[#e5e5e0] bg-[#fafaf8] active:bg-[#efefec] flex items-center justify-center gap-1.5 text-xs font-medium text-[#1c1c1a]"
        >
          <IconGrave className="w-3.5 h-3.5 text-[#52524c]" /> Project
        </button>
        <button
          type="button"
          onClick={() => openQuickAdd('job')}
          className="h-11 rounded-lg border border-[#e5e5e0] bg-[#fafaf8] active:bg-[#efefec] flex items-center justify-center gap-1.5 text-xs font-medium text-[#1c1c1a]"
        >
          <IconVampire className="w-3.5 h-3.5 text-[#52524c]" /> Job
        </button>
        <button
          type="button"
          onClick={() => openQuickAdd('opportunity')}
          className="h-11 rounded-lg border border-[#e5e5e0] bg-[#fafaf8] active:bg-[#efefec] flex items-center justify-center gap-1.5 text-xs font-medium text-[#1c1c1a]"
        >
          <IconLantern className="w-3.5 h-3.5 text-[#52524c]" /> Opp
        </button>
      </div>

      {/* Focused KPI Strip (compact 2x2 on mobile, 5-up on desktop) */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3">
        <Stat label="Active Projects" value={stats.activeProjects.length} meta={`${projects.filter((p) => p.status === 'Completed').length} completed`} to="/projects" />
        <Stat label="Applications" value={stats.activeJobs.length} meta={`${jobs.length} total tracked`} to="/jobs" />
        <Stat label="Deadlines" value={stats.deadlines.filter((d) => d.days <= 14).length} meta={stats.deadlines[0] ? `Next in ${stats.deadlines[0].days}d` : 'Clear'} to="/opportunities" />
        <Stat label="Opportunities" value={stats.activeOpps.length} meta={`${stats.interviews.length} interviews`} to="/opportunities" />
        <div className="hidden lg:block">
          <Stat label="Companies" value={companies.length} meta={`${companies.filter((c) => c.dreamCompany).length} dream targets`} to="/companies" />
        </div>
      </section>

      {isEmpty && (
        <section className="p-5 sm:p-6 rounded-xl border border-dashed border-[#d4d4ce] bg-[#fafaf8] text-center space-y-3">
          <img src="/icons/logo.png" alt="" className="w-9 h-9 rounded-lg mx-auto opacity-85" />
          <h2 className="text-sm font-semibold text-[#111110]">An empty archive</h2>
          <p className="text-xs text-[#66665f] max-w-md mx-auto leading-relaxed">
            Nothing buried here yet. Start building something, or import a personal backup from Settings.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => openQuickAdd('project')} className="nb-btn-primary">
              <IconPlus className="w-3.5 h-3.5" /> Add first project
            </button>
            <Link to="/settings" className="nb-btn-secondary">
              Settings &amp; Backup
            </Link>
          </div>
        </section>
      )}

      {/* Priority Row: Current Focus & Upcoming Deadlines */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
        <Panel title="Current Focus" action={<Link to="/projects" className="text-xs text-[#787870] hover:text-[#1c1c1a]">Projects →</Link>} className="lg:col-span-5">
          <div className="space-y-2">
            {stats.interviews.map((j) => (
              <div
                key={j._id}
                onClick={() => setPeekRecord({ type: 'job', id: j._id })}
                className="p-3 rounded-lg border border-[#f2cfd4] bg-[#fff8f9] active:bg-[#fff1f3] cursor-pointer flex items-center justify-between gap-2 min-h-[52px]"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-[#1c1c1a] truncate">{j.company} — {j.title}</div>
                  <div className="text-[11px] text-[#9f2d3f]">{j.status}</div>
                </div>
                <IconArrowUpRight className="w-4 h-4 text-[#9f2d3f] shrink-0" />
              </div>
            ))}
            {stats.activeProjects.slice(0, 4).map((p) => (
              <div
                key={p._id}
                onClick={() => setPeekRecord({ type: 'project', id: p._id })}
                className="p-3 rounded-lg border border-[#e8e8e3] bg-[#fafaf8] active:bg-[#f2f2ee] cursor-pointer flex items-center justify-between gap-2 min-h-[52px]"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-[#1c1c1a] truncate">{p.name}</div>
                  <div className="text-[11px] text-[#787870] truncate">{p.shortDescription || 'No description'}</div>
                </div>
                <StatusBadge status={p.status} />
              </div>
            ))}
            {stats.interviews.length === 0 && stats.activeProjects.length === 0 && (
              <p className="text-xs text-[#8a8a82] py-5 text-center">Nothing active right now.</p>
            )}
          </div>
        </Panel>

        <Panel title="Upcoming Deadlines" action={<Link to="/opportunities" className="text-xs text-[#787870] hover:text-[#1c1c1a]">All →</Link>} className="lg:col-span-4">
          {stats.deadlines.length === 0 ? (
            <p className="text-xs text-[#8a8a82] py-5 text-center">No upcoming deadlines.</p>
          ) : (
            <div className="divide-y divide-[#f0f0ec]">
              {stats.deadlines.slice(0, 5).map((d) => (
                <Link key={d.id} to={d.to} className="flex items-center justify-between gap-2 py-2.5 min-h-[48px] active:bg-[#fafaf8] px-1 -mx-1 rounded">
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[#1c1c1a] truncate">{d.label}</div>
                    <div className="text-[11px] text-[#84847c] truncate">{d.sub}</div>
                  </div>
                  <DeadlineBadge date={d.date} compact />
                </Link>
              ))}
            </div>
          )}
        </Panel>

        <CollapsiblePanel
          title="Recent Activity"
          open={showActivityMobile}
          onToggle={() => setShowActivityMobile((v) => !v)}
          action={<Link to="/records" className="text-xs text-[#787870] hover:text-[#1c1c1a]">All →</Link>}
          className="lg:col-span-3"
        >
          {activities.length === 0 ? (
            <p className="text-xs text-[#8a8a82] py-4 text-center">No recent activity.</p>
          ) : (
            <div className="space-y-2.5">
              {activities.slice(0, 6).map((act) => (
                <div key={act._id} className="flex items-start justify-between gap-2 text-xs pb-2 border-b border-[#f2f2ee] last:border-0 last:pb-0">
                  <div className="min-w-0">
                    <div className="font-medium text-[#1c1c1a] truncate">{act.entityName}</div>
                    <div className="text-[11px] text-[#787870] truncate">{act.summary}</div>
                  </div>
                  <span className="font-mono text-[10px] text-[#96968e] shrink-0">{relativeTime(act.timestamp)}</span>
                </div>
              ))}
            </div>
          )}
        </CollapsiblePanel>
      </section>

      {/* Secondary Row (collapsible by default on mobile to keep dashboard calm) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
        <CollapsiblePanel
          title="Application Pipeline"
          open={showPipelineMobile}
          onToggle={() => setShowPipelineMobile((v) => !v)}
          action={<Link to="/jobs" className="text-xs text-[#787870] hover:text-[#1c1c1a]">Tracker →</Link>}
          className="lg:col-span-5"
        >
          <PipelineBars stages={stats.pipeline} />
        </CollapsiblePanel>

        <CollapsiblePanel
          title="Skill Development"
          open={showSkillsMobile}
          onToggle={() => setShowSkillsMobile((v) => !v)}
          action={<Link to="/toolbox" className="text-xs text-[#787870] hover:text-[#1c1c1a]">Skills →</Link>}
          className="lg:col-span-7"
        >
          <div className="space-y-4">
            <SkillGrowthChart points={stats.growthPoints} />
            <div className="pt-3 border-t border-[#f0f0ec]">
              <div className="text-[11px] font-medium text-[#66665f] mb-2">Role Demand &amp; Gaps</div>
              <SkillRankBars items={stats.topGaps} gapHighlight emptyText="Add required skills to applications to spot gaps." />
            </div>
            <div className="pt-2 border-t border-[#f0f0ec] flex items-center justify-between text-xs text-[#787870]">
              <span>{skills.length} skills · {learningLogs.length} learning logs</span>
              <Link to="/learning" className="text-[#2563eb] hover:underline">Learning Log →</Link>
            </div>
          </div>
        </CollapsiblePanel>
      </section>
    </div>
  );
}

function Stat({ label, value, meta, to }) {
  return (
    <Link to={to} className="block px-3.5 py-3 rounded-xl sm:rounded-lg border border-[#e8e8e3] bg-white hover:border-[#c6c6be] active:bg-[#fafaf8] transition-colors">
      <div className="text-[11px] text-[#787870] truncate">{label}</div>
      <div className="text-2xl font-semibold text-[#1c1c1a] tabular-nums tracking-tight my-0.5">{value}</div>
      <div className="text-[11px] text-[#8c8c84] truncate">{meta}</div>
    </Link>
  );
}

function Panel({ title, action, className = '', children }) {
  return (
    <div className={`p-4 rounded-xl sm:rounded-lg border border-[#e8e8e3] bg-white flex flex-col ${className}`}>
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#5c5c56]">{title}</h2>
        {action}
      </div>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

function CollapsiblePanel({ title, open, onToggle, action, className = '', children }) {
  return (
    <div className={`rounded-xl sm:rounded-lg border border-[#e8e8e3] bg-white flex flex-col ${className}`}>
      <div className="flex items-center justify-between gap-2 px-4 py-3 sm:py-3.5">
        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5c5c56] lg:pointer-events-none cursor-pointer min-h-[28px]"
        >
          <IconChevronDown className={`w-3.5 h-3.5 lg:hidden transition-transform ${open ? '' : '-rotate-90'}`} />
          {title}
        </button>
        {action}
      </div>
      <div className={`${open ? 'block' : 'hidden'} lg:block px-4 pb-4 flex-1 min-w-0`}>{children}</div>
    </div>
  );
}
