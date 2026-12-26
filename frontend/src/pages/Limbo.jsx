import { Link } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { normalizeProjectStatus } from '../types/constants';
import StatusBadge from '../Components/ui/StatusBadge';

export default function Limbo() {
  const { projects } = useArchive();
  const limboProjects = projects.filter((p) => {
    const s = normalizeProjectStatus(p.status);
    return s === 'In Development' || s === 'Planning';
  });

  return (
    <div className="max-w-5xl mx-auto px-6 py-12 sm:py-16 space-y-12">
      <header className="text-center border-b border-[#191922] pb-10">
        <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#6b91c4] mb-3">
          Classic Wing · Active & Suspended
        </div>
        <h1 className="text-4xl md:text-6xl font-stalinist text-white/75 mb-4 tracking-wide">
          LIMBO
        </h1>
        <p className="text-base font-light text-[#828296]">
          Work currently alive between conception and completion.
        </p>
      </header>

      {limboProjects.length === 0 ? (
        <div className="text-center font-mono text-xs text-[#6e6e80] uppercase tracking-widest py-12">
          No projects resting in Limbo.
        </div>
      ) : (
        <div className="space-y-8">
          {limboProjects.map((project) => (
            <article
              key={project._id}
              className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start rounded-lg border border-[#1f2430] bg-[#0b0d12] p-6"
            >
              <div className="md:col-span-5 space-y-3">
                <StatusBadge status={normalizeProjectStatus(project.status)} />
                <h2 className="text-2xl font-stalinist text-white">{project.name}</h2>
                <p className="text-sm text-[#a0a4b5] leading-relaxed">{project.shortDescription}</p>
                <Link
                  to={`/project/${project.slug}`}
                  className="inline-block font-mono text-[11px] text-[#89a8d4] uppercase tracking-wider hover:underline"
                >
                  Inspect Record →
                </Link>
              </div>
              <div className="md:col-span-7 p-4 rounded-md border border-[#1c222e] bg-[#080a0e] space-y-3 font-mono text-xs">
                <div>
                  <div className="text-[10px] text-[#5c6578] uppercase">Current Focus / State</div>
                  <div className="text-[#dce4f0] mt-1">{project.limboState || project.currentState || project.docs?.finalOutcome || 'Active iteration'}</div>
                </div>
                {project.docs?.futureResurrection && (
                  <div>
                    <div className="text-[10px] text-[#5c6578] uppercase">Next Milestone / Revival Note</div>
                    <div className="text-[#89a8d4] mt-1">{project.docs.futureResurrection}</div>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
