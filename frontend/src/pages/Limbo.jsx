import { useState, useEffect } from 'react';
import { fetchProjects } from '../utils/api';
import { Link } from 'react-router';

export default function Limbo() {
  const [limboProjects, setLimboProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetchProjects({ status: 'limbo' }),
      fetchProjects({ status: 'building' })
    ]).then(([limboData, buildingData]) => {
      setLimboProjects([...limboData, ...buildingData]);
      setLoading(false);
    }).catch(console.error);
  }, []);

  return (
    <div className="min-h-screen bg-[#050505] text-[#d4d4d4] font-sans">
      
      <div className="max-w-4xl mx-auto px-6 py-32">
        <header className="mb-32 text-center">
          <h1 className="text-5xl md:text-7xl font-stalinist text-white mb-8 tracking-wide opacity-50">LIMBO</h1>
          <div className="text-xl md:text-2xl font-light text-[#737373] tracking-wide border-t border-b border-[#1a1a1a] py-8">
            <p>Why is this project not in Heaven yet?</p>
          </div>
        </header>

        {loading ? (
          <div className="text-center font-pixel text-[#525252] uppercase tracking-widest">Searching the mist...</div>
        ) : (
          <div className="space-y-16">
            {limboProjects.length === 0 ? (
              <div className="text-center font-pixel text-[#525252] uppercase tracking-widest border-b border-[#1a1a1a] pb-8">
                No projects in Limbo.
              </div>
            ) : (
              limboProjects.map((project) => (
                <article key={project._id} className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start border-b border-[#1a1a1a] pb-16">
                  
                  <div className="md:col-span-5">
                    <h2 className="text-2xl md:text-3xl font-stalinist text-white mb-2">{project.name}</h2>
                    <div className="text-lg text-[#a3a3a3] font-light mb-4">{project.shortDescription}</div>
                    <Link to={`/project/${project.slug}`} className="font-pixel text-[10px] text-[#525252] uppercase tracking-widest hover:text-white transition-colors border-b border-[#1a1a1a] pb-1 hover:border-white">
                      Inspect Record →
                    </Link>
                  </div>

                  <div className="md:col-span-7 bg-[#0a0a0a] border border-[#1a1a1a] p-6 space-y-6 font-pixel text-xs uppercase tracking-widest">
                    <div>
                      <div className="text-[#525252] mb-1">CURRENT STATE</div>
                      <div className="text-[#d4d4d4]">{project.status === 'building' ? 'Building' : (project.limboState || 'Limbo')}</div>
                    </div>
                    <div>
                      <div className="text-[#525252] mb-1">LAST COMPLETED STAGE</div>
                      <div className="text-[#d4d4d4]">
                        {project.process && project.process.length > 0 ? project.process[project.process.length - 1].stage : 'Unknown'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#525252] mb-1">WAITING FOR / FOCUS</div>
                      <div className="text-[#60a5fa] font-bold text-sm">
                        {project.currentState || 'Completion'}
                      </div>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
