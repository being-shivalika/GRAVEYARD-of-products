export default function ProjectProcess({ process }) {
  if (!process || process.length === 0) return <div>No process data.</div>;

  return (
    <div className="py-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center relative">
        {/* Connecting line */}
        <div className="hidden md:block absolute top-6 left-0 right-0 h-1 bg-slate-900 z-0"></div>
        <div className="md:hidden absolute top-0 bottom-0 left-6 w-1 bg-slate-900 z-0"></div>

        {process.map((step, idx) => (
          <div key={idx} className="relative z-10 flex flex-row md:flex-col items-center group mb-6 md:mb-0">
            <div className={`w-12 h-12 rounded-full border-4 flex items-center justify-center font-mono text-xl transition-colors ${
              step.completed 
                ? "bg-slate-900 border-green-500 text-green-400" 
                : "bg-black/60 border-slate-700 text-slate-600"
            }`}>
              {step.completed ? "✓" : "○"}
            </div>
            
            <div className="ml-4 md:ml-0 md:mt-4 text-left md:text-center max-w-[120px]">
              <div className={`font-mono font-bold uppercase ${step.completed ? 'text-slate-200' : 'text-slate-500'}`}>
                {step.stage}
              </div>
              <div className="text-xs text-slate-400 mt-1 opacity-0 md:group-hover:opacity-100 transition-opacity absolute md:static left-16 bg-slate-900 p-2 border border-slate-700 shadow-xl rounded md:bg-transparent md:border-none md:shadow-none md:p-0">
                {step.description}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
