import { Link } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { normalizeProjectStatus } from '../types/constants';
import { IconExternal } from '../Components/ui/Icons';

export default function Heaven() {
  const { projects } = useArchive();
  const heavenProjects = projects.filter(
    (p) => normalizeProjectStatus(p.status) === 'Completed'
  );

  return (
    <div className="min-h-screen bg-[#f4f1ea] text-[#17171b] font-sans">
      <div className="max-w-4xl mx-auto px-6 py-20">
        <header className="mb-16 text-center">
          <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#8a6d1c] mb-3">
            Classic Wing · Shipped Work
          </div>
          <h1 className="text-4xl md:text-6xl font-stalinist text-[#0b0b0f] mb-6 tracking-wide">
            HEAVEN
          </h1>
          <div className="text-lg font-light text-[#52525b] border-t border-b border-[#dad4c5] py-5">
            Projects that made it out of the archive and reached the living world.
          </div>
        </header>

        {heavenProjects.length === 0 ? (
          <div className="text-center font-mono text-xs text-[#737380] uppercase tracking-widest py-12">
            No completed projects yet. Keep building.
          </div>
        ) : (
          <div className="space-y-14">
            {heavenProjects.map((project) => (
              <article key={project._id} className="border-b border-[#dad4c5] pb-12">
                <h2 className="text-3xl font-stalinist text-[#0b0b0f] mb-3">{project.name}</h2>
                <div className="flex flex-wrap gap-3 font-mono text-[10px] uppercase tracking-widest text-[#6b655a] mb-5">
                  <span>{project.year || '—'}</span>
                  <span>·</span>
                  <span>{project.category || project.type}</span>
                  {(project.skillLinks?.length || project.technologies?.length) > 0 && (
                    <>
                      <span>·</span>
                      <span>
                        {(project.skillLinks?.length ? project.skillLinks.map((s) => s.name) : project.technologies).join(' / ')}
                      </span>
                    </>
                  )}
                </div>
                <p className="text-lg font-light text-[#36363d] leading-relaxed mb-6">
                  {project.shortDescription}
                </p>
                <div className="flex flex-wrap gap-4 items-center font-mono text-xs uppercase tracking-wider">
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#d4af37] text-[#0c0c10] font-semibold hover:bg-[#c39e2b] transition-colors"
                    >
                      Experience Live <IconExternal className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <Link
                    to={`/project/${project.slug}`}
                    className="text-[#52525b] hover:text-[#0b0b0f] border-b border-transparent hover:border-[#0b0b0f] pb-0.5"
                  >
                    Read historical record →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
