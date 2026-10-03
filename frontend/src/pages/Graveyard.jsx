import { useState, useEffect } from "react";
import { fetchProjects } from "../utils/api";
import GraveyardScene from "../components/graveyard/GraveyardScene";

export default function Graveyard() {
  const [projects, setProjects] = useState([]);
  const [filteredProjects, setFilteredProjects] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProjects()
      .then((data) => {
        setProjects(data);
        setFilteredProjects(data);
        setLoading(false);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (filter === "all") setFilteredProjects(projects);
    else
      setFilteredProjects(
        projects.filter(
          (p) =>
            p.type.toLowerCase() === filter.toLowerCase() ||
            p.status.toLowerCase() === filter.toLowerCase(),
        ),
      );
  }, [filter, projects]);

  const stats = {
    archived: projects.filter((p) => p.status.toLowerCase() === "archived")
      .length,
    building: projects.filter((p) => p.status.toLowerCase() === "building")
      .length,
    limbo: projects.filter((p) => p.status.toLowerCase() === "limbo").length,
    heaven: projects.filter((p) => p.status.toLowerCase() === "heaven").length,
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#e2e8f0] font-sans flex flex-col">
      {/* Header & Archival Stats */}
      <header className="pt-16 px-6 text-center z-10 relative">
        <h1 className="text-4xl md:text-5xl font-stalinist text-white mb-6">
          THE ARCHIVE
        </h1>

        {/* Compact Archival Statement */}
        <div className="font-pixel text-xs md:text-sm text-[#737373] uppercase tracking-[0.2em] max-w-2xl mx-auto mb-12">
          {stats.archived} PROJECTS ARCHIVED • {stats.building} CURRENTLY
          BUILDING • {stats.limbo} IN LIMBO • {stats.heaven} IN HEAVEN
        </div>

        {/* Compact Control Bar */}
        <div className="flex flex-wrap gap-4 justify-center font-pixel text-[10px] sm:text-xs uppercase tracking-widest text-[#a3a3a3]">
          {[
            "all",
            "hackathon",
            "product",
            "experiment",
            "building",
            "archived",
          ].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 border-b-2 transition-colors ${filter === f ? "border-white text-white" : "border-transparent hover:text-white hover:border-[#404040]"}`}
            >
              {f}
            </button>
          ))}
        </div>
      </header>

      {/* The Cemetery Environment */}
      <div className="flex-1 relative w-full mt-25 bg-linear-to-b from-[#050505] to-[#0a0a0a] border-t border-[#1a1a1a]">
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center font-pixel text-[#737373] uppercase tracking-widest">
            Loading records...
          </div>
        ) : (
          <GraveyardScene projects={filteredProjects} />
        )}
      </div>
    </div>
  );
}
