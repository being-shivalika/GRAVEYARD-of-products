import { useState, useMemo } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { formatDate, relativeTime } from '../types/constants';
import StatusBadge from '../Components/ui/StatusBadge';
import PriorityBadge from '../Components/ui/PriorityBadge';
import { IconLayers, IconSearch, IconArrowUpRight, IconPlus } from '../Components/ui/Icons';

export default function AllRecords() {
  const { companies, projects, jobs, opportunities, skills, learningLogs, setPeekRecord, openQuickAdd } = useArchive();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  const records = useMemo(() => {
    const all = [
      ...companies.map((c) => ({ id: c._id, type: 'company', label: 'Company', name: c.name, cat: c.industry, status: c.dreamCompany ? 'Dream' : 'Tracked', priority: c.priority || 'Medium', date: c.lastVerifiedDate, updatedAt: c.updatedAt || c.createdAt, to: `/companies/${c._id}` })),
      ...projects.map((p) => ({ id: p._id, type: 'project', label: 'Project', name: p.name, cat: p.category || p.type, status: p.status, priority: p.priority || 'Medium', date: p.startDate, updatedAt: p.updatedAt || p.createdAt, to: `/project/${p.slug}` })),
      ...jobs.map((j) => ({ id: j._id, type: 'job', label: 'Job', name: `${j.company} — ${j.title}`, cat: j.roleCategory || j.workMode, status: j.status, priority: j.priority || 'Medium', date: j.deadline || j.dateApplied, updatedAt: j.updatedAt || j.createdAt, to: `/jobs/${j._id}` })),
      ...opportunities.map((o) => ({ id: o._id, type: 'opportunity', label: 'Opportunity', name: o.name, cat: o.category, status: o.status, priority: o.priority || 'Medium', date: o.deadline, updatedAt: o.updatedAt || o.createdAt, to: `/opportunities/${o._id}` })),
      ...learningLogs.map((l) => ({ id: l._id, type: 'learning', label: 'Learning', name: l.title, cat: l.type, status: l.status, priority: l.priority || 'Medium', date: l.date, updatedAt: l.updatedAt || l.createdAt, to: '/learning' })),
      ...skills.map((s) => ({ id: s._id, type: 'skill', label: 'Skill', name: s.name, cat: s.category, status: s.proficiency, priority: '—', date: '', updatedAt: s.updatedAt || s.createdAt, to: `/toolbox?skill=${encodeURIComponent(s._id)}` })),
    ];
    return all.filter((r) => (typeFilter === 'All' || r.type === typeFilter) && (!search || `${r.name} ${r.cat || ''} ${r.status || ''}`.toLowerCase().includes(search.toLowerCase()))).sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
  }, [companies, projects, jobs, opportunities, skills, learningLogs, typeFilter, search]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold text-[#1c1c1a] tracking-tight flex items-center gap-2"><IconLayers className="w-4 h-4 text-[#52524c]" /> All Records <span className="font-mono text-xs font-normal text-[#84847c]">{records.length}</span></h1>
        <button type="button" onClick={() => openQuickAdd('job')} className="nb-btn-primary"><IconPlus className="w-3.5 h-3.5" /> Quick Add</button>
      </header>

      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <IconSearch className="w-3.5 h-3.5 text-[#9a9a92] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search all records..." className="nb-input pl-8 h-8" />
        </div>
        <div className="flex flex-wrap gap-1">
          {['All', 'company', 'job', 'project', 'opportunity', 'learning', 'skill'].map((t) => (
            <button key={t} type="button" onClick={() => setTypeFilter(t)} className={`h-8 px-2.5 rounded-md border text-xs capitalize cursor-pointer ${typeFilter === t ? 'bg-[#1c1c1a] text-white border-[#1c1c1a]' : 'bg-white text-[#66665f] border-[#e4e4de] hover:bg-[#f7f7f4]'}`}>{t}</button>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-[#e8e8e3] bg-white overflow-x-auto">
        <table className="nb-table">
          <thead><tr><th>Type</th><th>Name</th><th>Category</th><th>Status</th><th>Priority</th><th>Date</th><th>Updated</th><th className="text-right">Open</th></tr></thead>
          <tbody>
            {records.map((r) => (
              <tr key={`${r.type}-${r.id}`} onClick={() => r.type !== 'skill' && setPeekRecord({ type: r.type, id: r.id })} className="cursor-pointer">
                <td className="font-mono text-[10px] uppercase text-[#787870]">{r.label}</td>
                <td className="font-medium text-[#1c1c1a]">{r.name}</td>
                <td className="text-xs text-[#66665f]">{r.cat || '—'}</td>
                <td><StatusBadge status={r.status} /></td>
                <td>{r.priority === '—' ? <span className="text-[#9b9b93]">—</span> : <PriorityBadge priority={r.priority} />}</td>
                <td className="font-mono text-[11px] text-[#7c7c74] whitespace-nowrap">{r.date ? formatDate(r.date) : '—'}</td>
                <td className="font-mono text-[11px] text-[#84847c] whitespace-nowrap">{relativeTime(r.updatedAt)}</td>
                <td className="text-right" onClick={(e) => e.stopPropagation()}><Link to={r.to} className="nb-btn-ghost h-7 px-1.5"><IconArrowUpRight className="w-3.5 h-3.5" /></Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
