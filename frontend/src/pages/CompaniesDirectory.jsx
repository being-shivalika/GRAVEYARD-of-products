import { useState, useMemo } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { PRIORITIES, getPriorityRank, formatDate } from '../types/constants';
import PageHeader from '../Components/ui/PageHeader';
import CategoryBadge from '../Components/ui/CategoryBadge';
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
  IconEdit,
} from '../Components/ui/Icons';

const SAVED_VIEWS = [
  { id: 'all', label: 'All' },
  { id: 'dream', label: 'Dream' },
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
    openEdit,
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
    if (await confirm({ title: `Delete "${comp.name}"?`, message: 'Removes this permanent company research profile.', confirmLabel: 'Delete', tone: 'danger' })) {
      await deleteCompany(comp._id);
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 space-y-5">
      <PageHeader
        icon={IconBuilding}
        eyebrow="Dream Companies"
        character="cloudEyes"
        title="Places I'd love to work."
        count={filtered.length}
        countTone="neutral"
        subtitle="Companies you'd love to work at, with roles and notes."
        actions={
          <>
            <ViewSwitcher
              tone="blue"
              views={[
                { id: 'table', label: 'Table', icon: IconTable },
                { id: 'grid', label: 'Grid', icon: IconGrid },
              ]}
              active={view}
              onChange={setView}
            />
            <button type="button" onClick={() => openQuickAdd('company')} className="nb-btn-blue">
              <IconPlus className="w-3.5 h-3.5" /> Add Company
            </button>
          </>
        }
      />

      <div className="tone-blue flex items-center gap-1 overflow-x-auto no-scrollbar flex-nowrap border-b border-[var(--border-default)] pb-2">
        {SAVED_VIEWS.map((sv) => {
          const count = companies.filter((c) => {
            if (sv.id === 'dream') return c.dreamCompany;
            if (sv.id === 'eligible') return c.eligibleNow;
            if (sv.id === 'watchlist') return c.watchlist2027;
            if (sv.id === 'remoteIndia') return c.remoteIndia;
            return true;
          }).length;
          const active = savedView === sv.id;
          return (
            <button
              key={sv.id}
              type="button"
              onClick={() => setSavedView(sv.id)}
              className={`nb-pill ${active ? 'nb-pill-active' : ''}`}
            >
              {sv.label} <span className="font-mono text-[11px] text-[var(--ink-faint)] ml-0.5 tabular-nums">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <IconSearch className="w-3.5 h-3.5 text-[var(--ink-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search companies, roles, industries..." className="nb-input pl-8" />
        </div>
        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="nb-input w-auto">
          <option value="All">Priority: All</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={sortField} onChange={(e) => setSortField(e.target.value)} className="nb-input w-auto">
          <option value="priority">Sort: Priority</option>
          <option value="name">Sort: Name A–Z</option>
          <option value="verified">Sort: Last Verified</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<IconBuilding className="w-5 h-5" />}
          tone="blue"
          actionTone="blue"
          title="No companies saved."
          message="Add places worth keeping an eye on."
          actionLabel="Add Company"
          onAction={() => openQuickAdd('company')}
        />
      ) : view === 'table' ? (
        <>
          <div className="md:hidden ed-card divide-y divide-[var(--border-light)] overflow-hidden">
            {filtered.map((c) => {
              const count = roleCounts.get(c._id) || 0;
              return (
                <div
                  key={c._id}
                  onClick={() => setPeekRecord({ type: 'company', id: c._id })}
                  className="p-4 space-y-2 hover:bg-[#FAFAF8] cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {c.dreamCompany && <IconStar className="w-3.5 h-3.5 text-[var(--accent-orange)] shrink-0" />}
                        <h3 className="text-[15.5px] font-semibold text-[var(--ink-primary)] truncate">{c.name}</h3>
                      </div>
                      <div className="text-[12.5px] text-[var(--ink-muted)] truncate mt-0.5">{c.industry || '—'}{c.location ? ` · ${c.location}` : ''}</div>
                    </div>
                    <PriorityBadge priority={c.priority || 'Medium'} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {c.eligibleNow && <CategoryBadge tone="periwinkle">Eligible</CategoryBadge>}
                    {c.remoteIndia && <CategoryBadge tone="sage">Remote India</CategoryBadge>}
                    {c.watchlist2027 && <CategoryBadge tone="orange">2027</CategoryBadge>}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1 text-[12px] text-[var(--ink-muted)]">
                    <span className="font-mono">{count} {count === 1 ? 'role' : 'roles'}</span>
                    <div className="inline-flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <button type="button" onClick={() => openEdit('company', c)} className="w-8 h-8 flex items-center justify-center rounded-[6px] text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-alt)] cursor-pointer" title="Edit company" aria-label="Edit company"><IconEdit className="w-3.5 h-3.5" /></button>
                      {c.careersUrl && <a href={c.careersUrl} target="_blank" rel="noopener noreferrer" className="w-8 h-8 flex items-center justify-center rounded-[6px] text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-alt)]"><IconExternal className="w-3.5 h-3.5" /></a>}
                      <Link to={`/companies/${c._id}`} className="w-8 h-8 flex items-center justify-center rounded-[6px] text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-alt)]"><IconArrowUpRight className="w-4 h-4" /></Link>
                      <button type="button" onClick={(e) => handleDelete(e, c)} className="w-8 h-8 flex items-center justify-center rounded-[6px] text-[var(--ink-muted)] hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)]" aria-label="Delete company"><IconTrash className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block ed-card overflow-x-auto">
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
                          {c.dreamCompany && <IconStar className="w-3.5 h-3.5 text-[var(--accent-orange)] shrink-0" />}
                          <span className="text-[14px] font-semibold text-[var(--ink-primary)]">{c.name}</span>
                        </div>
                        <div className="text-[12.5px] text-[var(--ink-muted)] truncate max-w-[240px]">{c.location || '—'}</div>
                      </td>
                      <td className="text-[13px] text-[var(--ink-muted)] whitespace-nowrap">{c.industry || '—'}</td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <select
                          value={c.priority || 'Medium'}
                          onChange={(e) => { updateCompany(c._id, { priority: e.target.value }); pushToast(`${c.name} → ${e.target.value}`, 'info'); }}
                          className="nb-select-inline"
                        >
                          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                        </select>
                      </td>
                      <td className="text-[13px] text-[var(--ink-secondary)]">
                        <div>{c.graduationEligibility || '—'}</div>
                        <div className="text-[11px] font-mono text-[var(--ink-faint)]">{c.hiringCycle || c.applicationOpens || ''}</div>
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1">
                          {c.eligibleNow && <CategoryBadge tone="periwinkle">Eligible</CategoryBadge>}
                          {c.remoteIndia && <CategoryBadge tone="sage">Remote India</CategoryBadge>}
                          {c.watchlist2027 && <CategoryBadge tone="orange">2027</CategoryBadge>}
                        </div>
                      </td>
                      <td className="font-mono text-[12.5px] text-[var(--ink-primary)] whitespace-nowrap tabular-nums">{count} {count === 1 ? 'role' : 'roles'}</td>
                      <td className="font-mono text-[12px] text-[var(--ink-faint)] whitespace-nowrap">{c.lastVerifiedDate ? formatDate(c.lastVerifiedDate) : '—'}</td>
                      <td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-0.5">
                          <button type="button" onClick={() => openEdit('company', c)} className="nb-btn-ghost w-7 h-7 min-h-[28px] px-0" title="Edit company" aria-label="Edit company"><IconEdit className="w-3.5 h-3.5" /></button>
                          {c.careersUrl && <a href={c.careersUrl} target="_blank" rel="noopener noreferrer" className="nb-btn-ghost w-7 h-7 min-h-[28px] px-0"><IconExternal className="w-3.5 h-3.5" /></a>}
                          <Link to={`/companies/${c._id}`} className="nb-btn-ghost w-7 h-7 min-h-[28px] px-0"><IconArrowUpRight className="w-3.5 h-3.5" /></Link>
                          <button type="button" onClick={(e) => handleDelete(e, c)} className="nb-btn-ghost w-7 h-7 min-h-[28px] px-0 hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)]"><IconTrash className="w-3.5 h-3.5" /></button>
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
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((c) => {
            const count = roleCounts.get(c._id) || 0;
            return (
              <Link
                key={c._id}
                to={`/companies/${c._id}`}
                className="tone-blue ed-card-interactive p-5 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {c.dreamCompany && <IconStar className="w-3.5 h-3.5 text-[var(--accent-orange)] shrink-0" />}
                      <h3 className="text-[16px] font-semibold text-[var(--ink-primary)] truncate">{c.name}</h3>
                    </div>
                    <div className="text-[12.5px] text-[var(--ink-muted)] truncate">{c.industry || '—'}</div>
                  </div>
                  <PriorityBadge priority={c.priority || 'Medium'} />
                </div>
                {c.description && <p className="text-[13.5px] text-[var(--ink-muted)] line-clamp-2 flex-1 leading-relaxed">{c.description}</p>}
                <div className="flex flex-wrap gap-1.5">
                  {c.eligibleNow && <CategoryBadge tone="periwinkle">Eligible</CategoryBadge>}
                  {c.remoteIndia && <CategoryBadge tone="sage">Remote India</CategoryBadge>}
                  {c.watchlist2027 && <CategoryBadge tone="orange">2027</CategoryBadge>}
                </div>
                <div className="pt-2.5 border-t border-[var(--border-light)] flex items-center justify-between text-[12px] font-mono text-[var(--ink-muted)]">
                  <span>{count} linked {count === 1 ? 'role' : 'roles'}</span>
                  <span>{c.location || '—'}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
