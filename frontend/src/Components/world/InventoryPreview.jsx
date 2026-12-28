import { useMemo } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../../data/archiveStore';
import TechIcon from './TechIcon';
import { IconStar } from '../ui/Icons';

const PROF_PCT = {
  Learning: 25,
  Practicing: 50,
  Intermediate: 75,
  Strong: 100,
};

export default function InventoryPreview() {
  const { skills, projects, updateSkill } = useArchive();

  const items = useMemo(() => {
    const activeProjectTechs = new Set();
    projects
      .filter((p) => !['Abandoned', 'Archived', 'Completed'].includes(p.status))
      .forEach((p) => {
        (p.technologies || []).forEach((t) => activeProjectTechs.add(String(t).toLowerCase()));
        (p.skillLinks || []).forEach((l) => activeProjectTechs.add(String(l.name).toLowerCase()));
      });

    return [...skills]
      .filter((s) => s.learningStatus !== 'Discontinued')
      .sort((a, b) => {
        // 1. Pinned first
        if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
        // 2. Recently practiced
        const pd = String(b.lastPracticedAt || '').localeCompare(String(a.lastPracticedAt || ''));
        if (pd !== 0) return pd;
        // 3. Linked to active projects
        const aa = activeProjectTechs.has(a.name.toLowerCase()) ? 1 : 0;
        const bb = activeProjectTechs.has(b.name.toLowerCase()) ? 1 : 0;
        return bb - aa;
      })
      .slice(0, 8);
  }, [skills, projects]);

  return (
    <section className="rounded-[14px] bg-white border border-[var(--border-default)] p-6 sm:p-7 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-[21px] font-semibold tracking-[-0.02em] text-[#242424]">
            YOUR INVENTORY
          </h2>
          <p className="text-[13px] text-[#777777]">Active skills you&apos;re building.</p>
        </div>
        <Link to="/toolbox" className="nb-btn-secondary h-8 min-h-[34px] text-[12.5px]">
          View full inventory →
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-[10px] bg-[#F8F8F6] border border-dashed border-[#D0CEC7] py-7 px-4 text-center">
          <p className="text-[13.5px] text-[#777777]">No active skills yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {items.map((skill) => {
            const pct = PROF_PCT[skill.proficiency] || 25;
            return (
              <div
                key={skill._id}
                className="rounded-[10px] bg-[#F8F8F6] border border-[#E8E7E3] p-3.5 space-y-2.5 hover:border-[#D99543] transition-colors group"
              >
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/toolbox?skill=${encodeURIComponent(skill._id)}`} className="flex items-center gap-2.5 min-w-0">
                    <TechIcon name={skill.name} size="sm" />
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold text-[#242424] truncate group-hover:underline">
                        {skill.name}
                      </div>
                      <div className="text-[11px] text-[#777777] truncate">{skill.category}</div>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => updateSkill(skill._id, { pinned: !skill.pinned })}
                    className={`w-6 h-6 flex items-center justify-center rounded-[5px] cursor-pointer transition-colors ${
                      skill.pinned ? 'text-[#D99543]' : 'text-[#B5B4AE] hover:text-[#242424]'
                    }`}
                    title={skill.pinned ? 'Unpin' : 'Pin'}
                    aria-label={skill.pinned ? 'Unpin skill' : 'Pin skill'}
                  >
                    <IconStar className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#5D5D59]">{skill.proficiency}</span>
                    {skill.pinned && <span className="text-[#7A4A12] font-semibold">Pinned</span>}
                  </div>
                  <div className="h-1.5 rounded-full bg-white border border-[#E8E7E3] overflow-hidden">
                    <div className="h-full rounded-full bg-[#242424]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
