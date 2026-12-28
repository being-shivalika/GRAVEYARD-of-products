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
                className={`px-2.5 py-1 rounded-[7px] text-[12px] whitespace-nowrap transition-colors duration-200 cursor-pointer border ${
                  activeCat === cat
                    ? 'bg-[#F2E4AE] border-[#DECB86] text-[#252525] font-semibold'
                    : 'bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--ink-secondary)] hover:bg-[#F9F3DE] hover:text-[var(--ink-primary)]'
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
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[7px] text-[12.5px] transition-colors duration-200 cursor-pointer border ${
                isSelected
                  ? 'bg-[#FEF3C7] border-[#F0D58C] text-[#5A3E0A] font-medium'
                  : 'bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--ink-secondary)] hover:bg-[#F8F8F6] hover:border-[#D99543] hover:text-[var(--ink-primary)]'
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
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[7px] border border-dashed border-[#DECB86] bg-[#F9F3DE]/60 text-[12.5px] font-medium text-[#4D401E] hover:bg-[#F2E4AE] hover:text-[#252525] cursor-pointer transition-colors"
          >
            <IconPlus className="w-3 h-3" /> Add Skill
          </button>
      </div>

      {adding && (
        <div className="p-3 rounded-[8px] bg-[var(--bg-surface-alt)] border border-[var(--border-default)] flex flex-wrap gap-2 items-end animate-fade-in">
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
          <button type="button" onClick={handleCreateSkill} className="nb-btn-butter h-9">Add</button>
          <button type="button" onClick={() => setAdding(false)} className="nb-btn-ghost h-9 px-2"><IconX className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {withProgression && links.length > 0 && (
        <div className="rounded-[16px] bg-[#faf9f6] border border-[#ece9e1] divide-y divide-[#ece9e1] overflow-hidden">
          <div className="px-3.5 py-2 flex justify-between text-[11px] font-semibold uppercase tracking-wider text-[#777570]">
            <span>Skill Progression</span>
            <span>Before → After</span>
          </div>
          {links.map((link) => (
            <div key={link.name} className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => onChangeLinks(links.filter((l) => l.name !== link.name))} className="text-[#a09d97] hover:text-[#6b3b45] cursor-pointer">
                  <IconX className="w-3.5 h-3.5" />
                </button>
                <span className="text-[13px] font-medium text-[#252525]">{link.name}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <select value={link.beforeLevel} onChange={(e) => onChangeLinks(links.map((l) => (l.name === link.name ? { ...l, beforeLevel: e.target.value } : l)))} className="nb-select-inline">
                  {PROFICIENCY_LEVELS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                <span className="text-[#a09d97] text-xs">→</span>
                <select value={link.afterLevel} onChange={(e) => onChangeLinks(links.map((l) => (l.name === link.name ? { ...l, afterLevel: e.target.value } : l)))} className="nb-select-inline bg-[#e7efe4] border-transparent text-[#3d5238]">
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
