import { useState } from 'react';
import { useArchive } from '../data/archiveStore';
import { IconPlus, IconTrash } from '../Components/ui/Icons';

export default function Ideas() {
  const { ideas, addIdea, deleteIdea, confirm, pushToast } = useArchive();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('Exploring feasibility');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      pushToast('Title and description required', 'error');
      return;
    }
    await addIdea({ title: title.trim(), description: description.trim(), status });
    setTitle('');
    setDescription('');
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-12 space-y-10">
      <header className="text-center border-b border-[#191922] pb-8">
        <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#9a86c8] mb-3">
          Classic Wing · Concept Vault
        </div>
        <h1 className="text-4xl md:text-5xl font-stalinist text-white mb-3">
          THE IDEA CHEST
        </h1>
        <p className="text-sm text-[#828296]">Raw sparks waiting for a weekend sprint or graveyard promotion.</p>
      </header>

      <form onSubmit={handleAdd} className="p-5 rounded-lg border border-[#242030] bg-[#0d0c12] space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Idea title..."
            className="archive-input sm:col-span-2"
          />
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="archive-input text-xs font-mono">
            <option>Exploring feasibility</option>
            <option>Ready to prototype</option>
            <option>Someday / Maybe</option>
          </select>
        </div>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What problem does this solve? Why might it be interesting?"
          className="archive-input"
        />
        <div className="flex justify-end">
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#9a86c8] text-[#0c0814] text-xs font-mono uppercase font-semibold hover:bg-[#b09ee0] cursor-pointer">
            <IconPlus className="w-3.5 h-3.5" /> Drop Into Chest
          </button>
        </div>
      </form>

      <div className="space-y-4">
        {ideas.length === 0 ? (
          <p className="text-center font-mono text-xs text-[#6e6e80] py-8">The chest is empty.</p>
        ) : (
          ideas.map((idea) => (
            <div key={idea._id} className="p-5 rounded-lg border border-[#1f1f29] bg-[#0b0b10] flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-white">{idea.title}</h2>
                  <span className="px-2 py-0.5 rounded-full border border-[#322947] bg-[#171324] text-[10px] font-mono uppercase text-[#b8a5e0]">
                    {idea.status}
                  </span>
                </div>
                <p className="text-sm text-[#9e9eb0] leading-relaxed">{idea.description}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const ok = await confirm({
                    title: `Discard "${idea.title}"?`,
                    message: 'Remove this idea from the chest permanently.',
                    confirmLabel: 'Discard',
                  });
                  if (ok) await deleteIdea(idea._id);
                }}
                className="text-[#6a6a7c] hover:text-[#e08b97] cursor-pointer p-1"
              >
                <IconTrash className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
