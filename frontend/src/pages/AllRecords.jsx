import { useState, useMemo } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { formatDate, relativeTime } from '../types/constants';
import PageHeader from '../Components/ui/PageHeader';
import CategoryBadge from '../Components/ui/CategoryBadge';
import StatusBadge from '../Components/ui/StatusBadge';
import PriorityBadge from '../Components/ui/PriorityBadge';
import EmptyState from '../Components/ui/EmptyState';
import SearchInput from '../Components/ui/SearchInput';
import { IconLayers, IconArrowUpRight, IconPlus, IconEdit } from '../Components/ui/Icons';

import { getToneClass } from '../utils/pastelTokens';

const TYPE_TONE = {
  company: 'blue',
  project: 'lavender',
  job: 'blue',
  opportunity: 'sage',
  learning: 'rose',
  skill: 'butter',
};

export default function AllRecords() {
  const { companies, projects, jobs, opportunities, skills, learningLogs, setPeekRecord, openQuickAdd, openEdit } = useArchive();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  const records = useMemo(() => {
    const all = [
      ...companies.map((c) => ({ id: c._id, raw: c, type: 'company', label: 'Company', name: c.name, cat: c.industry, status: c.dreamCompany ? 'Dream' : 'Tracked', priority: c.priority || 'Medium', date: c.lastVerifiedDate, updatedAt: c.updatedAt || c.createdAt, to: `/companies/${c._id}` })),
      ...projects.map((p) => ({ id: p._id, raw: p, type: 'project', label: 'Project', name: p.name, cat: p.category || p.type, status: p.status, priority: p.priority || 'Medium', date: p.startDate, updatedAt: p.updatedAt || p.createdAt, to: `/project/${p.slug}` })),
      ...jobs.map((j) => ({ id: j._id, raw: j, type: 'job', label: 'Job', name: `${j.company} — ${j.title}`, cat: j.roleCategory || j.workMode, status: j.status, priority: j.priority || 'Medium', date: j.deadline || j.dateApplied, updatedAt: j.updatedAt || j.createdAt, to: `/jobs/${j._id}` })),
      ...opportunities.map((o) => ({ id: o._id, raw: o, type: 'opportunity', label: 'Opportunity', name: o.name, cat: o.category, status: o.status, priority: o.priority || 'Medium', date: o.deadline, updatedAt: o.updatedAt || o.createdAt, to: `/opportunities/${o._id}` })),
      ...learningLogs.map((l) => ({ id: l._id, raw: l, type: 'learning', label: 'Learning', name: l.title, cat: l.type, status: l.status, priority: l.priority || 'Medium', date: l.date, updatedAt: l.updatedAt || l.createdAt, to: '/learning' })),
      ...skills.map((s) => ({ id: s._id, raw: s, type: 'skill', label: 'Skill', name: s.name, cat: s.category, status: s.proficiency, priority: '—', date: '', updatedAt: s.updatedAt || s.createdAt, to: `/toolbox?skill=${encodeURIComponent(s._id)}` })),
    ];
    return all
      .filter((r) => (typeFilter === 'All' || r.type === typeFilter) && (!search || `${r.name} ${r.cat || ''} ${r.status || ''}`.toLowerCase().includes(search.toLowerCase())))
      .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
  }, [companies, projects, jobs, opportunities, skills, learningLogs, typeFilter, search]);

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 space-y-5">
      <PageHeader
        icon={IconLayers}
        eyebrow="All Records"
        character="shovel"
        title="Everything in one notebook."
        count={records.length}
        countTone="amber"
        subtitle="Everything in one place."
        actions={<button type="button" onClick={() => openQuickAdd('project')} className="nb-btn-primary"><IconPlus className="w-3.5 h-3.5" /> Quick Add</button>}
      />

      <div className="space-y-3">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar flex-nowrap border-b border-[var(--border-default)] pb-2">
          {['All', 'company', 'job', 'project', 'opportunity', 'learning', 'skill'].map((t) => {
            const active = typeFilter === t;
            const toneClass = getToneClass(TYPE_TONE[t] || 'lavender');
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`${toneClass} nb-pill capitalize ${active ? 'nb-pill-active' : ''}`}
              >
                {t}
              </button>
            );
          })}
        </div>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search all records..."
          className="max-w-sm"
        />
      </div>

      {records.length === 0 ? (
        <EmptyState
          icon={<IconLayers className="w-5 h-5" />}
          title={search.trim() || typeFilter !== 'All' ? 'No matching records.' : 'Your notebook is ready.'}
          message={
            search.trim() || typeFilter !== 'All'
              ? 'Try another search term or reset your filter.'
              : 'Add a project, application, skill, or note to build your record.'
          }
          actionLabel={search.trim() || typeFilter !== 'All' ? 'Reset filters' : 'Quick Add'}
          actionIcon={search.trim() || typeFilter !== 'All' ? null : undefined}
          onAction={
            search.trim() || typeFilter !== 'All'
              ? () => { setSearch(''); setTypeFilter('All'); }
              : () => openQuickAdd('project')
          }
        />
      ) : (
        <>
          <div className="md:hidden ed-card divide-y divide-[var(--border-light)] overflow-hidden">
            {records.map((r) => (
              <div
                key={`${r.type}-${r.id}`}
                onClick={() => r.type !== 'skill' && setPeekRecord({ type: r.type, id: r.id })}
                className="p-4 space-y-2 hover:bg-[#FAFAF8] cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <CategoryBadge tone={TYPE_TONE[r.type] || 'neutral'}>{r.label}</CategoryBadge>
                    <h3 className="text-[15px] font-semibold text-[var(--ink-primary)] truncate">{r.name}</h3>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button type="button" onClick={() => openEdit(r.type, r.raw)} className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-alt)] cursor-pointer" title="Edit" aria-label="Edit record">
                      <IconEdit className="w-3.5 h-3.5" />
                    </button>
                    <Link to={r.to} className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--bg-surface-alt)]">
                      <IconArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={r.status} />
                    {r.priority !== '—' && <PriorityBadge priority={r.priority} />}
                  </div>
                  <span className="font-mono text-[11px] text-[var(--ink-faint)]">{relativeTime(r.updatedAt)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block ed-card overflow-x-auto">
            <table className="nb-table">
              <thead><tr><th>Type</th><th>Name</th><th>Category</th><th>Status</th><th>Priority</th><th>Date</th><th>Updated</th><th className="text-right">Open</th></tr></thead>
              <tbody>
                {records.map((r) => (
                  <tr key={`${r.type}-${r.id}`} onClick={() => r.type !== 'skill' && setPeekRecord({ type: r.type, id: r.id })} className="cursor-pointer">
                    <td><CategoryBadge tone={TYPE_TONE[r.type] || 'neutral'}>{r.label}</CategoryBadge></td>
                    <td className="text-[14px] font-semibold text-[var(--ink-primary)]">{r.name}</td>
                    <td className="text-[13px] text-[var(--ink-muted)]">{r.cat || '—'}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td>{r.priority === '—' ? <span className="text-[var(--ink-faint)]">—</span> : <PriorityBadge priority={r.priority} />}</td>
                    <td className="font-mono text-[12px] text-[var(--ink-muted)] whitespace-nowrap">{r.date ? formatDate(r.date) : '—'}</td>
                    <td className="font-mono text-[12px] text-[var(--ink-faint)] whitespace-nowrap">{relativeTime(r.updatedAt)}</td>
                    <td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-0.5">
                        <button type="button" onClick={() => openEdit(r.type, r.raw)} className="nb-btn-ghost w-7 h-7 min-h-[28px] px-0" title="Edit" aria-label="Edit record"><IconEdit className="w-3.5 h-3.5" /></button>
                        <Link to={r.to} className="nb-btn-ghost w-7 h-7 min-h-[28px] px-0"><IconArrowUpRight className="w-3.5 h-3.5" /></Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
