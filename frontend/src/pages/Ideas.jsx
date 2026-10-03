import { useState, useEffect } from 'react';
import { fetchIdeas } from '../utils/api';

export default function Ideas() {
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchIdeas().then(data => {
      setIdeas(data);
      setLoading(false);
    }).catch(console.error);
  }, []);

  return (
    <div className="min-h-screen bg-[#050505] text-[#d4d4d4] font-sans pb-32">
      <div className="max-w-4xl mx-auto px-6 py-24">
        
        <header className="mb-24 text-center">
          <h1 className="text-4xl md:text-5xl font-stalinist text-white mb-6">THE IDEA CHEST</h1>
          <div className="font-pixel text-xs text-[#737373] uppercase tracking-widest max-w-lg mx-auto">
            Some ideas are waiting to become projects.
          </div>
        </header>

        {loading ? (
          <div className="text-center font-pixel text-[#525252] uppercase tracking-widest">Opening chest...</div>
        ) : (
          <div className="space-y-12">
            {ideas.length === 0 ? (
              <div className="text-center font-pixel text-[#525252] uppercase tracking-widest">
                The chest is empty.
              </div>
            ) : (
              ideas.map((idea) => (
                <div key={idea._id} className="border-b border-[#1a1a1a] pb-12">
                  <h2 className="text-2xl font-stalinist text-white mb-4">{idea.title}</h2>
                  <div className="flex flex-wrap gap-4 font-pixel text-[10px] uppercase tracking-widest text-[#737373] mb-6">
                    {idea.status === 'project' ? (
                      <span className="text-[#facc15]">CONVERTED TO PROJECT</span>
                    ) : (
                      <span className="text-[#60a5fa]">{idea.status || 'UNSORTED IDEA'}</span>
                    )}
                  </div>
                  
                  <div className="text-lg font-light text-[#a3a3a3] leading-relaxed max-w-2xl">
                    {idea.description}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
