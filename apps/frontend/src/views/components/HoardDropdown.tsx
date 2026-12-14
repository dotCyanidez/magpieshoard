import { useEffect, useRef, useState } from 'react';

export interface HoardDropdownOption {
  value: string;
  label: string;
}

export interface HoardDropdownProps {
  id: string;
  labelId: string;
  value: string;
  options: readonly (string | HoardDropdownOption)[];
  placeholder?: string;
  hasError?: boolean;
  onChange: (value: string) => void;
}

function normalizeOptions(
  options: readonly (string | HoardDropdownOption)[],
): HoardDropdownOption[] {
  return options.map((opt) =>
    typeof opt === 'string' ? { value: opt, label: opt } : opt,
  );
}

export function HoardDropdown({
  id,
  labelId,
  value,
  options,
  placeholder,
  hasError = false,
  onChange,
}: HoardDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const baseOptions = normalizeOptions(options);
  const normalized = placeholder
    ? [{ value: '', label: placeholder }, ...baseOptions]
    : baseOptions;
  const selectedOption = normalized.find((opt) => opt.value === value) ?? normalized[0];
  const isPlaceholderSelected = Boolean(placeholder) && value === '';

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="mh-dropdown" ref={containerRef}>
      <button
        type="button"
        id={id}
        className={[
          'mh-input',
          'mh-dropdown__trigger',
          isOpen ? 'mh-dropdown__trigger--open' : '',
          hasError ? 'mh-dropdown__trigger--error' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-labelledby={`${labelId} ${id}`}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className={isPlaceholderSelected ? 'mh-dropdown__placeholder' : undefined}>
          {selectedOption?.label ?? value}
        </span>
        <span className="mh-dropdown__chevron" aria-hidden="true">
          {isOpen ? '▴' : '▾'}
        </span>
      </button>

      {isOpen ? (
        <ul className="mh-dropdown__menu" role="listbox" aria-labelledby={labelId}>
          {normalized.map((option) => {
            const isSelected = option.value === value;
            return (
              <li key={option.value} role="none">
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={
                    isSelected
                      ? 'mh-dropdown__option mh-dropdown__option--selected'
                      : 'mh-dropdown__option'
                  }
                  onClick={() => {
                    onChange(option.value);
                    setIsOpen(false);
                  }}
                >
                  {option.label}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
