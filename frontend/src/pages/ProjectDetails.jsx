import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router';
import { fetchProjectBySlug } from '../utils/api';

export default function ProjectDetails() {
  const { slug } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProjectBySlug(slug).then(data => {
      setProject(data);
      setLoading(false);
    }).catch(console.error);
  }, [slug]);

  if (loading) return <div className="min-h-screen bg-[#050505] flex items-center justify-center font-pixel text-[#737373]">Retrieving record...</div>;
  if (!project) return <div className="min-h-screen bg-[#050505] flex items-center justify-center font-pixel text-[#737373]">Record not found.</div>;

  return (
    <div className="min-h-screen bg-[#050505] text-[#d4d4d4] font-sans pb-32">
      
      <div className="max-w-4xl mx-auto px-6 pt-12">
        <Link to="/graveyard" className="inline-block font-pixel text-xs text-[#737373] uppercase tracking-widest hover:text-white border-b border-transparent hover:border-white transition-colors mb-16">
          ← RETURN TO THE ARCHIVE
        </Link>
        
        {/* HEADER */}
        <header className="border-b border-[#1a1a1a] pb-12 mb-16">
          <h1 className="text-4xl md:text-6xl font-stalinist text-white mb-6">{project.name}</h1>
          <div className="font-pixel text-xs md:text-sm text-[#737373] uppercase tracking-[0.2em] flex flex-wrap gap-x-8 gap-y-4">
            <div>YEAR: <span className="text-white">{project.year}</span></div>
            <div>STATUS: <span className="text-white">{project.status}</span></div>
            <div>TYPE: <span className="text-white">{project.type}</span></div>
          </div>
        </header>

        {/* METADATA GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-20 font-pixel text-xs uppercase tracking-widest leading-loose">
          {project.team && project.team.length > 0 && (
            <div>
              <div className="text-[#525252] mb-2 border-b border-[#1a1a1a] pb-2">TEAM</div>
              {project.team.map((m, i) => (
                <div key={i} className="text-[#a3a3a3]">{m.name} <span className="text-[#525252]">— {m.role}</span></div>
              ))}
            </div>
          )}
          {project.technologies && project.technologies.length > 0 && (
            <div>
              <div className="text-[#525252] mb-2 border-b border-[#1a1a1a] pb-2">TECHNOLOGY</div>
              <div className="text-[#a3a3a3]">{project.technologies.join(', ')}</div>
            </div>
          )}
        </div>

        {/* EDITORIAL CONTENT */}
        <div className="space-y-24 max-w-3xl font-sans text-lg md:text-xl text-[#a3a3a3] leading-relaxed">
          
          {/* 01 WHAT WAS IT? */}
          {project.shortDescription && (
            <section>
              <h2 className="font-pixel text-sm text-[#525252] uppercase tracking-[0.2em] mb-6">01 — SUMMARY</h2>
              <p className="text-white text-2xl md:text-3xl leading-snug font-light">{project.shortDescription}</p>
            </section>
          )}

          {/* 02 WHY DID WE BUILD IT? */}
          {project.problem && (
            <section>
              <h2 className="font-pixel text-sm text-[#525252] uppercase tracking-[0.2em] mb-6">02 — CONTEXT & PROBLEM</h2>
              <p>{project.problem}</p>
            </section>
          )}

          {/* 03 WHAT DID WE MAKE? */}
          {project.solution && (
            <section>
              <h2 className="font-pixel text-sm text-[#525252] uppercase tracking-[0.2em] mb-6">03 — THE SOLUTION</h2>
              <p>{project.solution}</p>
              {project.features && project.features.length > 0 && (
                <ul className="mt-6 space-y-2 list-disc pl-5">
                  {project.features.map((f, i) => <li key={i}>{f}</li>)}
                </ul>
              )}
            </section>
          )}

          {/* 04 HOW WAS IT BUILT? */}
          {project.architecture && (
            <section>
              <h2 className="font-pixel text-sm text-[#525252] uppercase tracking-[0.2em] mb-6">04 — ARCHITECTURE</h2>
              <p>{project.architecture}</p>
            </section>
          )}

          {/* 05 TIMELINE (Simplified list) */}
          {project.timeline && project.timeline.length > 0 && (
            <section>
              <h2 className="font-pixel text-sm text-[#525252] uppercase tracking-[0.2em] mb-6">05 — TIMELINE</h2>
              <div className="border-l border-[#1a1a1a] pl-6 space-y-6">
                {project.timeline.map((item, i) => (
                  <div key={i}>
                    <div className="font-pixel text-xs text-[#737373] mb-1">{new Date(item.date).toLocaleDateString()}</div>
                    <div className="text-white font-medium mb-1">{item.title}</div>
                    <div className="text-sm">{item.description}</div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 06 WHAT HAPPENED? (Crucial) */}
          <section className="bg-[#0a0a0a] border border-[#1a1a1a] p-8 md:p-12">
            <h2 className="font-pixel text-sm text-white uppercase tracking-[0.2em] mb-8">06 — WHAT HAPPENED?</h2>
            
            <div className="space-y-8">
              <div>
                <div className="font-pixel text-[10px] text-[#525252] uppercase tracking-widest mb-2">CURRENT STATE</div>
                <div className="text-white">{project.currentState || 'DOCUMENTATION PENDING'}</div>
              </div>
              
              {project.outcome && (
                <div>
                  <div className="font-pixel text-[10px] text-[#525252] uppercase tracking-widest mb-2">OUTCOME</div>
                  <div>{project.outcome}</div>
                </div>
              )}
              
              {project.lessonsLearned && (
                <div>
                  <div className="font-pixel text-[10px] text-[#525252] uppercase tracking-widest mb-2">LESSONS LEARNED</div>
                  <div>{project.lessonsLearned}</div>
                </div>
              )}
            </div>
          </section>

          {/* 07 ARTIFACTS */}
          <section>
            <h2 className="font-pixel text-sm text-[#525252] uppercase tracking-[0.2em] mb-6">07 — ARTIFACTS</h2>
            <div className="flex flex-col space-y-4 font-pixel text-sm tracking-widest">
              {project.liveUrl && <a href={project.liveUrl} className="text-white hover:text-[#a3a3a3] flex justify-between border-b border-[#1a1a1a] pb-2"><span>Live Product</span> <span>→</span></a>}
              {project.githubUrl && <a href={project.githubUrl} className="text-white hover:text-[#a3a3a3] flex justify-between border-b border-[#1a1a1a] pb-2"><span>Source (GitHub)</span> <span>→</span></a>}
              {project.figmaUrl && <a href={project.figmaUrl} className="text-white hover:text-[#a3a3a3] flex justify-between border-b border-[#1a1a1a] pb-2"><span>Design (Figma)</span> <span>→</span></a>}
              {project.demoUrl && <a href={project.demoUrl} className="text-white hover:text-[#a3a3a3] flex justify-between border-b border-[#1a1a1a] pb-2"><span>Demo / Video</span> <span>→</span></a>}
              {project.documentationUrl && <a href={project.documentationUrl} className="text-white hover:text-[#a3a3a3] flex justify-between border-b border-[#1a1a1a] pb-2"><span>Documentation</span> <span>→</span></a>}
              
              {(!project.liveUrl && !project.githubUrl && !project.figmaUrl && !project.demoUrl && !project.documentationUrl) && (
                <div className="text-[#525252]">NO ARTIFACTS ARCHIVED</div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
