import { useCallback, useEffect, useRef, useState } from 'react';

const MAX_LENGTH = 15;

type CategoryInputProps = {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  suggestions: string[];
  className?: string;
  placeholder?: string;
};

export function CategoryInput({
  value,
  onChange,
  onBlur,
  suggestions,
  className = '',
  placeholder = 'Category',
}: CategoryInputProps) {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const normalizedValue = value.trim().toUpperCase();
  const filteredSuggestions = suggestions.filter((s) =>
    s.toUpperCase().startsWith(normalizedValue) && s.toUpperCase() !== normalizedValue
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value;
      const upper = raw.toUpperCase().slice(0, MAX_LENGTH);
      onChange(upper);
      setShowSuggestions(upper.length > 0);
      setHighlightIndex(0);
    },
    [onChange]
  );

  const selectSuggestion = useCallback(
    (suggestion: string) => {
      onChange(suggestion.slice(0, MAX_LENGTH));
      setShowSuggestions(false);
      onBlur?.();
    },
    [onChange, onBlur]
  );

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestions || filteredSuggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex((i) => (i + 1) % filteredSuggestions.length);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((i) => (i - 1 + filteredSuggestions.length) % filteredSuggestions.length);
      return;
    }
    if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      selectSuggestion(filteredSuggestions[highlightIndex]);
      return;
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <input
        value={value}
        onChange={handleChange}
        onBlur={onBlur}
        onFocus={() => normalizedValue.length > 0 && setShowSuggestions(true)}
        onKeyDown={handleKeyDown}
        maxLength={MAX_LENGTH}
        className={className}
        placeholder={placeholder}
      />
      {showSuggestions && filteredSuggestions.length > 0 && (
        <ul
          className="absolute z-10 mt-0.5 max-h-32 w-full overflow-auto rounded border border-zinc-700 bg-zinc-800 py-1 shadow-lg"
          role="listbox"
        >
          {filteredSuggestions.map((s, i) => (
            <li
              key={s}
              role="option"
              aria-selected={i === highlightIndex}
              className={`cursor-pointer px-3 py-1.5 text-sm ${
                i === highlightIndex ? 'bg-zinc-600 text-zinc-100' : 'text-zinc-300 hover:bg-zinc-700'
              }`}
              onMouseDown={(e) => {
                e.preventDefault();
                selectSuggestion(s);
              }}
            >
              {s}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
