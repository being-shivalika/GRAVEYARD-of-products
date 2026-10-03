import { useState } from 'react';
import { Link } from 'react-router';
import Badge from '../ui/Badge';

export default function Gravestone({ project }) {
  const [isHovered, setIsHovered] = useState(false);

  if (!project) {
    return (
      <div className="w-24 h-32 sm:w-32 sm:h-40 bg-black border border-slate-800 rounded-t-full opacity-50 shadow-inner"></div>
    );
  }

  const getStatusVisuals = () => {
    switch(project.status?.toLowerCase()) {
      case 'heaven': 
        return {
          images: ['/assets/grave_moss.png'],
          glow: 'drop-shadow-[0_0_20px_rgba(234,179,8,0.5)]',
          label: ''
        };
      case 'limbo': 
      case 'building':
        return {
          images: ['/assets/grave_moss.png', '/assets/zombie_hand.png'],
          glow: 'drop-shadow-[0_0_20px_rgba(34,197,94,0.3)]',
          label: ''
        };
      case 'archived': 
        return {
          images: ['/assets/grave_skull.png'],
          glow: 'drop-shadow-[0_0_10px_rgba(255,0,0,0.2)]',
          label: 'DISCONTINUED'
        };
      default: 
        return {
          images: ['/assets/grave_moss.png'],
          glow: 'drop-shadow-[0_0_15px_rgba(255,255,255,0.1)]',
          label: ''
        };
    }
  };

  const visuals = getStatusVisuals();

  return (
    <div className="relative group flex flex-col items-center justify-end" onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)}>
      <Link to={`/project/${project.slug}`} className="block relative">
        <div className={`w-32 h-40 sm:w-40 sm:h-48 flex flex-col items-center justify-end transition-transform duration-300 transform group-hover:-translate-y-2 cursor-pointer ${visuals.glow} relative`}>
          
          {visuals.images.map((src, index) => (
            <img 
              key={index} 
              src={src} 
              alt={project.name} 
              className={`w-full h-full object-contain ${index > 0 ? 'absolute inset-0' : 'relative'}`} 
            />
          ))}
          
          <div className="absolute inset-x-0 bottom-4 flex flex-col items-center justify-center text-center px-2 pointer-events-none">
            <div className="font-stalinist text-[9px] sm:text-[11px] leading-tight uppercase line-clamp-2 text-slate-800 bg-white/70 backdrop-blur-sm px-2 py-1 rounded shadow-sm">
              {project.name}
            </div>
            {visuals.label && (
              <div className="font-sans text-[10px] text-red-700 font-bold uppercase mt-1 px-1 bg-red-100/80 rounded">
                {visuals.label}
              </div>
            )}
          </div>
        </div>
      </Link>
      
      {isHovered && (
        <div className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-4 w-64 bg-black/90 backdrop-blur-xl border border-slate-700 p-4 pointer-events-none rounded-xl shadow-2xl">
          <div className="font-stalinist text-slate-100 text-sm mb-2 truncate">
            {project.name}
          </div>
          
          <div className="flex gap-2 mb-3 flex-wrap">
            <Badge status={project.status}>{project.status}</Badge>
            <Badge status={project.type}>{project.type}</Badge>
          </div>
          
          {project.technologies && project.technologies.length > 0 && (
            <div className="text-xs font-mono text-slate-400 mb-2 truncate">
              {project.technologies.join(' · ')}
            </div>
          )}
          
          <p className="text-sm text-slate-300 font-sans line-clamp-2 mb-3">
            {project.shortDescription || project.description}
          </p>
          
          <div className="text-[10px] font-mono text-slate-500 text-center uppercase tracking-widest mt-2 border-t border-slate-800 pt-2">
            Click to inspect grave
          </div>
        </div>
      )}
    </div>
  );
}
