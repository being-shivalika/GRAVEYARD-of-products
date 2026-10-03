import Gravestone from './Gravestone';
import EmptyState from '../ui/EmptyState';

export default function CemeteryGrid({ projects, slots = 14 }) {
  const gridItems = Array.from({ length: Math.max(projects.length, slots) }, (_, i) => {
    return projects[i] || null;
  });

  if (projects.length === 0) {
    return <EmptyState message="No graves match this criteria." />;
  }

  return (
    <div className="relative py-12 overflow-hidden bg-transparent">
      {/* Background layer for cemetery feel */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-slate-950/80 to-transparent"></div>
        <div className="absolute top-1/2 left-1/4 w-[200px] h-[200px] bg-slate-600/10 blur-[80px]"></div>
      </div>

      <div className="relative z-10 w-full overflow-x-auto pb-8">
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-x-4 gap-y-12 min-w-max px-4 items-end">
          {gridItems.map((item, index) => (
            <div key={item ? item._id || item.slug : `empty-${index}`} className="flex justify-center border-b-2 border-slate-800">
              <Gravestone project={item} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
