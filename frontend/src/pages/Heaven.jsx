import { useState, useEffect } from 'react';
import { fetchProjects } from '../utils/api';
import { Link } from 'react-router';

export default function Heaven() {
  const [heavenProjects, setHeavenProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProjects({ status: 'heaven' }).then(data => {
      setHeavenProjects(data);
      setLoading(false);
    }).catch(console.error);
  }, []);

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#1a1a1a] font-sans selection:bg-[#facc15] selection:text-[#1a1a1a]">
      
      <div className="max-w-4xl mx-auto px-6 py-32">
        <header className="mb-32 text-center">
          <h1 className="text-5xl md:text-7xl font-stalinist text-[#050505] mb-8 tracking-wide">HEAVEN</h1>
          <div className="text-xl md:text-2xl font-light text-[#525252] tracking-wide border-t border-b border-[#e5e5e5] py-8">
            <p>Projects that made it out of the archive.</p>
          </div>
        </header>

        {loading ? (
          <div className="text-center font-pixel text-[#a3a3a3] uppercase tracking-widest">Ascending...</div>
        ) : (
          <div className="space-y-32">
            {heavenProjects.length === 0 ? (
              <div className="text-center font-pixel text-[#a3a3a3] uppercase tracking-widest border-b border-[#e5e5e5] pb-8">
                No projects found. Keep building.
              </div>
            ) : (
              heavenProjects.map((project) => (
                <article key={project._id} className="border-b border-[#e5e5e5] pb-24">
                  <header className="mb-8">
                    <h2 className="text-4xl md:text-5xl font-stalinist text-[#050505] mb-4">{project.name}</h2>
                    <div className="flex flex-wrap gap-4 font-pixel text-[10px] uppercase tracking-widest text-[#737373]">
                      <span>BUILT: {project.year}</span>
                      {project.team && <span>BY: {project.team.map(t => t.name).join(', ')}</span>}
                      {project.technologies && <span>TECH: {project.technologies.join(' • ')}</span>}
                    </div>
                  </header>

                  <div className="text-xl md:text-2xl font-light text-[#404040] leading-relaxed mb-12">
                    {project.shortDescription}
                  </div>

                  <div className="flex flex-wrap gap-6 items-center font-pixel text-xs tracking-widest uppercase">
                    {project.liveUrl && (
                      <a href={project.liveUrl} className="px-6 py-4 bg-[#facc15] text-[#050505] font-bold hover:bg-[#eab308] transition-colors">
                        EXPERIENCE PRODUCT →
                      </a>
                    )}
                    <Link to={`/project/${project.slug}`} className="text-[#737373] hover:text-[#050505] transition-colors border-b border-transparent hover:border-[#050505] pb-1">
                      Read historical record
                    </Link>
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
