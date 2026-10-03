import { Link } from 'react-router';

export default function GraveyardScene({ projects }) {
  if (!projects || projects.length === 0) {
    return <div className="absolute inset-0 flex items-center justify-center font-pixel text-[#737373]">No graves found.</div>;
  }

  // Deterministic stagger positions based on index
  const getGraveStyle = (index) => {
    const patterns = [
      { align: 'self-end', margin: 'mb-8' },
      { align: 'self-center', margin: 'mb-24' },
      { align: 'self-start', margin: 'mt-16' },
      { align: 'self-end', margin: 'mb-4' },
      { align: 'self-center', margin: 'mb-32' },
      { align: 'self-start', margin: 'mt-8' },
      { align: 'self-end', margin: 'mb-16' },
    ];
    return patterns[index % patterns.length];
  };

  const getVisual = (status) => {
    const s = status?.toLowerCase();
    if (s === 'heaven') return '/assets/grave_moss.png';
    if (s === 'limbo' || s === 'building') return '/assets/zombie_hand.png';
    if (s === 'archived') return '/assets/grave_skull.png';
    return '/assets/grave_moss.png';
  };

  return (
    <div className="absolute inset-0 w-full h-full overflow-x-auto overflow-y-hidden flex items-end px-10 gap-16 md:gap-24 pb-12">
      {/* Distant fog layer */}
      <div className="absolute inset-0 bg-gradient-to-t from-transparent to-[#050505] pointer-events-none z-10"></div>
      
      {projects.map((project, index) => {
        const style = getGraveStyle(index);
        const visual = getVisual(project.status);
        const isLimbo = project.status?.toLowerCase() === 'limbo' || project.status?.toLowerCase() === 'building';
        
        return (
          <div key={project._id} className={`relative flex-shrink-0 group ${style.align} ${style.margin} z-20`}>
            
            <Link to={`/project/${project.slug}`} className="block relative w-24 h-32 md:w-28 md:h-36 cursor-pointer hover:-translate-y-1 transition-transform">
              {/* If limbo, stack moss grave + zombie hand */}
              {isLimbo ? (
                <>
                  <img src="/assets/grave_moss.png" alt="Grave" className="absolute inset-0 w-full h-full object-contain opacity-60" />
                  <img src="/assets/zombie_hand.png" alt="Hand" className="absolute inset-0 w-full h-full object-contain" />
                </>
              ) : (
                <img src={visual} alt="Grave" className={`w-full h-full object-contain ${project.status === 'archived' ? 'opacity-50' : 'opacity-90'}`} />
              )}
            </Link>

            {/* Archival Plaque (Hover) */}
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-4 w-56 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
               <div className="bg-[#0f0f0f] border border-[#262626] p-4 font-pixel text-[#a3a3a3] text-[10px] uppercase tracking-widest shadow-2xl">
                 <div className="text-white font-bold mb-1 truncate">{project.name}</div>
                 <div className="mb-3 text-[#737373]">{project.year} • {project.type}</div>
                 <div className="text-[#d4d4d4] mb-3">STATUS: {project.status}</div>
                 {project.technologies && project.technologies.length > 0 && (
                   <div className="truncate text-[#525252] border-t border-[#1a1a1a] pt-2 mt-2">{project.technologies.join(' • ')}</div>
                 )}
                 <div className="mt-3 text-white border-b border-[#262626] inline-block pb-1">INSPECT GRAVE →</div>
               </div>
            </div>

            {/* Mobile simplified label */}
            <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 text-center md:hidden pointer-events-none">
               <div className="text-[10px] font-pixel text-[#737373] uppercase tracking-widest truncate w-24">{project.name}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
