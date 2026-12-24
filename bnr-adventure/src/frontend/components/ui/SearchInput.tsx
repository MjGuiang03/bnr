'use client';

// The search box used by every list. A search field with a label for screen readers, a clear button,
// and Escape to clear. Pages keep their own look through inputClassName.
import { useRef } from 'react';
import { Search, X } from 'lucide-react';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  /** Read by screen readers; also the placeholder unless one is given. */
  label: string;
  placeholder?: string;
  /** Classes for the wrapper, for example its width. */
  className?: string;
  /** Classes for the field. The default is the admin list style. */
  inputClassName?: string;
  iconClassName?: string;
}

const DEFAULT_INPUT =
  'w-full rounded-xl border border-forest/15 bg-white py-2.5 pl-10 pr-10 text-sm text-forest placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-forest/30';

export default function SearchInput({
  value,
  onChange,
  label,
  placeholder,
  className = '',
  inputClassName = DEFAULT_INPUT,
  iconClassName = 'text-muted',
}: SearchInputProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className={`relative ${className}`}>
      <Search
        className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${iconClassName}`}
        strokeWidth={1.5}
        aria-hidden="true"
      />
      <input
        ref={input}
        type="search"
        enterKeyHint="search"
        aria-label={label}
        placeholder={placeholder ?? label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && value) {
            e.preventDefault();
            onChange('');
          }
        }}
        // The browser's own clear button is hidden; the one below works the same everywhere.
        className={`${inputClassName} [&::-webkit-search-cancel-button]:appearance-none`}
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            input.current?.focus();
          }}
          className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-forest/5 hover:text-forest phone:h-9 phone:w-9"
          aria-label="Clear search"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
