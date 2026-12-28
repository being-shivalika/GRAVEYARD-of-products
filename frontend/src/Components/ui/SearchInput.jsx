import { IconSearch, IconX } from './Icons';

/**
 * Reusable search field with consistent icon alignment, padding clearance,
 * optional clear button, and unified focus/hover/disabled states.
 */
export default function SearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
  inputClassName = '',
  ariaLabel,
  autoFocus = false,
  disabled = false,
  name,
  id,
}) {
  const hasValue = Boolean(value);

  const handleChange = (e) => {
    onChange?.(e.target.value, e);
  };

  const handleClear = () => {
    onChange?.('');
  };

  return (
    <div className={`nb-input-wrap ${className}`}>
      <IconSearch className="nb-input-icon-left" aria-hidden="true" />
      <input
        id={id}
        name={name}
        type="text"
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        aria-label={ariaLabel || placeholder}
        autoFocus={autoFocus}
        disabled={disabled}
        className={`nb-input nb-input-leading ${hasValue ? 'nb-input-trailing' : ''} ${inputClassName}`}
      />
      {hasValue && !disabled && (
        <button
          type="button"
          onClick={handleClear}
          className="nb-input-icon-right w-6 h-6 rounded-[5px] text-[var(--ink-faint)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface-alt)] transition-colors cursor-pointer"
          aria-label="Clear search"
          title="Clear search"
        >
          <IconX className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
