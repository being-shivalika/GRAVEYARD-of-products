export default function ProjectTimeline({ timeline }) {
  if (!timeline || timeline.length === 0) return <div className="text-slate-500 font-mono">No timeline data available.</div>;

  return (
    <div className="relative border-l-2 border-slate-700 ml-3 py-2 space-y-8">
      {timeline.map((event, idx) => (
        <div key={idx} className="relative pl-8 group">
          <div className="absolute w-4 h-4 bg-black/60 border-2 border-purple-500 rounded-full -left-[9px] top-1 group-hover:bg-purple-500 transition-colors"></div>
          
          <div className="font-mono text-xs text-purple-400 mb-1 tracking-widest uppercase">
            {event.date}
          </div>
          <div className="font-bold text-slate-200 text-lg mb-2">
            {event.title}
          </div>
          <div className="text-slate-400 text-sm">
            {event.description}
          </div>
        </div>
      ))}
    </div>
  );
}
