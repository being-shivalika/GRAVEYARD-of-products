import { Link } from 'react-router';
import { normalizeProjectStatus } from '../../types/constants';

export default function GraveyardScene({ projects }) {
  if (!projects || projects.length === 0) {
    return (
      <div className="absolute inset-0 flex items-center justify-center font-mono text-xs uppercase tracking-widest text-[#737384]">
        No graves match this query.
      </div>
    );
  }

  const getGraveStyle = (index) => {
    const patterns = [
      { align: 'self-end', margin: 'mb-8' },
      { align: 'self-center', margin: 'mb-20' },
      { align: 'self-start', margin: 'mt-16' },
      { align: 'self-end', margin: 'mb-4' },
      { align: 'self-center', margin: 'mb-28' },
      { align: 'self-start', margin: 'mt-10' },
      { align: 'self-end', margin: 'mb-14' },
    ];
    return patterns[index % patterns.length];
  };

  const getVisualState = (status) => {
    const s = normalizeProjectStatus(status);
    if (s === 'Completed') return { img: '/assets/grave_moss.png', isRising: false, ring: 'drop-shadow-[0_0_16px_rgba(212,175,55,0.28)]', opacity: 'opacity-100' };
    if (s === 'In Development' || s === 'Planning') return { img: '/assets/zombie_hand.png', isRising: true, ring: 'drop-shadow-[0_0_14px_rgba(132,181,159,0.25)]', opacity: 'opacity-100' };
    if (s === 'Abandoned' || s === 'Archived') return { img: '/assets/grave_skull.png', isRising: false, ring: '', opacity: 'opacity-65' };
    return { img: '/assets/grave_moss.png', isRising: false, ring: '', opacity: 'opacity-80' };
  };

  return (
    <div className="absolute inset-0 w-full h-full overflow-x-auto overflow-y-hidden flex items-end px-10 gap-16 md:gap-24 pb-12">
      {/* Subtle drifting fog */}
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0d1412]/70 via-[#070709]/25 to-transparent pointer-events-none z-10 animate-fog-1" />
      <div className="absolute inset-0 bg-gradient-to-t from-transparent to-[#070709]/90 pointer-events-none z-10" />

      {projects.map((project, index) => {
        const style = getGraveStyle(index);
        const visual = getVisualState(project.status);
        const status = normalizeProjectStatus(project.status);

        return (
          <div key={project._id} className={`relative flex-shrink-0 group ${style.align} ${style.margin} z-20`}>
            <Link
              to={`/project/${project.slug}`}
              className={`block relative w-24 h-32 md:w-28 md:h-36 cursor-pointer transition-transform duration-300 group-hover:-translate-y-2 ${visual.ring}`}
            >
              {visual.isRising ? (
                <>
                  <img src="/assets/grave_moss.png" alt="" className="absolute inset-0 w-full h-full object-contain opacity-55" />
                  <img src="/assets/zombie_hand.png" alt={project.name} className="absolute inset-0 w-full h-full object-contain" />
                </>
              ) : (
                <img src={visual.img} alt={project.name} className={`w-full h-full object-contain ${visual.opacity}`} />
              )}
            </Link>

            {/* Always-visible subtle stone label */}
            <div className="mt-2 text-center pointer-events-none w-28 mx-auto">
              <div className="text-[10px] font-mono text-[#c4c4d2] uppercase tracking-wider truncate">
                {project.name}
              </div>
              <div className="text-[9px] font-mono text-[#6a6a7c] uppercase tracking-widest truncate">
                {status}
              </div>
            </div>

            {/* Hover Archival Plaque */}
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50">
              <div className="bg-[#0e0e15] border border-[#2d2d3d] rounded-md p-3.5 shadow-2xl">
                <div className="text-xs font-semibold text-white mb-0.5 truncate">{project.name}</div>
                <div className="text-[10px] font-mono text-[#7c7c90] uppercase tracking-wider mb-2">
                  {project.year || '—'} · {project.category || project.type} · {status}
                </div>
                <p className="text-[11px] text-[#a6a6b8] line-clamp-2 leading-relaxed mb-2">
                  {project.shortDescription}
                </p>
                {(project.skillLinks?.length > 0 || project.technologies?.length > 0) && (
                  <div className="truncate text-[10px] font-mono text-[#84b59f] border-t border-[#1f1f29] pt-2">
                    {(project.skillLinks?.length ? project.skillLinks.map((s) => s.name) : project.technologies).join(' · ')}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
