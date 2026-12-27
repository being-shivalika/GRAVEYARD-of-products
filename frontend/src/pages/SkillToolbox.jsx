import { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { PROFICIENCY_LEVELS, RESOURCE_TYPES, isValidUrl, ensureUrlProtocol, makeClientId } from '../types/constants';
import PageHeader from '../Components/ui/PageHeader';
import StatusBadge from '../Components/ui/StatusBadge';
import Modal from '../Components/ui/Modal';
import EmptyState from '../Components/ui/EmptyState';
import { IconPlus, IconSearch, IconToolbox, IconTrash, IconExternal, IconX, IconEdit } from '../Components/ui/Icons';

export default function SkillToolbox() {
  const { skills, skillCategories, projects, jobs, opportunities, addSkill, updateSkill, deleteSkill, addSkillCategory, deleteSkillCategory, openEdit, confirm, pushToast } = useArchive();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [profFilter, setProfFilter] = useState('All');
  const [selectedSkillId, setSelectedSkillId] = useState(() => searchParams.get('skill'));
  const [addOpen, setAddOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState(skillCategories[0] || 'Frontend');
  const [newProf, setNewProf] = useState('Learning');
  const [newCatName, setNewCatName] = useState('');
  const [resTitle, setResTitle] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resType, setResType] = useState('Docs');

  useEffect(() => {
    const s = searchParams.get('skill');
    if (s) setSelectedSkillId(s);
  }, [searchParams]);

  const selectedSkill = useMemo(() => skills.find((s) => s._id === selectedSkillId) || null, [skills, selectedSkillId]);

  const usageMap = useMemo(() => {
    const map = new Map();
    skills.forEach((s) => {
      const k = s.name.toLowerCase();
      map.set(s._id, {
        projects: projects.filter((p) => (p.skillLinks || []).some((l) => l.name.toLowerCase() === k) || (p.technologies || []).some((t) => t.toLowerCase() === k)),
        jobs: jobs.filter((j) => (j.prep?.requiredSkills || []).some((r) => r.toLowerCase() === k)),
        opportunities: opportunities.filter((o) => (o.prep?.requiredSkills || []).some((r) => r.toLowerCase() === k)),
      });
    });
    return map;
  }, [skills, projects, jobs, opportunities]);

  const grouped = useMemo(() => {
    const f = skills.filter((s) => (catFilter === 'All' || s.category === catFilter) && (profFilter === 'All' || s.proficiency === profFilter) && (!search || s.name.toLowerCase().includes(search.toLowerCase())));
    const m = new Map();
    f.forEach((s) => { const c = s.category || 'General'; if (!m.has(c)) m.set(c, []); m.get(c).push(s); });
    return [...m.entries()];
  }, [skills, catFilter, profFilter, search]);

  const handleAddResource = async (e) => {
    e.preventDefault();
    if (!selectedSkill || !resTitle.trim()) return;
    if (resUrl && !isValidUrl(resUrl)) { pushToast('Enter a valid URL', 'error'); return; }
    await updateSkill(selectedSkill._id, { resources: [...(selectedSkill.resources || []), { id: makeClientId('res'), title: resTitle.trim(), url: ensureUrlProtocol(resUrl.trim()), type: resType }] });
    setResTitle(''); setResUrl('');
    pushToast('Resource added', 'success');
  };

  const usage = selectedSkill ? usageMap.get(selectedSkill._id) : null;

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 space-y-5">
      <PageHeader
        icon={IconToolbox}
        title="Skills"
        count={skills.length}
        countTone="butter"
        subtitle="Reusable capabilities linked across projects, jobs, opportunities, and learning logs"
        actions={
          <>
            <button type="button" onClick={() => setCatOpen(true)} className="nb-btn-secondary">Categories</button>
            <button type="button" onClick={() => setAddOpen(true)} className="nb-btn-butter"><IconPlus className="w-3.5 h-3.5" /> Add Skill</button>
          </>
        }
      />

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <IconSearch className="w-3.5 h-3.5 text-[var(--ink-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search skills..." className="nb-input pl-8" />
        </div>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="nb-input w-auto"><option value="All">Category: All</option>{skillCategories.map((c) => <option key={c} value={c}>{c}</option>)}</select>
        <select value={profFilter} onChange={(e) => setProfFilter(e.target.value)} className="nb-input w-auto"><option value="All">Level: All</option>{PROFICIENCY_LEVELS.map((p) => <option key={p} value={p}>{p}</option>)}</select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 ed-card divide-y divide-[var(--border-default)] overflow-hidden">
          {grouped.length === 0 ? (
            <div className="p-2">
              <EmptyState
                icon={<IconToolbox className="w-5 h-5" />}
                tone="butter"
                actionTone="butter"
                title="No skills added yet"
                message="Add skills to track proficiency and attach learning resources."
                actionLabel="Add Skill"
                onAction={() => setAddOpen(true)}
              />
            </div>
          ) : grouped.map(([cat, items]) => (
            <div key={cat} className="p-5 space-y-3">
              <div className="flex justify-between items-center text-[13px] font-semibold text-[var(--ink-primary)]">
                <span>{cat}</span>
                <span className="font-mono text-[11.5px] text-[var(--ink-faint)] tabular-nums">{items.length}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {items.map((skill) => {
                  const u = usageMap.get(skill._id);
                  const refs = (u?.projects.length || 0) + (u?.jobs.length || 0) + (u?.opportunities.length || 0);
                  const active = selectedSkillId === skill._id;
                  return (
                    <button
                      key={skill._id}
                      type="button"
                      onClick={() => setSelectedSkillId(skill._id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] text-[13px] border cursor-pointer transition-all duration-200 ${
                        active
                          ? 'bg-[#F2E4AE] border-[#B9973B] text-[#252525] font-semibold shadow-[0_2px_6px_-2px_rgba(185,151,59,0.28)]'
                          : 'bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--ink-primary)] hover:border-[#DECB86] hover:bg-[#F9F3DE]'
                      }`}
                    >
                      <span>{skill.name}</span>
                      {refs > 0 && <span className={`font-mono text-[10.5px] tabular-nums ${active ? 'text-[#4D401E]' : 'text-[var(--ink-faint)]'}`}>{refs}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-6">
          {!selectedSkill ? (
            <div className="ed-card p-8 text-center text-[13.5px] text-[var(--ink-muted)] leading-relaxed">
              Select a skill to update proficiency, inspect where it is used, and manage learning resources.
            </div>
          ) : (
            <div className="ed-card p-5 space-y-5">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--border-light)]">
                <div>
                  <div className="text-[12px] font-medium text-[var(--ink-muted)]">{selectedSkill.category}</div>
                  <h2 className="text-[19px] font-semibold text-[var(--ink-primary)] tracking-[-0.02em]">{selectedSkill.name}</h2>
                </div>
                <div className="flex gap-1">
                  <button type="button" onClick={() => openEdit('skill', selectedSkill)} className="nb-btn-butter h-8 min-h-[30px] px-2.5 text-[12px]" title="Edit skill"><IconEdit className="w-3.5 h-3.5" /> Edit</button>
                  <button type="button" onClick={async () => { if (await confirm({ title: `Delete "${selectedSkill.name}"?`, message: 'Remove skill and its resources.', confirmLabel: 'Delete', tone: 'danger' })) { await deleteSkill(selectedSkill._id); setSelectedSkillId(null); } }} className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)] cursor-pointer"><IconTrash className="w-4 h-4" /></button>
                  <button type="button" onClick={() => setSelectedSkillId(null)} className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--bg-surface-alt)] cursor-pointer"><IconX className="w-4 h-4" /></button>
                </div>
              </div>

              <div>
                <div className="nb-label">Proficiency</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-0.5 rounded-[7px] bg-[var(--bg-surface-alt)] border border-[var(--border-default)]">
                  {PROFICIENCY_LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => { updateSkill(selectedSkill._id, { proficiency: lvl }); pushToast(`${selectedSkill.name} → ${lvl}`, 'success'); }}
                      className={`h-8 px-2 rounded-[6px] text-[12px] cursor-pointer transition-colors ${
                        selectedSkill.proficiency === lvl
                          ? 'bg-[#F2E4AE] border border-[#DECB86] text-[#252525] font-semibold shadow-[0_1px_3px_rgba(37,37,37,0.06)]'
                          : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[#F9F3DE]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="nb-label">Notes</label>
                <textarea rows={2} value={selectedSkill.notes || ''} onChange={(e) => updateSkill(selectedSkill._id, { notes: e.target.value })} className="nb-input" />
              </div>

              <div className="space-y-1.5 pt-3 border-t border-[var(--border-light)]">
                <div className="nb-label mb-1">Where Used</div>
                {usage.projects.map((p) => (
                  <Link key={p._id} to={`/project/${p.slug}`} className="flex justify-between items-center px-3 py-2 rounded-[7px] border border-[var(--border-default)] text-[13px] hover:bg-[#FAFAF8]"><span className="font-medium text-[var(--ink-primary)]">{p.name}</span><span className="text-[11px] text-[var(--accent-periwinkle-ink)]">Project</span></Link>
                ))}
                {usage.jobs.map((j) => (
                  <Link key={j._id} to={`/jobs/${j._id}`} className="flex justify-between items-center gap-2 px-3 py-2 rounded-[7px] border border-[var(--border-default)] text-[13px] hover:bg-[#FAFAF8]"><span className="truncate font-medium text-[var(--ink-primary)]">{j.company} — {j.title}</span><StatusBadge status={j.status} /></Link>
                ))}
                {usage.opportunities.map((o) => (
                  <Link key={o._id} to={`/opportunities/${o._id}`} className="flex justify-between items-center gap-2 px-3 py-2 rounded-[7px] border border-[var(--border-default)] text-[13px] hover:bg-[#FAFAF8]"><span className="truncate font-medium text-[var(--ink-primary)]">{o.name}</span><StatusBadge status={o.status} /></Link>
                ))}
                {!usage.projects.length && !usage.jobs.length && !usage.opportunities.length && <p className="text-[12.5px] text-[var(--ink-faint)]">Not attached to any records yet.</p>}
              </div>

              <div className="space-y-2 pt-3 border-t border-[var(--border-light)]">
                <div className="nb-label mb-1">Learning Resources</div>
                {(selectedSkill.resources || []).map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-[7px] bg-[var(--bg-surface-alt)] text-[13px]">
                    <a href={r.url || '#'} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-[var(--ink-primary)] font-medium hover:underline truncate">
                      <span className="px-1.5 py-0.5 rounded-[4px] bg-white border border-[var(--border-default)] text-[10px] font-mono text-[var(--ink-secondary)]">{r.type}</span>
                      <span className="truncate">{r.title}</span>
                      {r.url && <IconExternal className="w-3 h-3 text-[var(--ink-faint)] shrink-0" />}
                    </a>
                    <button type="button" onClick={() => updateSkill(selectedSkill._id, { resources: selectedSkill.resources.filter((x) => x.id !== r.id) })} className="text-[var(--ink-faint)] hover:text-[var(--danger-ink)] cursor-pointer"><IconX className="w-3.5 h-3.5" /></button>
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

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Skill" icon={IconToolbox} tone="butter" size="sm">
        <form onSubmit={async (e) => { e.preventDefault(); if (!newName.trim()) return; const c = await addSkill({ name: newName.trim(), category: newCat, proficiency: newProf }); setNewName(''); setAddOpen(false); if (c?._id) setSelectedSkillId(c._id); }} className="space-y-4">
          <div><label className="nb-label">Skill Name</label><input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} className="nb-input" autoFocus required /></div>
          <div><label className="nb-label">Category</label><select value={newCat} onChange={(e) => setNewCat(e.target.value)} className="nb-input">{skillCategories.map((c) => <option key={c} value={c}>{c}</option>)}<option value="General">General</option></select></div>
          <div><label className="nb-label">Proficiency</label><select value={newProf} onChange={(e) => setNewProf(e.target.value)} className="nb-input">{PROFICIENCY_LEVELS.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setAddOpen(false)} className="nb-btn-secondary">Cancel</button><button type="submit" className="nb-btn-butter"><IconPlus className="w-3.5 h-3.5" /> Add Skill</button></div>
        </form>
      </Modal>

      <Modal open={catOpen} onClose={() => setCatOpen(false)} title="Skill Categories" icon={IconToolbox} tone="butter" size="sm">
        <div className="space-y-3">
          <form onSubmit={async (e) => { e.preventDefault(); if (!newCatName.trim()) return; await addSkillCategory(newCatName.trim()); setNewCatName(''); }} className="flex gap-2">
            <input type="text" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="New category..." className="nb-input" />
            <button type="submit" className="nb-btn-butter">Add</button>
          </form>
          <div className="divide-y divide-[var(--border-light)] border border-[var(--border-default)] rounded-[8px] overflow-hidden">{skillCategories.map((c) => (
            <div key={c} className="flex justify-between items-center px-3 py-2 text-[13.5px] bg-white"><span>{c}</span><button type="button" onClick={() => deleteSkillCategory(c)} className="text-[var(--ink-faint)] hover:text-[var(--danger-ink)] cursor-pointer"><IconTrash className="w-3.5 h-3.5" /></button></div>
          ))}</div>
        </div>
      </Modal>
    </div>
  );
}
