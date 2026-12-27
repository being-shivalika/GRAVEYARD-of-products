export function StatusDistributionBar({ items = [] }) {
  const total = items.reduce((sum, i) => sum + i.count, 0) || 1;
  return (
    <div className="space-y-3">
      <div className="h-2.5 w-full rounded-full bg-[#f1efe9] overflow-hidden flex gap-[2px]">
        {items.filter((i) => i.count > 0).map((item) => (
          <div
            key={item.label}
            title={`${item.label}: ${item.count}`}
            style={{ width: `${(item.count / total) * 100}%`, backgroundColor: item.color }}
            className="h-full first:rounded-l-full last:rounded-r-full"
          />
        ))}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2">
        {items.map((item) => (
          <div key={item.label} className="flex items-center justify-between text-[12.5px]">
            <span className="flex items-center gap-1.5 text-[#777570] truncate">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
              {item.label}
            </span>
            <span className="font-mono text-[#252525] tabular-nums">{item.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PipelineBars({ stages = [] }) {
  const max = Math.max(...stages.map((s) => s.count), 1);
  return (
    <div className="space-y-2.5">
      {stages.map((stage) => (
        <div key={stage.label} className="grid grid-cols-12 items-center gap-2 text-xs">
          <div className="col-span-4 text-[#777570] truncate text-[12px]">{stage.label}</div>
          <div className="col-span-7 h-3 bg-[#f1efe9] rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${stage.count > 0 ? Math.max((stage.count / max) * 100, 8) : 0}%`,
                backgroundColor: stage.color || '#8f74b8',
              }}
            />
          </div>
          <div className="col-span-1 text-right font-mono text-[11px] text-[#252525] tabular-nums">{stage.count}</div>
        </div>
      ))}
    </div>
  );
}

export function SkillRankBars({ items = [], accent = '#73996b', gapHighlight = false, emptyText = 'No data yet.' }) {
  if (!items.length) return <p className="text-[13px] text-[#a09d97] py-4 text-center">{emptyText}</p>;
  const max = Math.max(...items.map((i) => i.count), 1);

  return (
    <div className="space-y-2.5">
      {items.map((item) => {
        const barColor = gapHighlight && item.isMissing ? '#b57380' : accent;
        return (
          <div key={item.name} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-[13px]">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-[#252525] font-medium truncate">{item.name}</span>
                {gapHighlight && item.isMissing && (
                  <span className="px-2 py-0.5 rounded-full bg-[#f2e4e7] text-[10px] font-medium text-[#6b3b45]">
                    Gap
                  </span>
                )}
              </div>
              <span className="font-mono text-[11px] text-[#777570] shrink-0">{item.meta || item.count}</span>
            </div>
            <div className="h-2 w-full bg-[#f1efe9] rounded-full overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${(item.count / max) * 100}%`, backgroundColor: barColor }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SkillGrowthChart({ points = [] }) {
  if (points.length < 2) {
    return <div className="py-8 text-center text-[13px] text-[#a09d97]">Add skills with before/after levels to 2+ projects to plot growth.</div>;
  }
  const width = 480;
  const height = 135;
  const padX = 24;
  const padY = 16;
  const maxVal = Math.max(...points.map((p) => p.value), 1);
  const coords = points.map((p, i) => ({
    ...p,
    x: padX + (i / (points.length - 1)) * (width - padX * 2),
    y: height - padY - (p.value / maxVal) * (height - padY * 2),
  }));
  const line = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const area = `${line} L ${coords[coords.length - 1].x} ${height - padY} L ${coords[0].x} ${height - padY} Z`;

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height + 16}`} className="w-full min-w-[280px] h-36">
        {[0, 0.5, 1].map((r) => {
          const y = height - padY - r * (height - padY * 2);
          return <line key={r} x1={padX} y1={y} x2={width - padX} y2={y} stroke="#ece9e1" strokeDasharray="3 3" />;
        })}
        <path d={area} fill="#73996b" fillOpacity="0.14" />
        <path d={line} fill="none" stroke="#73996b" strokeWidth="2" strokeLinejoin="round" />
        {coords.map((c, i) => (
          <g key={i}>
            <circle cx={c.x} cy={c.y} r="3.5" fill="#ffffff" stroke="#73996b" strokeWidth="2" />
            <title>{`${c.label}: ${c.value} pts`}</title>
            <text x={c.x} y={height + 5} textAnchor="middle" fill="#a09d97" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              {c.shortLabel}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
