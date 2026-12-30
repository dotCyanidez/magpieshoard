import { useEffect, useId, useRef, useState } from 'react';

export interface AbilityScoreDropdownOption {
  value: number;
  label: string;
  isSelected: boolean;
  isPlaceholder?: boolean;
}

export interface AbilityScoreDropdownProps {
  ariaLabel: string;
  triggerLabel: string;
  isPlaceholder?: boolean;
  options: readonly AbilityScoreDropdownOption[];
  onSelect: (value: number) => void;
  dataTour?: string;
  onOpenChange?: (isOpen: boolean) => void;
}

export function AbilityScoreDropdown({
  ariaLabel,
  triggerLabel,
  isPlaceholder = false,
  options,
  onSelect,
  dataTour,
  onOpenChange,
}: AbilityScoreDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listboxId = useId();

  const updateOpen = (next: boolean) => {
    if (next && containerRef.current && typeof window !== 'undefined') {
      const rect = containerRef.current.getBoundingClientRect();
      const estimatedMenuHeight = Math.min(options.length * 32 + 16, 260);
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUpward(spaceBelow < estimatedMenuHeight && rect.top > estimatedMenuHeight);
    }
    setIsOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        onOpenChange?.(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        onOpenChange?.(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onOpenChange]);

  return (
    <div
      className={isOpen ? 'mh-ability-dropdown mh-ability-dropdown--open' : 'mh-ability-dropdown'}
      ref={containerRef}
      data-tour={dataTour}
    >
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        className={[
          'mh-ability-dropdown__trigger',
          isOpen ? 'mh-ability-dropdown__trigger--open' : '',
          isPlaceholder ? 'mh-ability-dropdown__trigger--placeholder' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        onClick={() => updateOpen(!isOpen)}
      >
        <span className="mh-ability-dropdown__trigger-text">{triggerLabel}</span>
        <span className="mh-ability-dropdown__chevron" aria-hidden="true">
          {isOpen ? '▴' : '▾'}
        </span>
      </button>

      {isOpen && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          className={
            openUpward
              ? 'mh-ability-dropdown__menu mh-ability-dropdown__menu--upward'
              : 'mh-ability-dropdown__menu'
          }
        >
          {options.map((option) => (
            <li key={option.value} role="none">
              <button
                type="button"
                role="option"
                aria-selected={option.isSelected}
                className={[
                  'mh-ability-dropdown__option',
                  option.isSelected ? 'mh-ability-dropdown__option--selected' : '',
                  option.isPlaceholder ? 'mh-ability-dropdown__option--placeholder' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => {
                  onSelect(option.value);
                  updateOpen(false);
                }}
              >
                <span className="mh-ability-dropdown__check" aria-hidden="true">
                  {option.isSelected ? '✓' : ''}
                </span>
                <span className="mh-ability-dropdown__option-label">{option.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
