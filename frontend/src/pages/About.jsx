export default function About() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <h1 className="text-4xl font-bold font-mono text-slate-100 mb-8 tracking-tighter">WHAT IS PROJECT AFTERLIFE?</h1>
      
      <div className="space-y-6 text-slate-300 text-lg leading-relaxed font-sans mb-12">
        <p>
          Project Afterlife is a long-term archive of our club's technical and product work.
        </p>
        <p>
          Hackathons are only the beginning.
        </p>
        <p className="font-mono bg-slate-900 border-l-4 border-purple-500 p-4 text-slate-400">
          Ideas become prototypes.<br/>
          Prototypes become projects.<br/>
          Projects become products.<br/>
          Products reach Heaven.
        </p>
        <p>
          And even projects that stop are preserved here so their work, decisions, and lessons aren't lost.
        </p>
      </div>

      <div className="border-2 border-slate-800 p-8 bg-slate-900/50">
        <h2 className="text-xl font-mono text-slate-200 mb-8 uppercase tracking-widest text-center">The Lifecycle</h2>
        
        <div className="flex flex-col items-center gap-4 font-mono font-bold text-lg">
          <div className="text-green-400">IDEA</div>
          <div className="text-slate-600">↓</div>
          <div className="text-blue-400">PROJECT</div>
          <div className="text-slate-600">↓</div>
          <div className="text-green-500">BUILD</div>
          <div className="text-slate-600">↓</div>
          <div className="text-slate-400">GRAVE</div>
          <div className="text-slate-600">↓</div>
          <div className="flex gap-4">
            <span className="text-blue-500">LIMBO</span>
            <span className="text-slate-500">/</span>
            <span className="text-yellow-500">HEAVEN</span>
          </div>
        </div>
      </div>
    </div>
  );
}
