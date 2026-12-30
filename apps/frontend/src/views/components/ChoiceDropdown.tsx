import type { RulesChoiceOptionDto } from '@magpies-hoard/domain';
import { useEffect, useRef, useState } from 'react';

export interface ChoiceDropdownProps {
  id: string;
  label: string;
  /** Optional muted caption under the label (e.g. "Weapon Mastery · Level 1"). */
  caption?: string;
  value: string;
  options: RulesChoiceOptionDto[];
  onChange: (optionId: string) => void;
  highlightMissing?: boolean;
}

/**
 * V8 Custom Choice Dropdown: hovering or focusing any option displays a
 * gold-accented side tooltip card (#28241A wash + #D6AB61 border) explaining
 * what that choice does for beginners.
 */
export function ChoiceDropdown({
  id,
  label,
  caption,
  value,
  options,
  onChange,
  highlightMissing = false,
}: ChoiceDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hoveredOption, setHoveredOption] = useState<RulesChoiceOptionDto | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.id === value) ?? null;

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setHoveredOption(null);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        setHoveredOption(null);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (optionId: string) => {
    onChange(optionId);
    setIsOpen(false);
    setHoveredOption(null);
  };

  return (
    <div className="mh-choice-group" ref={wrapRef}>
      <label htmlFor={id} className="mh-field__label mh-field__label--gold">
        {label}
      </label>
      {caption && <span className="mh-choice-group__caption">{caption}</span>}

      <div className="mh-dropdown">
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-controls={`${id}-listbox`}
          aria-label={label}
          className={[
            'mh-dropdown__trigger',
            selected ? 'mh-dropdown__trigger--selected' : '',
            isOpen ? 'mh-dropdown__trigger--open' : '',
            highlightMissing && !value ? 'mh-missing-highlight' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          onClick={() => setIsOpen((prev) => !prev)}
        >
          <span className={selected ? 'mh-dropdown__value' : 'mh-dropdown__placeholder'}>
            {selected ? selected.label : `Select ${label}...`}
          </span>
          <span className="mh-dropdown__chevron" aria-hidden="true">
            {isOpen ? '⌃' : '⌄'}
          </span>
        </button>

        {isOpen && (
          <div className="mh-dropdown__popover">
            <ul
              id={`${id}-listbox`}
              role="listbox"
              aria-label={label}
              className="mh-dropdown__menu"
            >
              {options.map((option) => {
                const isSelected = option.id === value;
                const isHovered = hoveredOption?.id === option.id;
                return (
                  <li
                    key={option.id}
                    role="option"
                    aria-selected={isSelected}
                    tabIndex={0}
                    className={
                      isSelected || isHovered
                        ? 'mh-dropdown__option mh-dropdown__option--active'
                        : 'mh-dropdown__option'
                    }
                    onMouseEnter={() => setHoveredOption(option)}
                    onFocus={() => setHoveredOption(option)}
                    onClick={() => handleSelect(option.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelect(option.id);
                      }
                    }}
                  >
                    <span>{option.label}</span>
                    {isSelected && (
                      <span className="mh-dropdown__check" aria-hidden="true">
                        ✓
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>

            {hoveredOption && (
              <div role="tooltip" className="mh-dropdown__tooltip">
                <p className="mh-dropdown__tooltip-title">{hoveredOption.label}</p>
                <p className="mh-dropdown__tooltip-body">{hoveredOption.tooltip}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
