import { useState, useEffect } from "react";
import { Link } from "react-router";
import { fetchProjects } from "../utils/api";
import GraveyardScene from "../components/graveyard/GraveyardScene";

export default function Home() {
  const [recentProjects, setRecentProjects] = useState([]);

  useEffect(() => {
    fetchProjects().then((projects) => {
      setRecentProjects(projects.slice(0, 6)); // 6 projects for preview
    });
  }, []);

  return (
    <div className="bg-[#050505] text-[#e2e8f0] font-sans">
      {/* HERO SECTION */}
      <section className="relative min-h-[80vh] flex flex-col items-center justify-center px-6 py-24 overflow-hidden">
        {/* Background Layer with Hero.png */}
        <div
          className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/Hero.png')" }}
        ></div>

        {/* Dark Atmospheric Overlay */}
        <div className="absolute inset-0 z-0 bg-[#050505]/50"></div>
        <div className="absolute inset-0 z-0 bg-gradient-to-t from-[#050505] via-transparent to-[#050505]/20"></div>

        <div className="relative z-10 max-w-3xl mx-auto text-center flex flex-col items-center">
          <h1 className="text-4xl md:text-6xl font-stalinist text-white mb-10 tracking-wide">
            PROJECT AFTERLIFE
          </h1>

          <div className="text-2xl md:text-4xl font-light text-[#a3a3a3] tracking-wide mb-16 leading-relaxed">
            <p>Everything we build</p>
            <p>leaves a trace.</p>
          </div>

          <div className="text-sm md:text-base text-[#737373] mb-16 max-w-lg mx-auto">
            A living archive of our ideas, experiments, projects, and products.
          </div>

          <div className="flex flex-col sm:flex-row gap-6 justify-center w-full sm:w-auto">
            <Link
              to="/graveyard"
              className="px-8 py-4 bg-white text-[#050505] text-xs uppercase tracking-[0.2em] font-bold hover:bg-[#e2e8f0] transition-colors"
            >
              ENTER THE GRAVEYARD
            </Link>
            <Link
              to="/heaven"
              className="px-8 py-4 border border-[#404040] text-[#a3a3a3] text-xs uppercase tracking-[0.2em] font-bold hover:bg-[#1a1a1a] hover:text-white transition-colors"
            >
              SEE WHAT MADE IT TO HEAVEN
            </Link>
          </div>
        </div>
      </section>

      {/* EXPLAIN THE CONCEPT */}
      <section className="py-32 px-6 bg-[#050505] border-t border-[#1a1a1a]">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-sm font-pixel uppercase tracking-[0.3em] text-[#737373] mb-12">
            The Archive Structure
          </h2>

          <div className="text-xl md:text-2xl text-[#d4d4d4] font-light leading-relaxed max-w-2xl mx-auto mb-20 space-y-4">
            <p className="font-medium text-white">
              EVERY PROJECT GETS A GRAVE.
            </p>
            <p>Not because it is dead.</p>
            <p>Because it deserves a record.</p>
            <p className="text-[#a3a3a3]">
              Ideas become projects. Projects leave a history. Some wait in
              Limbo. Some make it to Heaven.
            </p>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 font-pixel text-xs md:text-sm tracking-[0.2em] text-[#737373]">
            <span className="px-4 py-2 border border-[#262626]">IDEA</span>
            <span className="hidden md:inline">→</span>
            <span className="inline md:hidden">↓</span>
            <span className="px-4 py-2 border border-[#262626]">BUILD</span>
            <span className="hidden md:inline">→</span>
            <span className="inline md:hidden">↓</span>
            <span className="px-4 py-2 border border-[#525252] text-[#d4d4d4]">
              GRAVE
            </span>
            <span className="hidden md:inline">→</span>
            <span className="inline md:hidden">↓</span>
            <div className="flex flex-col gap-2">
              <span className="px-4 py-2 border border-[#262626]">
                LIMBO / HEAVEN
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* THE GRAVEYARD PREVIEW */}
      <section className="py-32 px-6 border-t border-[#1a1a1a] bg-gradient-to-b from-[#050505] to-[#0a0a0a]">
        <div className="max-w-5xl mx-auto">
          <header className="text-center mb-16">
            <h2 className="text-2xl md:text-3xl font-stalinist text-white mb-4">
              THE GRAVEYARD
            </h2>
            <p className="font-pixel text-[#737373] uppercase tracking-[0.2em]">
              Projects have a record here
            </p>
          </header>

          <div className="h-[400px] md:h-[500px] border-b border-[#1a1a1a] mb-16 relative overflow-hidden bg-[#070707]">
            <GraveyardScene projects={recentProjects} />
          </div>

          <div className="text-center">
            <Link
              to="/graveyard"
              className="inline-block border-b border-[#404040] pb-1 text-sm text-[#a3a3a3] uppercase tracking-[0.2em] hover:text-white hover:border-white transition-colors"
            >
              ENTER THE GROUNDS →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
