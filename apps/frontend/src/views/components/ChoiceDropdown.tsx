import type { RulesChoiceOptionDto } from '@magpies-hoard/domain';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SeamlessCollapsible } from './SeamlessCollapsible';

export interface ChoiceDropdownProps {
  id: string;
  label: string;
  /** Optional muted caption under the label (e.g. "Weapon Mastery · Level 1"). */
  caption?: string;
  value: string;
  options: RulesChoiceOptionDto[];
  onChange: (optionId: string) => void;
  highlightMissing?: boolean;
  required?: boolean;
  placeholder?: string;
  showSelectedDetail?: boolean;
}

interface PopoverCoords {
  top: number;
  left: number;
  width: number;
  flipTooltipLeft: boolean;
}

/**
 * V8 Custom Choice Dropdown: hovering or focusing any option displays a
 * gold-accented side tooltip card (#28241A wash + #D6AB61 border) explaining
 * what that choice does for beginners.
 *
 * The open popover is rendered in a body portal anchored to the trigger's
 * viewport coordinates so scrollable panels never clip the menu or tooltip.
 */
export function ChoiceDropdown({
  id,
  label,
  caption,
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
  const [popoverCoords, setPopoverCoords] = useState<PopoverCoords | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.id === value) ?? null;

  const updatePopoverPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const tooltipReservePx = 272;
    const flipTooltipLeft = rect.right + tooltipReservePx > window.innerWidth;
    setPopoverCoords({
      top: rect.bottom + 6,
      left: rect.left,
      width: rect.width,
      flipTooltipLeft,
    });
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePopoverPosition();
  }, [isOpen, updatePopoverPosition]);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      const insideTrigger = wrapRef.current?.contains(target) ?? false;
      const insidePopover = popoverRef.current?.contains(target) ?? false;
      if (!insideTrigger && !insidePopover) {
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
    const onReposition = () => {
      updatePopoverPosition();
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [isOpen, updatePopoverPosition]);

  const handleSelect = (optionId: string) => {
    onChange(optionId);
    setIsOpen(false);
    setHoveredOption(null);
  };

  const popoverNode =
    isOpen && popoverCoords ? (
      <div
        ref={popoverRef}
        className="mh-dropdown__popover mh-dropdown__popover--portal"
        style={{
          top: `${popoverCoords.top}px`,
          left: `${popoverCoords.left}px`,
          width: `${popoverCoords.width}px`,
        }}
      >
        <ul
          id={`${id}-listbox`}
          role="listbox"
          aria-label={label}
          className="mh-dropdown__menu mh-scroll-gold"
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
          <div
            role="tooltip"
            className={
              popoverCoords.flipTooltipLeft
                ? 'mh-dropdown__tooltip mh-dropdown__tooltip--left'
                : 'mh-dropdown__tooltip'
            }
          >
            <p className="mh-dropdown__tooltip-title">{hoveredOption.label}</p>
            <p className="mh-dropdown__tooltip-body">{hoveredOption.tooltip}</p>
          </div>
        )}
      </div>
    ) : null;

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
      {caption && <span className="mh-choice-group__caption">{caption}</span>}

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

        {popoverNode && typeof document !== 'undefined'
          ? createPortal(popoverNode, document.body)
          : popoverNode}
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
