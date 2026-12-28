import { useMemo } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../../data/archiveStore';
import { getStatusStyle } from '../../types/constants';

export default function InventoryPreview() {
  const { skills, projects } = useArchive();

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
        if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
        const pd = String(b.lastPracticedAt || '').localeCompare(String(a.lastPracticedAt || ''));
        if (pd !== 0) return pd;
        const aa = activeProjectTechs.has(a.name.toLowerCase()) ? 1 : 0;
        const bb = activeProjectTechs.has(b.name.toLowerCase()) ? 1 : 0;
        if (bb !== aa) return bb - aa;
        return a.name.localeCompare(b.name);
      });
  }, [skills, projects]);

  return (
    <section className="rounded-[14px] bg-white border border-[var(--border-default)] p-5 sm:p-6 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-[20px] font-semibold tracking-[-0.02em] text-[#242424]">
          YOUR INVENTORY
        </h2>
        <Link to="/toolbox" className="nb-btn-secondary h-8 min-h-[32px] text-[12px]">
          View full inventory →
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-[10px] bg-[#F8F8F6] border border-dashed border-[#D0CEC7] py-5 px-4 text-center">
          <p className="text-[13px] text-[#777777]">No active skills yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
          {items.map((skill) => (
            <Link
              key={skill._id}
              to={`/toolbox?skill=${encodeURIComponent(skill._id)}`}
              className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-[8px] bg-[#F8F8F6] border border-[#E8E7E3] hover:border-[#D99543] hover:bg-[#FFFBEB]/60 transition-colors min-w-0"
            >
              <span className="text-[13px] font-semibold text-[#242424] truncate">
                {skill.name}
              </span>
              <span
                className={`px-2 py-0.5 rounded-[5px] border text-[11px] font-medium whitespace-nowrap shrink-0 ${getStatusStyle(skill.proficiency)}`}
              >
                {skill.proficiency}
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
