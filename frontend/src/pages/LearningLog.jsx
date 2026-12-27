import { useState, useMemo } from 'react';
import { useArchive } from '../data/archiveStore';
import { LEARNING_TYPES, PRIORITIES, formatDate, relativeTime } from '../types/constants';
import PageHeader from '../Components/ui/PageHeader';
import CategoryBadge from '../Components/ui/CategoryBadge';
import StatusBadge from '../Components/ui/StatusBadge';
import PriorityBadge from '../Components/ui/PriorityBadge';
import EmptyState from '../Components/ui/EmptyState';
import { ViewSwitcher } from '../Components/ui/TableControls';
import { IconPlus, IconSearch, IconBook, IconTable, IconList, IconExternal, IconTrash } from '../Components/ui/Icons';

const NOTE_SURFACES = [
  'var(--pastel-rose)',
  'var(--pastel-peach)',
  'var(--pastel-butter)',
  'var(--pastel-lavender)',
];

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
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-5 pb-6 sm:py-7 space-y-5">
      <PageHeader
        icon={IconBook}
        title="Learning Log"
        count={filtered.length}
        countTone="rose"
        subtitle="Articles, courses, papers, and engineering takeaways"
        actions={
          <>
            <ViewSwitcher views={[{ id: 'table', label: 'Table', icon: IconTable }, { id: 'list', label: 'Notes', icon: IconList }]} active={view} onChange={setView} />
            <button type="button" onClick={() => openQuickAdd('learning')} className="nb-btn-primary"><IconPlus className="w-3.5 h-3.5" /> Log Entry</button>
          </>
        }
      />

      <div className="flex flex-wrap gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <IconSearch className="w-4 h-4 text-[var(--ink-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search notes..." className="nb-input pl-9" />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="nb-input w-auto text-[13px]"><option value="All">Type: All</option>{LEARNING_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<IconBook className="w-6 h-6" />}
          tone="rose"
          title="No learning entries yet"
          message="Record what you study and tie engineering takeaways back to your skills."
          actionLabel="Log Entry"
          onAction={() => openQuickAdd('learning')}
        />
      ) : view === 'table' ? (
        <>
          <div className="md:hidden space-y-3">
            {filtered.map((l, idx) => (
              <div
                key={l._id}
                onClick={() => setPeekRecord({ type: 'learning', id: l._id })}
                className="p-4 rounded-[20px] space-y-2.5 cursor-pointer transition-transform active:scale-[0.99]"
                style={{ backgroundColor: NOTE_SURFACES[idx % NOTE_SURFACES.length] }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-[17px] font-semibold text-[var(--ink-primary)] leading-snug">{l.title}</h3>
                    <div className="flex items-center gap-1.5 mt-1">
                      <CategoryBadge tone="surface">{l.type}</CategoryBadge>
                      <span className="font-mono text-[11px] text-[var(--ink-secondary)]">{formatDate(l.date)}</span>
                    </div>
                  </div>
                  <StatusBadge status={l.status} className="bg-[var(--bg-surface)]/80" />
                </div>
                {l.summary && <p className="text-[14px] text-[var(--ink-secondary)] line-clamp-2 leading-relaxed">{l.summary}</p>}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/5">
                  <PriorityBadge priority={l.priority || 'Medium'} className="bg-[var(--bg-surface)]/75" />
                  <div className="inline-flex gap-0.5" onClick={(e) => e.stopPropagation()}>
                    {l.url && <a href={l.url} target="_blank" rel="noopener noreferrer" className="w-9 h-9 flex items-center justify-center rounded-xl text-[var(--ink-primary)] hover:bg-white/60"><IconExternal className="w-4 h-4" /></a>}
                    <button type="button" onClick={async () => { if (await confirm({ title: `Delete "${l.title}"?`, message: 'Remove entry permanently.', confirmLabel: 'Delete' })) await deleteLearningLog(l._id); }} className="w-9 h-9 flex items-center justify-center rounded-xl text-[var(--danger-ink)] hover:bg-white/60" aria-label="Delete log"><IconTrash className="w-4 h-4" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block ed-card overflow-x-auto">
            <table className="nb-table">
              <thead><tr><th>Title</th><th>Type</th><th>Status</th><th>Priority</th><th>Date</th><th>Skills</th><th>Updated</th><th className="text-right">Actions</th></tr></thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l._id} onClick={() => setPeekRecord({ type: 'learning', id: l._id })} className="cursor-pointer">
                    <td><div className="text-[15px] font-semibold text-[var(--ink-primary)]">{l.title}</div>{l.summary && <div className="text-[13px] text-[var(--ink-secondary)] truncate max-w-[280px]">{l.summary}</div>}</td>
                    <td><CategoryBadge tone="rose">{l.type}</CategoryBadge></td>
                    <td onClick={(e) => e.stopPropagation()}><select value={l.status} onChange={(e) => { updateLearningLog(l._id, { status: e.target.value }); pushToast(`Status → ${e.target.value}`, 'success'); }} className="nb-select-inline"><option value="Queued">Queued</option><option value="In Progress">In Progress</option><option value="Completed">Completed</option></select></td>
                    <td onClick={(e) => e.stopPropagation()}><select value={l.priority || 'Medium'} onChange={(e) => updateLearningLog(l._id, { priority: e.target.value })} className="nb-select-inline">{PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}</select></td>
                    <td className="font-mono text-[12px] text-[var(--ink-secondary)] whitespace-nowrap">{formatDate(l.date)}</td>
                    <td><div className="flex flex-wrap gap-1">{(l.skills || []).slice(0, 2).map((s) => <span key={s} className="px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[11px] text-[var(--ink-secondary)]">{s}</span>)}</div></td>
                    <td className="font-mono text-[12px] text-[var(--ink-faint)] whitespace-nowrap">{relativeTime(l.updatedAt || l.createdAt)}</td>
                    <td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex gap-0.5">
                        {l.url && <a href={l.url} target="_blank" rel="noopener noreferrer" className="nb-btn-ghost w-8 h-8 px-0"><IconExternal className="w-4 h-4" /></a>}
                        <button type="button" onClick={async () => { if (await confirm({ title: `Delete "${l.title}"?`, message: 'Remove entry permanently.', confirmLabel: 'Delete' })) await deleteLearningLog(l._id); }} className="nb-btn-ghost w-8 h-8 px-0 hover:text-[var(--danger-ink)]"><IconTrash className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((l, idx) => (
            <div
              key={l._id}
              onClick={() => setPeekRecord({ type: 'learning', id: l._id })}
              className="p-5 rounded-[20px] cursor-pointer space-y-2.5 transition-transform hover:-translate-y-0.5"
              style={{ backgroundColor: NOTE_SURFACES[idx % NOTE_SURFACES.length] }}
            >
              <div className="flex items-center justify-between gap-2">
                <CategoryBadge tone="surface">{l.type} · {formatDate(l.date)}</CategoryBadge>
                <StatusBadge status={l.status} className="bg-[var(--bg-surface)]/80" />
              </div>
              <h2 className="text-[17px] font-semibold text-[var(--ink-primary)] leading-snug">{l.title}</h2>
              {l.summary && <p className="text-[14px] text-[var(--ink-secondary)] line-clamp-2 leading-relaxed">{l.summary}</p>}
              {l.takeaways && <div className="p-3 rounded-xl bg-[var(--bg-surface)]/65 text-[13px] text-[var(--ink-primary)] leading-relaxed">{l.takeaways}</div>}
              <PriorityBadge priority={l.priority || 'Medium'} className="bg-[var(--bg-surface)]/75" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
