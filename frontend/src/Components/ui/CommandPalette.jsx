import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router';
import { useArchive } from '../../data/archiveStore';
import {
  IconSearch,
  IconEye,
  IconGrave,
  IconBuilding,
  IconVampire,
  IconLantern,
  IconToolbox,
  IconBook,
  IconLayers,
  IconArchiveBox,
  IconSettings,
  IconPlus,
} from './Icons';

export default function CommandPalette() {
  const {
    commandOpen,
    setCommandOpen,
    openQuickAdd,
    companies,
    projects,
    jobs,
    opportunities,
    skills,
    learningLogs,
  } = useArchive();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (commandOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [commandOpen]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const nav = [
      { id: 'n-over', group: 'Navigate', label: 'Overview', hint: 'Workspace', icon: IconEye, run: () => navigate('/') },
      { id: 'n-proj', group: 'Navigate', label: 'Projects', hint: 'Workspace', icon: IconGrave, run: () => navigate('/projects') },
      { id: 'n-comp', group: 'Navigate', label: 'Companies', hint: 'Career Radar', icon: IconBuilding, run: () => navigate('/companies') },
      { id: 'n-jobs', group: 'Navigate', label: 'Job Applications', hint: 'Career Radar', icon: IconVampire, run: () => navigate('/jobs') },
      { id: 'n-opp', group: 'Navigate', label: 'Opportunities', hint: 'Workspace', icon: IconLantern, run: () => navigate('/opportunities') },
      { id: 'n-skill', group: 'Navigate', label: 'Skills', hint: 'Development', icon: IconToolbox, run: () => navigate('/toolbox') },
      { id: 'n-learn', group: 'Navigate', label: 'Learning Log', hint: 'Development', icon: IconBook, run: () => navigate('/learning') },
      { id: 'n-all', group: 'Navigate', label: 'All Records', hint: 'Management', icon: IconLayers, run: () => navigate('/records') },
      { id: 'n-arch', group: 'Navigate', label: 'Archive', hint: 'Management', icon: IconArchiveBox, run: () => navigate('/archive') },
      { id: 'n-set', group: 'Navigate', label: 'Settings', hint: 'Account', icon: IconSettings, run: () => navigate('/settings') },
    ];
    const actions = [
      { id: 'a-comp', group: 'Quick Create', label: 'New Company', hint: 'Create', icon: IconPlus, run: () => openQuickAdd('company') },
      { id: 'a-job', group: 'Quick Create', label: 'New Job Application', hint: 'Create', icon: IconPlus, run: () => openQuickAdd('job') },
      { id: 'a-proj', group: 'Quick Create', label: 'New Project', hint: 'Create', icon: IconPlus, run: () => openQuickAdd('project') },
      { id: 'a-opp', group: 'Quick Create', label: 'New Opportunity', hint: 'Create', icon: IconPlus, run: () => openQuickAdd('opportunity') },
      { id: 'a-learn', group: 'Quick Create', label: 'New Learning Record', hint: 'Create', icon: IconPlus, run: () => openQuickAdd('learning') },
      { id: 'a-skill', group: 'Quick Create', label: 'New Skill', hint: 'Create', icon: IconPlus, run: () => openQuickAdd('skill') },
    ];
    const records = [
      ...companies.map((c) => ({ id: `c-${c._id}`, group: 'Companies', label: c.name, hint: c.industry || 'Company', icon: IconBuilding, run: () => navigate(`/companies/${c._id}`) })),
      ...jobs.map((j) => ({ id: `j-${j._id}`, group: 'Applications', label: `${j.company} — ${j.title}`, hint: j.status, icon: IconVampire, run: () => navigate(`/jobs/${j._id}`) })),
      ...projects.map((p) => ({ id: `p-${p._id}`, group: 'Projects', label: p.name, hint: p.status, icon: IconGrave, run: () => navigate(`/project/${p.slug}`) })),
      ...opportunities.map((o) => ({ id: `o-${o._id}`, group: 'Opportunities', label: o.name, hint: o.status, icon: IconLantern, run: () => navigate(`/opportunities/${o._id}`) })),
      ...skills.map((s) => ({ id: `s-${s._id}`, group: 'Skills', label: s.name, hint: s.proficiency, icon: IconToolbox, run: () => navigate(`/toolbox?skill=${encodeURIComponent(s._id)}`) })),
      ...learningLogs.map((l) => ({ id: `l-${l._id}`, group: 'Learning Log', label: l.title, hint: l.type, icon: IconBook, run: () => navigate('/learning') })),
    ];

    const match = (x) => !q || x.label.toLowerCase().includes(q) || x.hint.toLowerCase().includes(q) || x.group.toLowerCase().includes(q);
    return [...(q ? records.filter(match).slice(0, 12) : records.slice(0, 5)), ...actions.filter(match), ...nav.filter(match)];
  }, [query, companies, projects, jobs, opportunities, skills, learningLogs, navigate, openQuickAdd]);

  const execute = (item) => { setCommandOpen(false); item.run(); };

  useEffect(() => {
    if (!commandOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setCommandOpen(false);
      else if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIndex((i) => Math.min(i + 1, items.length - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIndex((i) => Math.max(i - 1, 0)); }
      else if (e.key === 'Enter' && items[selectedIndex]) { e.preventDefault(); execute(items[selectedIndex]); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!commandOpen) return null;

  const groups = [];
  items.forEach((item, idx) => {
    let g = groups.find((x) => x.name === item.group);
    if (!g) { g = { name: item.group, items: [] }; groups.push(g); }
    g.items.push({ ...item, flatIndex: idx });
  });

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center pt-[12vh] px-4 bg-black/25 backdrop-blur-[1px] animate-fade-in" onMouseDown={(e) => { if (e.target === e.currentTarget) setCommandOpen(false); }}>
      <div className="w-full max-w-lg rounded-lg border border-[#e0e0da] bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2.5 px-3.5 h-11 border-b border-[#ecece7]">
          <IconSearch className="w-4 h-4 text-[#8c8c84]" />
          <input ref={inputRef} type="text" value={query} onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }} placeholder="Search companies, roles, projects, skills..." className="flex-1 bg-transparent text-sm text-[#1c1c1a] placeholder-[#9c9c94] focus:outline-none" />
          <kbd className="px-1.5 py-0.5 rounded border border-[#e4e4de] bg-[#f7f7f4] font-mono text-[10px] text-[#7c7c74]">ESC</kbd>
        </div>
        <div className="max-h-[55vh] overflow-y-auto py-1.5">
          {groups.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#8a8a82]">No matching records.</div>
          ) : groups.map((g) => (
            <div key={g.name} className="mb-1.5 last:mb-0">
              <div className="px-3.5 py-1 text-[10px] font-medium uppercase tracking-wider text-[#919189]">{g.name}</div>
              {g.items.map((item) => {
                const Icon = item.icon;
                const active = item.flatIndex === selectedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setSelectedIndex(item.flatIndex)}
                    onClick={() => execute(item)}
                    className={`w-full px-3.5 py-1.5 flex items-center justify-between gap-3 text-left text-[13px] cursor-pointer ${active ? 'bg-[#f4f4f1] text-[#1c1c1a]' : 'text-[#44443f]'}`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-3.5 h-3.5 text-[#787870] shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="font-mono text-[10px] text-[#8c8c84] shrink-0">{item.hint}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
