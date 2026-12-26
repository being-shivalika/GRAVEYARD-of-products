import { useState, useMemo } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { PRIORITIES, getPriorityRank, formatDate } from '../types/constants';
import PriorityBadge from '../Components/ui/PriorityBadge';
import EmptyState from '../Components/ui/EmptyState';
import { ViewSwitcher } from '../Components/ui/TableControls';
import {
  IconPlus,
  IconSearch,
  IconBuilding,
  IconTable,
  IconGrid,
  IconStar,
  IconExternal,
  IconArrowUpRight,
  IconTrash,
} from '../Components/ui/Icons';

const SAVED_VIEWS = [
  { id: 'all', label: 'All Companies' },
  { id: 'dream', label: 'Dream Companies' },
  { id: 'eligible', label: 'Eligible Now' },
  { id: 'watchlist', label: '2027 Watchlist' },
  { id: 'remoteIndia', label: 'Remote India' },
];

export default function CompaniesDirectory() {
  const {
    companies,
    jobs,
    viewPrefs,
    saveViewPref,
    openQuickAdd,
    setPeekRecord,
    updateCompany,
    deleteCompany,
    confirm,
    pushToast,
  } = useArchive();

  const view = viewPrefs.companies || 'table';
  const setView = (v) => saveViewPref('companies', v);

  const [savedView, setSavedView] = useState('all');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [sortField, setSortField] = useState('priority');

  const roleCounts = useMemo(() => {
    const map = new Map();
    jobs.forEach((j) => {
      if (j.companyId) map.set(j.companyId, (map.get(j.companyId) || 0) + 1);
    });
    return map;
  }, [jobs]);

  const filtered = useMemo(() => {
    let list = [...companies];
    if (savedView === 'dream') list = list.filter((c) => c.dreamCompany);
    else if (savedView === 'eligible') list = list.filter((c) => c.eligibleNow);
    else if (savedView === 'watchlist') list = list.filter((c) => c.watchlist2027);
    else if (savedView === 'remoteIndia') list = list.filter((c) => c.remoteIndia);

    if (priorityFilter !== 'All') list = list.filter((c) => (c.priority || 'Medium') === priorityFilter);

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) =>
          c.name?.toLowerCase().includes(q) ||
          c.industry?.toLowerCase().includes(q) ||
          c.location?.toLowerCase().includes(q) ||
          (c.targetRoles || []).some((r) => r.toLowerCase().includes(q))
      );
    }

    list.sort((a, b) => {
      if (sortField === 'name') return a.name.localeCompare(b.name);
      if (sortField === 'verified') return (b.lastVerifiedDate || '').localeCompare(a.lastVerifiedDate || '');
      return getPriorityRank(b.priority) - getPriorityRank(a.priority);
    });
    return list;
  }, [companies, savedView, priorityFilter, search, sortField]);

  const handleDelete = async (e, comp) => {
    e.stopPropagation();
    if (await confirm({ title: `Delete "${comp.name}"?`, message: 'Removes this permanent company research profile.', confirmLabel: 'Delete' })) {
      await deleteCompany(comp._id);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#1c1c1a] tracking-tight flex items-center gap-2">
            <IconBuilding className="w-4 h-4 text-[#52524c]" />
            Companies
            <span className="font-mono text-xs font-normal text-[#84847c]">{filtered.length}</span>
          </h1>
          <p className="text-xs text-[#787870]">Engineering Career Radar 2027–2029 · Permanent company research profiles</p>
        </div>
        <div className="flex items-center gap-2">
          <ViewSwitcher
            views={[
              { id: 'table', label: 'Table', icon: IconTable },
              { id: 'grid', label: 'Grid', icon: IconGrid },
            ]}
            active={view}
            onChange={setView}
          />
          <button type="button" onClick={() => openQuickAdd('company')} className="nb-btn-primary">
            <IconPlus className="w-3.5 h-3.5" /> Add Company
          </button>
        </div>
      </header>

      {/* Saved Database Views */}
      <div className="flex items-center gap-1 border-b border-[#ecece7] pb-2 overflow-x-auto no-scrollbar flex-nowrap">
        {SAVED_VIEWS.map((sv) => {
          const count = companies.filter((c) => {
            if (sv.id === 'dream') return c.dreamCompany;
            if (sv.id === 'eligible') return c.eligibleNow;
            if (sv.id === 'watchlist') return c.watchlist2027;
            if (sv.id === 'remoteIndia') return c.remoteIndia;
            return true;
          }).length;
          return (
            <button
              key={sv.id}
              type="button"
              onClick={() => setSavedView(sv.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                savedView === sv.id
                  ? 'bg-[#efefec] text-[#1c1c1a]'
                  : 'text-[#73736b] hover:text-[#1c1c1a] hover:bg-[#f7f7f4]'
              }`}
            >
              {sv.label} <span className="font-mono text-[10px] text-[#96968e] ml-0.5">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <IconSearch className="w-3.5 h-3.5 text-[#9a9a92] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search companies, roles, industries..." className="nb-input pl-8 h-8" />
        </div>
        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="nb-input w-auto h-8 text-xs">
          <option value="All">Priority: All</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={sortField} onChange={(e) => setSortField(e.target.value)} className="nb-input w-auto h-8 text-xs">
          <option value="priority">Sort: Priority</option>
          <option value="name">Sort: Name A–Z</option>
          <option value="verified">Sort: Last Verified</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<IconBuilding className="w-8 h-8" />}
          title="No companies in this view"
          message="Build permanent research profiles and link multiple roles to each company."
          actionLabel="Add Company"
          onAction={() => openQuickAdd('company')}
        />
      ) : view === 'table' ? (
        <>
          <div className="md:hidden space-y-2.5">
            {filtered.map((c) => {
              const count = roleCounts.get(c._id) || 0;
              return (
                <div key={c._id} onClick={() => setPeekRecord({ type: 'company', id: c._id })} className="p-3.5 rounded-xl border border-[#e8e8e3] bg-white active:bg-[#fafaf8] space-y-2 cursor-pointer">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {c.dreamCompany && <IconStar className="w-3.5 h-3.5 text-[#ca8a04] shrink-0" />}
                        <span className="text-sm font-semibold text-[#1c1c1a] truncate">{c.name}</span>
                      </div>
                      <div className="text-[11px] text-[#7c7c74] truncate">{c.industry || '—'}{c.location ? ` · ${c.location}` : ''}</div>
                    </div>
                    <PriorityBadge priority={c.priority || 'Medium'} />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {c.eligibleNow && <span className="px-1.5 py-0.5 rounded bg-[#eff6ff] border border-[#dbeafe] text-[10px] text-[#1e40af]">Eligible</span>}
                    {c.remoteIndia && <span className="px-1.5 py-0.5 rounded bg-[#f0fdf4] border border-[#bbf7d0] text-[10px] text-[#166534]">Remote India</span>}
                    {c.watchlist2027 && <span className="px-1.5 py-0.5 rounded bg-[#fefce8] border border-[#fef08a] text-[10px] text-[#854d0e]">2027</span>}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#f2f2ee] text-[11px] text-[#66665f]">
                    <span className="font-mono">{count} {count === 1 ? 'role' : 'roles'}</span>
                    <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      {c.careersUrl && <a href={c.careersUrl} target="_blank" rel="noopener noreferrer" className="w-9 h-9 flex items-center justify-center rounded-md text-[#52524c] hover:bg-[#f2f2ee]"><IconExternal className="w-4 h-4" /></a>}
                      <Link to={`/companies/${c._id}`} className="w-9 h-9 flex items-center justify-center rounded-md text-[#52524c] hover:bg-[#f2f2ee]"><IconArrowUpRight className="w-4 h-4" /></Link>
                      <button type="button" onClick={(e) => handleDelete(e, c)} className="w-9 h-9 flex items-center justify-center rounded-md text-[#787870] hover:text-[#9f2d3f] hover:bg-[#fff1f2]" aria-label="Delete company"><IconTrash className="w-4 h-4" /></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block rounded-lg border border-[#e8e8e3] bg-white overflow-x-auto">
          <table className="nb-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Industry</th>
                <th>Priority</th>
                <th>Eligibility / Cycle</th>
                <th>Signals</th>
                <th>Roles</th>
                <th>Verified</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const count = roleCounts.get(c._id) || 0;
                return (
                  <tr key={c._id} onClick={() => setPeekRecord({ type: 'company', id: c._id })} className="cursor-pointer">
                    <td>
                      <div className="flex items-center gap-1.5">
                        {c.dreamCompany && <IconStar className="w-3.5 h-3.5 text-[#ca8a04] shrink-0" />}
                        <span className="font-medium text-[#1c1c1a]">{c.name}</span>
                      </div>
                      <div className="text-[11px] text-[#7c7c74] truncate max-w-[240px]">{c.location || '—'}</div>
                    </td>
                    <td className="text-xs text-[#5c5c56] whitespace-nowrap">{c.industry || '—'}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <select
                        value={c.priority || 'Medium'}
                        onChange={(e) => { updateCompany(c._id, { priority: e.target.value }); pushToast(`${c.name} → ${e.target.value}`, 'info'); }}
                        className="nb-select-inline"
                      >
                        {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </td>
                    <td className="text-xs text-[#5c5c56]">
                      <div>{c.graduationEligibility || '—'}</div>
                      <div className="text-[10px] font-mono text-[#8a8a82]">{c.hiringCycle || c.applicationOpens || ''}</div>
                    </td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        {c.eligibleNow && <span className="px-1.5 py-0.5 rounded bg-[#eff6ff] border border-[#dbeafe] text-[10px] text-[#1e40af]">Eligible</span>}
                        {c.remoteIndia && <span className="px-1.5 py-0.5 rounded bg-[#f0fdf4] border border-[#bbf7d0] text-[10px] text-[#166534]">Remote India</span>}
                        {c.watchlist2027 && <span className="px-1.5 py-0.5 rounded bg-[#fefce8] border border-[#fef08a] text-[10px] text-[#854d0e]">2027</span>}
                      </div>
                    </td>
                    <td className="font-mono text-xs text-[#1c1c1a] whitespace-nowrap">
                      {count} {count === 1 ? 'role' : 'roles'}
                    </td>
                    <td className="font-mono text-[11px] text-[#7c7c74] whitespace-nowrap">
                      {c.lastVerifiedDate ? formatDate(c.lastVerifiedDate) : '—'}
                    </td>
                    <td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-0.5">
                        {c.careersUrl && (
                          <a href={c.careersUrl} target="_blank" rel="noopener noreferrer" className="nb-btn-ghost h-7 px-1.5" title="Careers page">
                            <IconExternal className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <Link to={`/companies/${c._id}`} className="nb-btn-ghost h-7 px-1.5" title="Open profile">
                          <IconArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                        <button type="button" onClick={(e) => handleDelete(e, c)} className="nb-btn-ghost h-7 px-1.5 hover:text-[#9f2d3f]">
                          <IconTrash className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filtered.map((c) => {
            const count = roleCounts.get(c._id) || 0;
            return (
              <Link
                key={c._id}
                to={`/companies/${c._id}`}
                className="p-4 rounded-lg border border-[#e8e8e3] bg-white hover:border-[#c6c6be] transition-colors flex flex-col gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      {c.dreamCompany && <IconStar className="w-3.5 h-3.5 text-[#ca8a04]" />}
                      <h2 className="text-sm font-semibold text-[#1c1c1a]">{c.name}</h2>
                    </div>
                    <div className="text-[11px] text-[#7c7c74]">{c.industry} · {c.location}</div>
                  </div>
                  <PriorityBadge priority={c.priority} />
                </div>
                <p className="text-xs text-[#5c5c56] line-clamp-2 flex-1">{c.description}</p>
                <div className="pt-2 border-t border-[#f0f0ec] flex items-center justify-between text-[11px] font-mono text-[#787870]">
                  <span>{c.remoteIndia ? 'Remote India' : c.graduationEligibility || '—'}</span>
                  <span>{count} {count === 1 ? 'role' : 'roles'}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
