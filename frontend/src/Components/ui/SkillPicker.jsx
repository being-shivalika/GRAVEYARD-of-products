import { useState, useMemo } from 'react';
import { useArchive } from '../../data/archiveStore';
import { PROFICIENCY_LEVELS } from '../../types/constants';
import { IconPlus, IconSearch, IconX, IconCheck } from './Icons';

export default function SkillPicker({
  label,
  selected = [],
  onChange,
  withProgression = false,
  links = [],
  onChangeLinks,
  compact = false,
}) {
  const { skills, skillCategories, addSkill } = useArchive();
  const [search, setSearch] = useState('');
  const [activeCat, setActiveCat] = useState('All');
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState(skillCategories[0] || 'Frontend');
  const [newProf, setNewProf] = useState('Learning');

  const selectedNames = useMemo(() => {
    if (withProgression) return new Set(links.map((l) => l.name.toLowerCase()));
    return new Set(selected.map((s) => s.toLowerCase()));
  }, [withProgression, links, selected]);

  const filteredSkills = useMemo(() => {
    return skills.filter((s) => {
      if (activeCat !== 'All' && s.category !== activeCat) return false;
      if (search && !s.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [skills, activeCat, search]);

  const toggleSkill = (skill) => {
    if (withProgression) {
      const exists = links.some((l) => l.name.toLowerCase() === skill.name.toLowerCase());
      if (exists) onChangeLinks(links.filter((l) => l.name.toLowerCase() !== skill.name.toLowerCase()));
      else onChangeLinks([...links, { skillId: skill._id, name: skill.name, beforeLevel: skill.proficiency || 'Learning', afterLevel: skill.proficiency || 'Practicing' }]);
      return;
    }
    const exists = selected.some((s) => s.toLowerCase() === skill.name.toLowerCase());
    onChange(exists ? selected.filter((s) => s.toLowerCase() !== skill.name.toLowerCase()) : [...selected, skill.name]);
  };

  const handleCreateSkill = async (e) => {
    e?.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const created = await addSkill({ name: trimmed, category: newCat, proficiency: newProf });
    if (created) {
      if (withProgression) {
        if (!links.some((l) => l.name.toLowerCase() === created.name.toLowerCase())) {
          onChangeLinks([...links, { skillId: created._id, name: created.name, beforeLevel: created.proficiency, afterLevel: created.proficiency }]);
        }
      } else if (!selected.some((s) => s.toLowerCase() === created.name.toLowerCase())) {
        onChange([...selected, created.name]);
      }
    }
    setNewName('');
    setAdding(false);
  };

  return (
    <div className="space-y-2.5">
      {label && <label className="nb-label mb-0">{label}</label>}

      {!compact && (
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <IconSearch className="w-3.5 h-3.5 text-[#9a9a92] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter skills..." className="nb-input pl-8 py-1 text-xs" />
          </div>
          <div className="flex gap-1 overflow-x-auto pb-0.5">
            {['All', ...skillCategories].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCat(cat)}
                className={`px-2 py-1 rounded text-[11px] whitespace-nowrap border cursor-pointer ${
                  activeCat === cat ? 'bg-[#1c1c1a] text-white border-[#1c1c1a]' : 'bg-white text-[#66665f] border-[#e4e4de] hover:bg-[#f4f4f1]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {filteredSkills.map((skill) => {
          const isSelected = selectedNames.has(skill.name.toLowerCase());
          return (
            <button
              key={skill._id}
              type="button"
              onClick={() => toggleSkill(skill)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#1c1c1a] border-[#1c1c1a] text-white font-medium'
                  : 'bg-white border-[#deded8] text-[#40403b] hover:border-[#b8b8b0] hover:bg-[#f7f7f4]'
              }`}
            >
              {isSelected && <IconCheck className="w-3 h-3" />}
              <span>{skill.name}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-dashed border-[#c8c8c0] text-xs text-[#66665f] hover:text-[#1c1c1a] hover:border-[#1c1c1a] cursor-pointer"
        >
          <IconPlus className="w-3 h-3" /> Add Skill
        </button>
      </div>

      {adding && (
        <div className="p-3 rounded-md border border-[#e3e3de] bg-[#fafaf8] flex flex-wrap gap-2 items-end animate-fade-in">
          <div className="flex-1 min-w-[140px]">
            <label className="nb-label">Skill Name</label>
            <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') handleCreateSkill(e); }} placeholder="e.g., Rust" className="nb-input py-1 text-xs" autoFocus />
          </div>
          <div className="w-32">
            <label className="nb-label">Category</label>
            <select value={newCat} onChange={(e) => setNewCat(e.target.value)} className="nb-input py-1 text-xs">
              {skillCategories.map((c) => <option key={c} value={c}>{c}</option>)}
              <option value="General">General</option>
            </select>
          </div>
          <div className="w-28">
            <label className="nb-label">Level</label>
            <select value={newProf} onChange={(e) => setNewProf(e.target.value)} className="nb-input py-1 text-xs">
              {PROFICIENCY_LEVELS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <button type="button" onClick={handleCreateSkill} className="nb-btn-primary h-7">Add</button>
          <button type="button" onClick={() => setAdding(false)} className="nb-btn-ghost h-7 px-1.5"><IconX className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {withProgression && links.length > 0 && (
        <div className="border border-[#e8e8e3] rounded-md bg-[#fafaf8] divide-y divide-[#ecece7]">
          <div className="px-3 py-1.5 flex justify-between text-[10px] font-medium uppercase tracking-wider text-[#7c7c74]">
            <span>Skill Progression</span>
            <span>Before → After</span>
          </div>
          {links.map((link) => (
            <div key={link.name} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => onChangeLinks(links.filter((l) => l.name !== link.name))} className="text-[#8a8a82] hover:text-[#9f1239] cursor-pointer">
                  <IconX className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-medium text-[#1c1c1a]">{link.name}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <select value={link.beforeLevel} onChange={(e) => onChangeLinks(links.map((l) => (l.name === link.name ? { ...l, beforeLevel: e.target.value } : l)))} className="nb-select-inline">
                  {PROFICIENCY_LEVELS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                <span className="text-[#8a8a82] text-xs">→</span>
                <select value={link.afterLevel} onChange={(e) => onChangeLinks(links.map((l) => (l.name === link.name ? { ...l, afterLevel: e.target.value } : l)))} className="nb-select-inline bg-[#effaf4] border-[#ccebd9] text-[#1f5c43]">
                  {PROFICIENCY_LEVELS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
