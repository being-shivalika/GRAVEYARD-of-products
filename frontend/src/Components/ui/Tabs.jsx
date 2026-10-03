export default function Tabs({ tabs, activeTab, onChange }) {
  return (
    <div className="flex border-b-2 border-slate-800 font-mono overflow-x-auto">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`px-4 py-2 text-sm uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors ${
            activeTab === tab.id
              ? "border-purple-500 text-purple-400"
              : "border-transparent text-slate-500 hover:text-slate-300 hover:border-slate-700"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
