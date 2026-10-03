export default function Button({ children, onClick, className = "", variant = "primary", href = null }) {
  const baseStyle = "font-mono text-sm uppercase tracking-wider px-4 py-2 border-2 transition-colors cursor-pointer inline-flex items-center justify-center gap-2";
  
  const variants = {
    primary: "border-slate-500 text-slate-200 hover:bg-slate-800 hover:border-slate-300",
    success: "border-green-600 text-green-400 hover:bg-green-900/30 hover:border-green-400",
    warning: "border-yellow-600 text-yellow-400 hover:bg-yellow-900/30 hover:border-yellow-400",
    info: "border-blue-600 text-blue-400 hover:bg-blue-900/30 hover:border-blue-400",
    ghost: ""
  };

  const finalClass = `${baseStyle} ${variants[variant] || variants.primary} ${className}`;

  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={finalClass}>
        {children}
      </a>
    );
  }

  return (
    <button onClick={onClick} className={finalClass}>
      {children}
    </button>
  );
}
