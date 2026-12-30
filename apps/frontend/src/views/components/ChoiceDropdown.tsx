import type { RulesChoiceOptionDto } from '@magpies-hoard/domain';
import { useEffect, useRef, useState } from 'react';
import { SeamlessCollapsible } from './SeamlessCollapsible';

export interface ChoiceDropdownProps {
  id: string;
  label: string;
  value: string;
  options: RulesChoiceOptionDto[];
  onChange: (optionId: string) => void;
  highlightMissing?: boolean;
  required?: boolean;
  placeholder?: string;
  showSelectedDetail?: boolean;
}

/**
 * V8 Custom Choice Dropdown: hovering or focusing any option displays a
 * gold-accented side tooltip card (#28241A wash + #D6AB61 border) explaining
 * what that choice does for beginners.
 */
export function ChoiceDropdown({
  id,
  label,
  value,
  options,
  onChange,
  highlightMissing = false,
  required = false,
  placeholder,
  showSelectedDetail = false,
}: ChoiceDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hoveredOption, setHoveredOption] = useState<RulesChoiceOptionDto | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ top: number; left: number } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selected = options.find((o) => o.id === value) ?? null;

  useEffect(() => {
    if (!isOpen || !hoveredOption || !triggerRef.current) {
      setTooltipPos(null);
      return;
    }
    const rect = triggerRef.current.getBoundingClientRect();
    const tooltipWidth = 248; // 15.5rem
    const gap = 12;
    const fitsRight = rect.right + gap + tooltipWidth <= window.innerWidth - 12;
    const left = fitsRight ? rect.right + gap : Math.max(12, rect.left - gap - tooltipWidth);
    const top = Math.min(rect.bottom + 6, Math.max(12, window.innerHeight - 160));
    setTooltipPos({ top, left });
  }, [isOpen, hoveredOption]);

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
        {required && (
          <span className="mh-required-star" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>

      <div className="mh-dropdown">
        <button
          ref={triggerRef}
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
            {selected ? selected.label : (placeholder ?? `Select ${label}...`)}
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

            {hoveredOption && tooltipPos && (
              <div
                role="tooltip"
                className="mh-dropdown__tooltip mh-dropdown__tooltip--fixed"
                style={{ top: `${tooltipPos.top}px`, left: `${tooltipPos.left}px` }}
              >
                <p className="mh-dropdown__tooltip-title">{hoveredOption.label}</p>
                <p className="mh-dropdown__tooltip-body">{hoveredOption.tooltip}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {showSelectedDetail && selected && (selected.detailDescription || selected.detailSummary) && (
        <div className="mh-choice-detail">
          <SeamlessCollapsible
            title={selected.label}
            summary={selected.detailSummary ?? selected.tooltip}
          >
            {(selected.detailDescription ?? selected.tooltip).split(/\n{2,}/).map((para, idx) => (
              <p key={idx} className="mh-feature-list__desc mh-feature-list__desc--spaced">
                {para}
              </p>
            ))}
          </SeamlessCollapsible>
        </div>
      )}
    </div>
  );
}
