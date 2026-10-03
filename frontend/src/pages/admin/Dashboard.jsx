import { useState, useEffect } from 'react';
import { fetchProjects, fetchIdeas } from '../../utils/api';
import AdminNav from './AdminNav';

export default function Dashboard() {
  const [stats, setStats] = useState({ total: 0, building: 0, limbo: 0, heaven: 0, archived: 0, ideas: 0 });
  
  useEffect(() => {
    Promise.all([fetchProjects(), fetchIdeas()]).then(([projects, ideas]) => {
      setStats({
        total: projects.length,
        building: projects.filter(p => p.status.toLowerCase() === 'building').length,
        limbo: projects.filter(p => p.status.toLowerCase() === 'limbo').length,
        heaven: projects.filter(p => p.status.toLowerCase() === 'heaven').length,
        archived: projects.filter(p => p.status.toLowerCase() === 'archived').length,
        ideas: ideas.length
      });
    });
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <AdminNav />
      
      <h1 className="text-3xl font-mono text-slate-100 mb-8 uppercase">Dashboard</h1>
      
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-black border border-slate-700 p-6 text-center shadow">
          <div className="text-3xl text-slate-100 font-mono mb-2">{stats.total}</div>
          <div className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Total Projects</div>
        </div>
        <div className="bg-black border border-green-900/50 p-6 text-center shadow">
          <div className="text-3xl text-green-400 font-mono mb-2">{stats.building}</div>
          <div className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Building</div>
        </div>
        <div className="bg-black border border-blue-900/50 p-6 text-center shadow">
          <div className="text-3xl text-blue-400 font-mono mb-2">{stats.limbo}</div>
          <div className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Limbo</div>
        </div>
        <div className="bg-black border border-yellow-900/50 p-6 text-center shadow">
          <div className="text-3xl text-yellow-400 font-mono mb-2">{stats.heaven}</div>
          <div className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Heaven</div>
        </div>
        <div className="bg-black border border-slate-700 p-6 text-center shadow">
          <div className="text-3xl text-slate-400 font-mono mb-2">{stats.archived}</div>
          <div className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Archived</div>
        </div>
        <div className="bg-black border border-purple-900/50 p-6 text-center shadow">
          <div className="text-3xl text-purple-400 font-mono mb-2">{stats.ideas}</div>
          <div className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Ideas</div>
        </div>
      </div>
    </div>
  );
}
