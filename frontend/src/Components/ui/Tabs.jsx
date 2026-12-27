export default function Tabs({ tabs, activeTab, onChange }) {
  return (
    <div className="flex items-center gap-1 border-b border-[var(--border-default)] overflow-x-auto no-scrollbar">
      {tabs.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`px-3 py-2 text-[13px] whitespace-nowrap border-b-2 -mb-px transition-colors duration-200 cursor-pointer ${
              active
                ? 'border-[#8668B3] text-[var(--ink-primary)] font-semibold bg-[#F0EAF9]/60 rounded-t-[7px]'
                : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface-alt)]/60 rounded-t-[7px]'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
