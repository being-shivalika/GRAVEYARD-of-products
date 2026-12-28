import { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { PROFICIENCY_LEVELS, RESOURCE_TYPES, isValidUrl, ensureUrlProtocol, makeClientId } from '../types/constants';
import { formatReadableDate } from '../utils/dateUtils';
import PageHeader from '../Components/ui/PageHeader';
import StatusBadge from '../Components/ui/StatusBadge';
import Modal from '../Components/ui/Modal';
import EmptyState from '../Components/ui/EmptyState';
import TechIcon from '../Components/world/TechIcon';
import { IconPlus, IconSearch, IconToolbox, IconTrash, IconExternal, IconX, IconEdit, IconStar } from '../Components/ui/Icons';

const DEFAULT_INVENTORY_CATS = [
  'Programming Languages',
  'Frontend',
  'Backend',
  'Databases',
  'AI/ML',
  'Cybersecurity',
  'Developer Tools',
  'Systems Engineering',
  'Other',
];

const LEARNING_STATUSES = ['Active', 'Paused', 'Discontinued'];

export default function SkillToolbox() {
  const {
    skills,
    skillCategories,
    tasks,
    projects,
    jobs,
    opportunities,
    addSkill,
    updateSkill,
    deleteSkill,
    addSkillCategory,
    deleteSkillCategory,
    openEdit,
    confirm,
    pushToast,
  } = useArchive();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [profFilter, setProfFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('Active');
  const [selectedSkillId, setSelectedSkillId] = useState(() => searchParams.get('skill'));
  const [addOpen, setAddOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);

  const allCategories = useMemo(
    () => [...new Set([...DEFAULT_INVENTORY_CATS, ...skillCategories])],
    [skillCategories],
  );

  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState(DEFAULT_INVENTORY_CATS[0]);
  const [newProf, setNewProf] = useState('Learning');
  const [newDesc, setNewDesc] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [resTitle, setResTitle] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resType, setResType] = useState('Docs');

  useEffect(() => {
    const s = searchParams.get('skill');
    if (s) setSelectedSkillId(s);
  }, [searchParams]);

  const selectedSkill = useMemo(
    () => skills.find((s) => s._id === selectedSkillId) || null,
    [skills, selectedSkillId],
  );

  const usageMap = useMemo(() => {
    const map = new Map();
    skills.forEach((s) => {
      const k = s.name.toLowerCase();
      map.set(s._id, {
        tasks: tasks.filter((t) => (t.skillNames || []).some((sn) => sn.toLowerCase() === k)),
        projects: projects.filter(
          (p) =>
            (p.skillLinks || []).some((l) => l.name.toLowerCase() === k) ||
            (p.technologies || []).some((t) => t.toLowerCase() === k),
        ),
        jobs: jobs.filter((j) => (j.prep?.requiredSkills || []).some((r) => r.toLowerCase() === k)),
        opportunities: opportunities.filter((o) => (o.prep?.requiredSkills || []).some((r) => r.toLowerCase() === k)),
      });
    });
    return map;
  }, [skills, tasks, projects, jobs, opportunities]);

  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const f = skills
      .filter((s) => {
        const st = s.learningStatus || 'Active';
        if (statusFilter !== 'All' && st !== statusFilter) return false;
        if (catFilter !== 'All' && s.category !== catFilter) return false;
        if (profFilter !== 'All' && s.proficiency !== profFilter) return false;
        if (q && !`${s.name} ${s.description || ''} ${s.category || ''}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => (Boolean(b.pinned) ? 1 : 0) - (Boolean(a.pinned) ? 1 : 0));

    const m = new Map();
    f.forEach((s) => {
      const c = s.category || 'Other';
      if (!m.has(c)) m.set(c, []);
      m.get(c).push(s);
    });
    return [...m.entries()];
  }, [skills, catFilter, profFilter, statusFilter, search]);

  const handleAddResource = async (e) => {
    e.preventDefault();
    if (!selectedSkill || !resTitle.trim()) return;
    if (resUrl && !isValidUrl(resUrl)) { pushToast('Enter a valid URL', 'error'); return; }
    await updateSkill(selectedSkill._id, {
      resources: [
        ...(selectedSkill.resources || []),
        { id: makeClientId('res'), title: resTitle.trim(), url: ensureUrlProtocol(resUrl.trim()), type: resType },
      ],
    });
    setResTitle('');
    setResUrl('');
    pushToast('Resource added', 'success');
  };

  const usage = selectedSkill ? usageMap.get(selectedSkill._id) : null;

  return (
    <div className="max-w-[1400px] mx-auto px-5 sm:px-7 lg:px-8 pt-7 pb-10 space-y-6">
      <PageHeader
        icon={IconToolbox}
        eyebrow="Inventory"
        character="spiderweb"
        title="What I'm learning."
        count={skills.length}
        countTone="amber"
        subtitle="Skills, resources and practice notes."
        actions={
          <>
            <button type="button" onClick={() => setCatOpen(true)} className="nb-btn-secondary">Categories</button>
            <button type="button" onClick={() => setAddOpen(true)} className="nb-btn-primary">
              <IconPlus className="w-3.5 h-3.5" /> Add Skill
            </button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <IconSearch className="w-3.5 h-3.5 text-[var(--ink-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search inventory..." className="nb-input pl-8" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="nb-input w-auto">
          <option value="All">Status: All</option>
          {LEARNING_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="nb-input w-auto">
          <option value="All">Category: All</option>
          {allCategories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={profFilter} onChange={(e) => setProfFilter(e.target.value)} className="nb-input w-auto">
          <option value="All">Level: All</option>
          {PROFICIENCY_LEVELS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 ed-card divide-y divide-[var(--border-default)] overflow-hidden">
          {grouped.length === 0 ? (
            <div className="p-2">
              <EmptyState
                character="spiderweb"
                actionTone="primary"
                title="No skills here yet."
                message="Add skills you're learning or already use."
                actionLabel="Add Skill"
                onAction={() => setAddOpen(true)}
              />
            </div>
          ) : grouped.map(([cat, items]) => (
            <div key={cat} className="p-6 space-y-3.5">
              <div className="flex justify-between items-center text-[12px] font-semibold uppercase tracking-[0.06em] text-[#5D5D59]">
                <span>{cat}</span>
                <span className="font-mono text-[11px] text-[#96958F] tabular-nums">{items.length}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {items.map((skill) => {
                  const u = usageMap.get(skill._id);
                  const refs = (u?.tasks.length || 0) + (u?.projects.length || 0) + (u?.jobs.length || 0);
                  const active = selectedSkillId === skill._id;
                  return (
                    <button
                      key={skill._id}
                      type="button"
                      onClick={() => setSelectedSkillId(skill._id)}
                      className={`text-left flex items-center justify-between gap-2.5 p-3 rounded-[10px] border cursor-pointer transition-all ${
                        active
                          ? 'bg-[#FFFBEB] border-[#D99543] shadow-sm'
                          : 'bg-[#F8F8F6] border-[#E8E7E3] hover:border-[#D99543]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TechIcon name={skill.name} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[13.5px] font-semibold text-[#242424] truncate">{skill.name}</span>
                            {skill.pinned && <IconStar className="w-3 h-3 text-[#D99543] shrink-0" />}
                          </div>
                          <div className="text-[11px] text-[#777777]">{skill.proficiency}</div>
                        </div>
                      </div>
                      {refs > 0 && (
                        <span className="font-mono text-[10.5px] px-1.5 py-0.5 rounded-[5px] bg-white border border-[#E8E7E3] text-[#5D5D59] tabular-nums shrink-0">
                          {refs}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Detail Drawer Panel */}
        <div className="lg:col-span-5 lg:sticky lg:top-6">
          {!selectedSkill ? (
            <div className="ed-card p-8 text-center text-[13.5px] text-[var(--ink-muted)] leading-relaxed">
              Select a skill to inspect linked tasks, projects, proficiency and resources.
            </div>
          ) : (
            <div className="ed-card p-6 space-y-5">
              <div className="flex items-start justify-between gap-2 pb-4 border-b border-[var(--border-light)]">
                <div className="flex items-center gap-3 min-w-0">
                  <TechIcon name={selectedSkill.name} />
                  <div className="min-w-0">
                    <div className="text-[12px] font-medium text-[var(--ink-muted)]">{selectedSkill.category}</div>
                    <h2 className="text-[19px] font-semibold text-[#242424] truncate">{selectedSkill.name}</h2>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateSkill(selectedSkill._id, { pinned: !selectedSkill.pinned })}
                    className={`w-8 h-8 rounded-[7px] flex items-center justify-center border cursor-pointer transition-colors ${
                      selectedSkill.pinned
                        ? 'bg-[#FEF3C7] border-[#D99543] text-[#7A4A12]'
                        : 'bg-white border-[#E8E7E3] text-[#777777] hover:text-[#242424]'
                    }`}
                    title={selectedSkill.pinned ? 'Unpin' : 'Pin'}
                  >
                    <IconStar className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => openEdit('skill', selectedSkill)} className="nb-btn-secondary h-8 min-h-[32px] px-2.5 text-[12px]">
                    <IconEdit className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (await confirm({ title: `Delete "${selectedSkill.name}"?`, message: 'Remove skill and resources.', confirmLabel: 'Delete', tone: 'danger' })) {
                        await deleteSkill(selectedSkill._id);
                        setSelectedSkillId(null);
                      }
                    }}
                    className="w-8 h-8 rounded-[7px] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)] cursor-pointer"
                  >
                    <IconTrash className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => setSelectedSkillId(null)} className="w-8 h-8 rounded-[7px] flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--bg-surface-alt)] cursor-pointer">
                    <IconX className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {selectedSkill.lastPracticedAt && (
                <div className="text-[12px] text-[#777777]">
                  Last practiced: <span className="font-mono text-[#242424]">{formatReadableDate(selectedSkill.lastPracticedAt)}</span>
                </div>
              )}

              {/* Proficiency & Learning Status (deliberate user actions only) */}
              <div className="space-y-3">
                <div>
                  <div className="nb-label">Proficiency</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-[8px] bg-[#F0F0ED] border border-[#E8E7E3]">
                    {PROFICIENCY_LEVELS.map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => { updateSkill(selectedSkill._id, { proficiency: lvl }); pushToast(`${selectedSkill.name} → ${lvl}`, 'success'); }}
                        className={`h-8 px-2 rounded-[6px] text-[12px] cursor-pointer transition-colors ${
                          selectedSkill.proficiency === lvl
                            ? 'bg-[#242424] text-white font-semibold'
                            : 'text-[#5D5D59] hover:text-[#242424]'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="nb-label">Status</div>
                  <div className="inline-flex p-1 gap-1 rounded-[8px] bg-[#F0F0ED] border border-[#E8E7E3]">
                    {LEARNING_STATUSES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => { updateSkill(selectedSkill._id, { learningStatus: st }); pushToast(`${selectedSkill.name} → ${st}`, 'info'); }}
                        className={`h-7 px-3 rounded-[6px] text-[12px] cursor-pointer transition-colors ${
                          (selectedSkill.learningStatus || 'Active') === st
                            ? 'bg-[#FEF3C7] border border-[#F0D58C] text-[#5A3E0A] font-semibold'
                            : 'text-[#5D5D59] hover:text-[#242424]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="nb-label">Notes</label>
                <textarea rows={2} value={selectedSkill.notes || ''} onChange={(e) => updateSkill(selectedSkill._id, { notes: e.target.value })} className="nb-input" />
              </div>

              {/* Associated Tasks */}
              <div className="space-y-1.5 pt-3 border-t border-[var(--border-light)]">
                <div className="nb-label mb-1">Associated Tasks ({usage.tasks.length})</div>
                {usage.tasks.length === 0 ? (
                  <p className="text-[12.5px] text-[var(--ink-faint)]">No tasks linked yet.</p>
                ) : usage.tasks.slice(0, 6).map((t) => (
                  <div key={t._id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-[7px] bg-[#F8F8F6] border border-[#E8E7E3] text-[12.5px]">
                    <span className={t.completed ? 'line-through text-[#777777] truncate' : 'text-[#242424] truncate'}>{t.title}</span>
                    <span className="font-mono text-[10.5px] text-[#96958F] shrink-0">{t.completed ? 'Done' : t.plannedDate}</span>
                  </div>
                ))}
              </div>

              {/* Associated Projects / Jobs / Opps */}
              <div className="space-y-1.5 pt-3 border-t border-[var(--border-light)]">
                <div className="nb-label mb-1">Where Used</div>
                {usage.projects.map((p) => (
                  <Link key={p._id} to={`/project/${p.slug}`} className="flex justify-between items-center px-3 py-2 rounded-[7px] border border-[#E8E7E3] text-[13px] hover:bg-[#F8F8F6]">
                    <span className="font-medium text-[#242424] truncate">{p.name}</span>
                    <span className="text-[11px] text-[#7A4A12] shrink-0">Project</span>
                  </Link>
                ))}
                {usage.jobs.map((j) => (
                  <Link key={j._id} to={`/jobs/${j._id}`} className="flex justify-between items-center gap-2 px-3 py-2 rounded-[7px] border border-[#E8E7E3] text-[13px] hover:bg-[#F8F8F6]">
                    <span className="truncate font-medium text-[#242424]">{j.company} — {j.title}</span>
                    <StatusBadge status={j.status} />
                  </Link>
                ))}
                {usage.opportunities.map((o) => (
                  <Link key={o._id} to={`/opportunities/${o._id}`} className="flex justify-between items-center gap-2 px-3 py-2 rounded-[7px] border border-[#E8E7E3] text-[13px] hover:bg-[#F8F8F6]">
                    <span className="truncate font-medium text-[#242424]">{o.name}</span>
                    <StatusBadge status={o.status} />
                  </Link>
                ))}
                {!usage.projects.length && !usage.jobs.length && !usage.opportunities.length && (
                  <p className="text-[12.5px] text-[var(--ink-faint)]">Not attached yet.</p>
                )}
              </div>

              {/* Learning Resources */}
              <div className="space-y-2 pt-3 border-t border-[var(--border-light)]">
                <div className="nb-label mb-1">Learning Resources</div>
                {(selectedSkill.resources || []).map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-[7px] bg-[#F8F8F6] text-[13px]">
                    <a href={r.url || '#'} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-[#242424] font-medium hover:underline truncate">
                      <span className="px-1.5 py-0.5 rounded-[4px] bg-white border border-[#E8E7E3] text-[10px] font-mono text-[#5D5D59]">{r.type}</span>
                      <span className="truncate">{r.title}</span>
                      {r.url && <IconExternal className="w-3 h-3 text-[#96958F] shrink-0" />}
                    </a>
                    <button type="button" onClick={() => updateSkill(selectedSkill._id, { resources: selectedSkill.resources.filter((x) => x.id !== r.id) })} className="text-[#96958F] hover:text-[var(--danger-ink)] cursor-pointer"><IconX className="w-3.5 h-3.5" /></button>
                  </div>
                ))}
                <form onSubmit={handleAddResource} className="space-y-2 pt-1">
                  <div className="flex gap-2">
                    <input type="text" value={resTitle} onChange={(e) => setResTitle(e.target.value)} placeholder="Resource title..." className="nb-input flex-1" />
                    <select value={resType} onChange={(e) => setResType(e.target.value)} className="nb-input w-24">{RESOURCE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select>
                  </div>
                  <div className="flex gap-2">
                    <input type="text" value={resUrl} onChange={(e) => setResUrl(e.target.value)} placeholder="https://..." className="nb-input flex-1" />
                    <button type="submit" className="nb-btn-secondary">Add</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Skill" icon={IconToolbox} tone="amber" size="sm">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newName.trim()) return;
            const c = await addSkill({ name: newName.trim(), category: newCat, proficiency: newProf, description: newDesc.trim(), learningStatus: 'Active' });
            setNewName(''); setNewDesc(''); setAddOpen(false);
            if (c?._id) setSelectedSkillId(c._id);
          }}
          className="space-y-4"
        >
          <div><label className="nb-label">Skill Name</label><input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} className="nb-input" autoFocus required /></div>
          <div><label className="nb-label">Category</label><select value={newCat} onChange={(e) => setNewCat(e.target.value)} className="nb-input">{allCategories.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
          <div><label className="nb-label">Proficiency</label><select value={newProf} onChange={(e) => setNewProf(e.target.value)} className="nb-input">{PROFICIENCY_LEVELS.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
          <div><label className="nb-label">Description (optional)</label><input type="text" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} className="nb-input" /></div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setAddOpen(false)} className="nb-btn-secondary">Cancel</button><button type="submit" className="nb-btn-primary"><IconPlus className="w-3.5 h-3.5" /> Add Skill</button></div>
        </form>
      </Modal>

      <Modal open={catOpen} onClose={() => setCatOpen(false)} title="Categories" icon={IconToolbox} tone="amber" size="sm">
        <div className="space-y-3">
          <form onSubmit={async (e) => { e.preventDefault(); if (!newCatName.trim()) return; await addSkillCategory(newCatName.trim()); setNewCatName(''); }} className="flex gap-2">
            <input type="text" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="New category..." className="nb-input" />
            <button type="submit" className="nb-btn-primary">Add</button>
          </form>
          <div className="divide-y divide-[var(--border-light)] border border-[var(--border-default)] rounded-[8px] overflow-hidden">{skillCategories.map((c) => (
            <div key={c} className="flex justify-between items-center px-3 py-2 text-[13.5px] bg-white"><span>{c}</span><button type="button" onClick={() => deleteSkillCategory(c)} className="text-[var(--ink-faint)] hover:text-[var(--danger-ink)] cursor-pointer"><IconTrash className="w-3.5 h-3.5" /></button></div>
          ))}</div>
        </div>
      </Modal>
    </div>
  );
}
