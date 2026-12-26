import { useState, useMemo } from 'react';
import { useArchive } from '../data/archiveStore';
import { LEARNING_TYPES, PRIORITIES, formatDate, relativeTime } from '../types/constants';
import StatusBadge from '../Components/ui/StatusBadge';
import PriorityBadge from '../Components/ui/PriorityBadge';
import EmptyState from '../Components/ui/EmptyState';
import { ViewSwitcher } from '../Components/ui/TableControls';
import { IconPlus, IconSearch, IconBook, IconTable, IconList, IconExternal, IconTrash } from '../Components/ui/Icons';

export default function LearningLog() {
  const { learningLogs, viewPrefs, saveViewPref, openQuickAdd, setPeekRecord, updateLearningLog, deleteLearningLog, confirm, pushToast } = useArchive();
  const view = viewPrefs.learning || 'table';
  const setView = (v) => saveViewPref('learning', v);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  const filtered = useMemo(() => {
    return learningLogs
      .filter((l) => (typeFilter === 'All' || l.type === typeFilter) && (!search || `${l.title} ${l.summary || ''} ${l.takeaways || ''}`.toLowerCase().includes(search.toLowerCase())))
      .sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0));
  }, [learningLogs, typeFilter, search]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#1c1c1a] tracking-tight flex items-center gap-2"><IconBook className="w-4 h-4 text-[#52524c]" /> Learning Log <span className="font-mono text-xs font-normal text-[#84847c]">{filtered.length}</span></h1>
          <p className="text-xs text-[#787870]">Articles, courses, papers, and engineering takeaways</p>
        </div>
        <div className="flex items-center gap-2">
          <ViewSwitcher views={[{ id: 'table', label: 'Table', icon: IconTable }, { id: 'list', label: 'Notes', icon: IconList }]} active={view} onChange={setView} />
          <button type="button" onClick={() => openQuickAdd('learning')} className="nb-btn-primary"><IconPlus className="w-3.5 h-3.5" /> Log Entry</button>
        </div>
      </header>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <IconSearch className="w-3.5 h-3.5 text-[#9a9a92] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search notes..." className="nb-input pl-8 h-8" />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="nb-input w-auto h-8 text-xs"><option value="All">Type: All</option>{LEARNING_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<IconBook className="w-8 h-8" />} title="No learning entries" message="Record what you study and tie takeaways to your skills." actionLabel="Log Entry" onAction={() => openQuickAdd('learning')} />
      ) : view === 'table' ? (
        <>
          <div className="md:hidden space-y-2.5">
            {filtered.map((l) => (
              <div key={l._id} onClick={() => setPeekRecord({ type: 'learning', id: l._id })} className="p-3.5 rounded-xl border border-[#e8e8e3] bg-white active:bg-[#fafaf8] space-y-2 cursor-pointer">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#1c1c1a] truncate">{l.title}</div>
                    <div className="text-[11px] font-mono text-[#7c7c74]">{l.type} · {formatDate(l.date)}</div>
                  </div>
                  <StatusBadge status={l.status} />
                </div>
                {l.summary && <p className="text-xs text-[#5c5c56] line-clamp-2">{l.summary}</p>}
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#f2f2ee]">
                  <PriorityBadge priority={l.priority || 'Medium'} />
                  <div className="inline-flex gap-1" onClick={(e) => e.stopPropagation()}>
                    {l.url && <a href={l.url} target="_blank" rel="noopener noreferrer" className="w-9 h-9 flex items-center justify-center rounded-md text-[#52524c] hover:bg-[#f2f2ee]"><IconExternal className="w-4 h-4" /></a>}
                    <button type="button" onClick={async () => { if (await confirm({ title: `Delete "${l.title}"?`, message: 'Remove entry permanently.', confirmLabel: 'Delete' })) await deleteLearningLog(l._id); }} className="w-9 h-9 flex items-center justify-center rounded-md text-[#787870] hover:text-[#9f2d3f] hover:bg-[#fff1f2]" aria-label="Delete log"><IconTrash className="w-4 h-4" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block rounded-lg border border-[#e8e8e3] bg-white overflow-x-auto">
          <table className="nb-table">
            <thead><tr><th>Title</th><th>Type</th><th>Status</th><th>Priority</th><th>Date</th><th>Skills</th><th>Updated</th><th className="text-right">Actions</th></tr></thead>
            <tbody>
              {filtered.map((l) => (
                <tr key={l._id} onClick={() => setPeekRecord({ type: 'learning', id: l._id })} className="cursor-pointer">
                  <td><div className="font-medium text-[#1c1c1a]">{l.title}</div>{l.summary && <div className="text-[11px] text-[#7c7c74] truncate max-w-[280px]">{l.summary}</div>}</td>
                  <td className="text-xs text-[#5c5c56]">{l.type}</td>
                  <td onClick={(e) => e.stopPropagation()}><select value={l.status} onChange={(e) => { updateLearningLog(l._id, { status: e.target.value }); pushToast(`Status → ${e.target.value}`, 'success'); }} className="nb-select-inline"><option value="Queued">Queued</option><option value="In Progress">In Progress</option><option value="Completed">Completed</option></select></td>
                  <td onClick={(e) => e.stopPropagation()}><select value={l.priority || 'Medium'} onChange={(e) => updateLearningLog(l._id, { priority: e.target.value })} className="nb-select-inline">{PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}</select></td>
                  <td className="font-mono text-[11px] text-[#7c7c74] whitespace-nowrap">{formatDate(l.date)}</td>
                  <td><div className="flex flex-wrap gap-1">{(l.skills || []).slice(0, 2).map((s) => <span key={s} className="px-1.5 py-0.5 rounded bg-[#f4f4f1] border border-[#e5e5e0] text-[10px] text-[#40403b]">{s}</span>)}</div></td>
                  <td className="font-mono text-[11px] text-[#84847c] whitespace-nowrap">{relativeTime(l.updatedAt || l.createdAt)}</td>
                  <td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    <div className="inline-flex gap-0.5">
                      {l.url && <a href={l.url} target="_blank" rel="noopener noreferrer" className="nb-btn-ghost h-7 px-1.5"><IconExternal className="w-3.5 h-3.5" /></a>}
                      <button type="button" onClick={async () => { if (await confirm({ title: `Delete "${l.title}"?`, message: 'Remove entry permanently.', confirmLabel: 'Delete' })) await deleteLearningLog(l._id); }} className="nb-btn-ghost h-7 px-1.5 hover:text-[#9f2d3f]"><IconTrash className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((l) => (
            <div key={l._id} onClick={() => setPeekRecord({ type: 'learning', id: l._id })} className="p-4 rounded-lg border border-[#e8e8e3] bg-white hover:border-[#c6c6be] cursor-pointer space-y-2">
              <div className="flex justify-between"><span className="text-[11px] font-mono text-[#7c7c74]">{l.type} · {formatDate(l.date)}</span><StatusBadge status={l.status} /></div>
              <h2 className="text-sm font-semibold text-[#1c1c1a]">{l.title}</h2>
              {l.summary && <p className="text-xs text-[#5c5c56] line-clamp-2">{l.summary}</p>}
              {l.takeaways && <div className="text-xs text-[#33332f] border-l-2 border-[#deded8] pl-2.5">{l.takeaways}</div>}
              <PriorityBadge priority={l.priority || 'Medium'} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
