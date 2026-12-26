import { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { PROFICIENCY_LEVELS, RESOURCE_TYPES, isValidUrl, ensureUrlProtocol, makeClientId } from '../types/constants';
import StatusBadge from '../Components/ui/StatusBadge';
import Modal from '../Components/ui/Modal';
import EmptyState from '../Components/ui/EmptyState';
import { IconPlus, IconSearch, IconToolbox, IconTrash, IconExternal, IconX } from '../Components/ui/Icons';

export default function SkillToolbox() {
  const { skills, skillCategories, projects, jobs, opportunities, addSkill, updateSkill, deleteSkill, addSkillCategory, deleteSkillCategory, confirm, pushToast } = useArchive();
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
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#1c1c1a] tracking-tight flex items-center gap-2"><IconToolbox className="w-4 h-4 text-[#52524c]" /> Skills <span className="font-mono text-xs font-normal text-[#84847c]">{skills.length}</span></h1>
          <p className="text-xs text-[#787870]">Reusable skill tags linked across projects, jobs, opportunities, and learning notes</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setCatOpen(true)} className="nb-btn-secondary">Categories</button>
          <button type="button" onClick={() => setAddOpen(true)} className="nb-btn-primary"><IconPlus className="w-3.5 h-3.5" /> Add Skill</button>
        </div>
      </header>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <IconSearch className="w-3.5 h-3.5 text-[#9a9a92] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search skills..." className="nb-input pl-8 h-8" />
        </div>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="nb-input w-auto h-8 text-xs"><option value="All">Category: All</option>{skillCategories.map((c) => <option key={c} value={c}>{c}</option>)}</select>
        <select value={profFilter} onChange={(e) => setProfFilter(e.target.value)} className="nb-input w-auto h-8 text-xs"><option value="All">Level: All</option>{PROFICIENCY_LEVELS.map((p) => <option key={p} value={p}>{p}</option>)}</select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-3">
          {grouped.length === 0 ? (
            <EmptyState icon={<IconToolbox className="w-8 h-8" />} title="No skills found" message="Add skills dynamically to track proficiency and resources." actionLabel="Add Skill" onAction={() => setAddOpen(true)} />
          ) : grouped.map(([cat, items]) => (
            <div key={cat} className="p-4 rounded-lg border border-[#e8e8e3] bg-white space-y-2.5">
              <div className="flex justify-between text-[11px] font-medium uppercase tracking-wider text-[#787870]"><span>{cat}</span><span className="font-mono">{items.length}</span></div>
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
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs cursor-pointer transition-colors ${
                        active ? 'bg-[#1c1c1a] border-[#1c1c1a] text-white font-medium' : 'bg-[#fafaf8] border-[#e2e2dc] text-[#2c2c28] hover:border-[#b8b8b0]'
                      }`}
                    >
                      <span>{skill.name}</span>
                      {refs > 0 && <span className={`font-mono text-[10px] ${active ? 'opacity-70' : 'text-[#8c8c84]'}`}>{refs}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-6">
          {!selectedSkill ? (
            <div className="p-8 rounded-lg border border-dashed border-[#deded8] bg-[#fafaf8] text-center text-xs text-[#7c7c74]">
              Select a skill pill to edit proficiency, inspect usage across your workspace, and attach resources.
            </div>
          ) : (
            <div className="p-5 rounded-lg border border-[#e8e8e3] bg-white space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[11px] text-[#787870]">{selectedSkill.category}</div>
                  <h2 className="text-lg font-semibold text-[#1c1c1a]">{selectedSkill.name}</h2>
                </div>
                <div className="flex gap-1">
                  <button type="button" onClick={async () => { if (await confirm({ title: `Delete "${selectedSkill.name}"?`, message: 'Remove skill and its resources.', confirmLabel: 'Delete' })) { await deleteSkill(selectedSkill._id); setSelectedSkillId(null); } }} className="nb-btn-ghost h-7 px-1.5 text-[#9f2d3f]"><IconTrash className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => setSelectedSkillId(null)} className="nb-btn-ghost h-7 px-1.5"><IconX className="w-4 h-4" /></button>
                </div>
              </div>

              <div>
                <div className="nb-label">Proficiency</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {PROFICIENCY_LEVELS.map((lvl) => (
                    <button key={lvl} type="button" onClick={() => { updateSkill(selectedSkill._id, { proficiency: lvl }); pushToast(`${selectedSkill.name} → ${lvl}`, 'success'); }} className={`px-2 py-1.5 rounded border text-[11px] cursor-pointer ${selectedSkill.proficiency === lvl ? 'bg-[#1c1c1a] border-[#1c1c1a] text-white font-medium' : 'bg-white border-[#e4e4de] text-[#5c5c56] hover:bg-[#f7f7f4]'}`}>{lvl}</button>
                  ))}
                </div>
              </div>

              <div>
                <label className="nb-label">Notes</label>
                <textarea rows={2} value={selectedSkill.notes || ''} onChange={(e) => updateSkill(selectedSkill._id, { notes: e.target.value })} className="nb-input text-xs" />
              </div>

              <div className="space-y-2 pt-2 border-t border-[#f0f0ec]">
                <div className="nb-label">Where Used</div>
                {usage.projects.map((p) => (
                  <Link key={p._id} to={`/project/${p.slug}`} className="flex justify-between px-2.5 py-1.5 rounded border border-[#ecece7] bg-[#fafaf8] text-xs hover:border-[#c6c6be]"><span className="font-medium text-[#1c1c1a]">{p.name}</span><span className="text-[#787870]">Project</span></Link>
                ))}
                {usage.jobs.map((j) => (
                  <Link key={j._id} to={`/jobs/${j._id}`} className="flex justify-between items-center px-2.5 py-1.5 rounded border border-[#ecece7] bg-[#fafaf8] text-xs hover:border-[#c6c6be]"><span className="truncate text-[#1c1c1a]">{j.company} — {j.title}</span><StatusBadge status={j.status} /></Link>
                ))}
                {usage.opportunities.map((o) => (
                  <Link key={o._id} to={`/opportunities/${o._id}`} className="flex justify-between items-center px-2.5 py-1.5 rounded border border-[#ecece7] bg-[#fafaf8] text-xs hover:border-[#c6c6be]"><span className="truncate text-[#1c1c1a]">{o.name}</span><StatusBadge status={o.status} /></Link>
                ))}
                {!usage.projects.length && !usage.jobs.length && !usage.opportunities.length && <p className="text-xs text-[#8c8c84]">Not attached to any records yet.</p>}
              </div>

              <div className="space-y-2 pt-2 border-t border-[#f0f0ec]">
                <div className="nb-label">Learning Resources</div>
                {(selectedSkill.resources || []).map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border border-[#ecece7] text-xs">
                    <a href={r.url || '#'} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-[#2563eb] hover:underline truncate">
                      <span className="px-1.5 py-0.5 rounded bg-[#f4f4f1] text-[10px] font-mono text-[#5c5c56]">{r.type}</span>
                      <span className="truncate">{r.title}</span>
                      {r.url && <IconExternal className="w-3 h-3 shrink-0" />}
                    </a>
                    <button type="button" onClick={() => updateSkill(selectedSkill._id, { resources: selectedSkill.resources.filter((x) => x.id !== r.id) })} className="text-[#96968e] hover:text-[#9f2d3f] cursor-pointer"><IconX className="w-3 h-3" /></button>
                  </div>
                ))}
                <form onSubmit={handleAddResource} className="space-y-1.5">
                  <div className="flex gap-1.5">
                    <input type="text" value={resTitle} onChange={(e) => setResTitle(e.target.value)} placeholder="Title..." className="nb-input h-8 text-xs flex-1" />
                    <select value={resType} onChange={(e) => setResType(e.target.value)} className="nb-input h-8 text-xs w-24">{RESOURCE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select>
                  </div>
                  <div className="flex gap-1.5">
                    <input type="text" value={resUrl} onChange={(e) => setResUrl(e.target.value)} placeholder="https://..." className="nb-input h-8 text-xs flex-1" />
                    <button type="submit" className="nb-btn-secondary h-8">Add</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Skill" size="sm">
        <form onSubmit={async (e) => { e.preventDefault(); if (!newName.trim()) return; const c = await addSkill({ name: newName.trim(), category: newCat, proficiency: newProf }); setNewName(''); setAddOpen(false); if (c?._id) setSelectedSkillId(c._id); }} className="space-y-3">
          <div><label className="nb-label">Skill Name</label><input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} className="nb-input" autoFocus required /></div>
          <div><label className="nb-label">Category</label><select value={newCat} onChange={(e) => setNewCat(e.target.value)} className="nb-input">{skillCategories.map((c) => <option key={c} value={c}>{c}</option>)}<option value="General">General</option></select></div>
          <div><label className="nb-label">Proficiency</label><select value={newProf} onChange={(e) => setNewProf(e.target.value)} className="nb-input">{PROFICIENCY_LEVELS.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setAddOpen(false)} className="nb-btn-ghost">Cancel</button><button type="submit" className="nb-btn-primary">Add</button></div>
        </form>
      </Modal>

      <Modal open={catOpen} onClose={() => setCatOpen(false)} title="Skill Categories" size="sm">
        <div className="space-y-3">
          <form onSubmit={async (e) => { e.preventDefault(); if (!newCatName.trim()) return; await addSkillCategory(newCatName.trim()); setNewCatName(''); }} className="flex gap-2">
            <input type="text" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="New category..." className="nb-input h-8 text-xs" />
            <button type="submit" className="nb-btn-primary h-8">Add</button>
          </form>
          <div className="space-y-1">{skillCategories.map((c) => (
            <div key={c} className="flex justify-between items-center px-3 py-1.5 rounded border border-[#ecece7] text-xs"><span>{c}</span><button type="button" onClick={() => deleteSkillCategory(c)} className="text-[#96968e] hover:text-[#9f2d3f] cursor-pointer"><IconTrash className="w-3.5 h-3.5" /></button></div>
          ))}</div>
        </div>
      </Modal>
    </div>
  );
}
