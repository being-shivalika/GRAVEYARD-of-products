import { Link, useNavigate } from 'react-router';
import { removeAuthToken } from '../../utils/api';

export default function AdminNav() {
  const navigate = useNavigate();

  const handleLogout = () => {
    removeAuthToken();
    navigate('/admin/login');
  };

  return (
    <div className="bg-black border-b border-slate-700 p-4 mb-8 flex flex-col md:flex-row justify-between items-center gap-4 shadow-lg rounded">
      <div className="font-mono text-purple-400 font-bold tracking-widest uppercase">
        PROJECT AFTERLIFE ADMIN
      </div>
      <div className="flex gap-4 font-mono text-sm uppercase">
        <Link to="/admin" className="text-slate-400 hover:text-white transition-colors">Dashboard</Link>
        <Link to="/admin/projects" className="text-slate-400 hover:text-white transition-colors">Projects</Link>
        <Link to="/admin/projects/new" className="text-green-400 hover:text-green-300 transition-colors">+ Add Project</Link>
        <Link to="/admin/ideas" className="text-slate-400 hover:text-white transition-colors">Ideas</Link>
        <button onClick={handleLogout} className="text-red-400 hover:text-red-300 transition-colors uppercase">Log Out</button>
      </div>
    </div>
  );
}
