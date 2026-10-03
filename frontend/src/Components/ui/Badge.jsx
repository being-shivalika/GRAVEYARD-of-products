export default function Badge({ children, status }) {
  const styles = {
    heaven: "bg-yellow-900/40 text-yellow-400 border border-yellow-700",
    limbo: "bg-blue-900/40 text-blue-400 border border-blue-700",
    building: "bg-green-900/40 text-green-400 border border-green-700",
    archived: "bg-slate-800 text-slate-400 border border-slate-600",
    product: "bg-purple-900/40 text-purple-400 border border-purple-700",
    experiment: "bg-pink-900/40 text-pink-400 border border-pink-700",
    hackathon: "bg-orange-900/40 text-orange-400 border border-orange-700",
    default: "bg-slate-800 text-slate-300 border border-slate-600"
  };

  const style = styles[status?.toLowerCase()] || styles.default;

  return (
    <span className={`px-2 py-1 text-xs font-mono uppercase tracking-wider ${style}`}>
      {children}
    </span>
  );
}
