import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { fetchProjects, archiveProject, deleteProject } from '../../utils/api';
import AdminNav from './AdminNav';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';

export default function ProjectList() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadProjects = () => {
    fetchProjects().then(data => {
      setProjects(data);
      setLoading(false);
    });
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleArchive = async (id) => {
    if (confirm('Are you sure you want to archive this project?')) {
      await archiveProject(id);
      loadProjects();
    }
  };

  const handleDelete = async (id) => {
    if (confirm('DELETE PROJECT?\nThis permanently removes the project record.\nThis cannot be undone.')) {
      await deleteProject(id);
      loadProjects();
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <AdminNav />
      
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-mono text-slate-100 uppercase">Manage Projects</h1>
        <Link to="/admin/projects/new">
          <Button variant="success">+ ADD PROJECT</Button>
        </Link>
      </div>

      <div className="bg-black border border-slate-700 shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-sm text-slate-300">
            <thead className="bg-black text-slate-500 uppercase tracking-widest text-xs border-b border-slate-700">
              <tr>
                <th className="px-6 py-4">Project</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4">Year</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="px-6 py-8 text-center text-slate-500">Loading...</td></tr>
              ) : projects.length === 0 ? (
                <tr><td colSpan="5" className="px-6 py-8 text-center text-slate-500">No projects found.</td></tr>
              ) : projects.map(p => (
                <tr key={p._id} className="border-b border-slate-800 hover:bg-slate-800/50">
                  <td className="px-6 py-4 font-bold text-slate-200">{p.name}</td>
                  <td className="px-6 py-4"><Badge status={p.status}>{p.status}</Badge></td>
                  <td className="px-6 py-4 uppercase text-xs">{p.type}</td>
                  <td className="px-6 py-4">{p.year}</td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <Link to={`/admin/projects/${p._id}/edit`} className="text-blue-400 hover:text-blue-300 uppercase text-xs">EDIT</Link>
                    <button onClick={() => handleArchive(p._id)} className="text-yellow-500 hover:text-yellow-400 uppercase text-xs mx-2">ARCHIVE</button>
                    <button onClick={() => handleDelete(p._id)} className="text-red-500 hover:text-red-400 uppercase text-xs font-bold">DELETE</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
