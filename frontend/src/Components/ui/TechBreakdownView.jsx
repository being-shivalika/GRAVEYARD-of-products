import { IconX } from './Icons';

const BUCKET_META = [
  { key: 'languages', label: 'Languages' },
  { key: 'frameworks', label: 'Frameworks' },
  { key: 'libraries', label: 'Libraries' },
  { key: 'runtime', label: 'Runtime' },
  { key: 'databases', label: 'Databases' },
  { key: 'tools', label: 'Tools' },
  { key: 'cloud', label: 'Cloud & Deploy' },
  { key: 'aiMl', label: 'AI / ML' },
];

export default function TechBreakdownView({ breakdown, onRemove }) {
  if (!breakdown) return null;
  const filled = BUCKET_META.filter((b) => Array.isArray(breakdown[b.key]) && breakdown[b.key].length > 0);
  if (!filled.length) return null;

  return (
    <div className="rounded-[10px] bg-[#F8F8F6] border border-[#E8E7E3] p-4 space-y-2.5">
      <div className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#777777]">
        Extracted Technologies
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {filled.map((b) => (
          <div key={b.key} className="space-y-1">
            <div className="text-[11.5px] font-medium text-[#5D5D59]">{b.label}</div>
            <div className="flex flex-wrap gap-1.5">
              {breakdown[b.key].map((item) => (
                <span
                  key={`${b.key}-${item}`}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] bg-white border border-[#E8E7E3] text-[12px] text-[#242424]"
                >
                  <span>{item}</span>
                  {onRemove && (
                    <button
                      type="button"
                      onClick={() => onRemove(b.key, item)}
                      className="text-[#96958F] hover:text-[#242424] cursor-pointer"
                      aria-label={`Remove ${item}`}
                    >
                      <IconX className="w-3 h-3" />
                    </button>
                  )}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
