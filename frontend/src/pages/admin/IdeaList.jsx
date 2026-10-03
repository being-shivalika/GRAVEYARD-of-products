import { useState, useEffect } from 'react';
import { fetchIdeas } from '../../utils/api';
import AdminNav from './AdminNav';

export default function IdeaList() {
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchIdeas().then(data => {
      setIdeas(data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <AdminNav />
      
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-mono text-slate-100 uppercase">Manage Ideas</h1>
      </div>

      <div className="bg-black border border-slate-700 shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-sm text-slate-300">
            <thead className="bg-black text-slate-500 uppercase tracking-widest text-xs border-b border-slate-700">
              <tr>
                <th className="px-6 py-4">Idea Title</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Target Users</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="4" className="px-6 py-8 text-center text-slate-500">Loading...</td></tr>
              ) : ideas.length === 0 ? (
                <tr><td colSpan="4" className="px-6 py-8 text-center text-slate-500">No ideas found.</td></tr>
              ) : ideas.map(idea => (
                <tr key={idea._id} className="border-b border-slate-800 hover:bg-slate-800/50">
                  <td className="px-6 py-4 font-bold text-slate-200">{idea.title}</td>
                  <td className="px-6 py-4">{idea.status}</td>
                  <td className="px-6 py-4">{idea.targetUsers?.join(', ')}</td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <span className="text-slate-500 text-xs italic">Read Only MVP</span>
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
