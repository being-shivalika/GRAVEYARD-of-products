export default function Button({ children, onClick, className = '', variant = 'primary', href = null, type = 'button' }) {
  const variants = {
    primary: 'nb-btn-lavender',
    lavender: 'nb-btn-lavender',
    sage: 'nb-btn-sage',
    butter: 'nb-btn-butter',
    save: 'nb-btn-butter',
    rose: 'nb-btn-rose',
    blue: 'nb-btn-blue',
    search: 'nb-btn-blue',
    secondary: 'nb-btn-secondary',
    tertiary: 'nb-btn-tertiary',
    ghost: 'nb-btn-ghost',
    accent: 'nb-btn-lavender',
    danger: 'nb-btn-danger',
  };

  const finalClass = `${variants[variant] || variants.primary} ${className}`;

  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={finalClass}>
        {children}
      </a>
    );
  }

  return (
    <button type={type} onClick={onClick} className={finalClass}>
      {children}
    </button>
  );
}
