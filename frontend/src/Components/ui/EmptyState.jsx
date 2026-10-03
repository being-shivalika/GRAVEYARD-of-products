export default function EmptyState({ message = "No items found." }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-slate-500 font-mono">
      <div className="text-4xl mb-4 opacity-50">🕸️</div>
      <p>{message}</p>
    </div>
  );
}
