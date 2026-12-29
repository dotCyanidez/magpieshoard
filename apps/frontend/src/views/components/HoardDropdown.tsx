import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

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

interface MenuCoords {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  openUpward: boolean;
}

function normalizeOptions(
  options: readonly (string | HoardDropdownOption)[],
): HoardDropdownOption[] {
  return options.map((opt) => (typeof opt === 'string' ? { value: opt, label: opt } : opt));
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
  const [menuCoords, setMenuCoords] = useState<MenuCoords | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLUListElement | null>(null);
  const baseOptions = normalizeOptions(options);
  const normalized = placeholder
    ? [{ value: '', label: placeholder }, ...baseOptions]
    : baseOptions;
  const selectedOption = normalized.find((opt) => opt.value === value) ?? normalized[0];
  const isPlaceholderSelected = Boolean(placeholder) && value === '';

  const updateMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const estimatedMenuHeight = Math.min(156, normalized.length * 34 + 10);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < estimatedMenuHeight + 8 && rect.top > estimatedMenuHeight + 8;

    setMenuCoords(
      openUpward
        ? {
            bottom: window.innerHeight - rect.top - 1,
            left: rect.left,
            width: rect.width,
            openUpward: true,
          }
        : {
            top: rect.bottom - 1,
            left: rect.left,
            width: rect.width,
            openUpward: false,
          },
    );
  }, [normalized.length]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updateMenuPosition();
  }, [isOpen, updateMenuPosition]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      const insideTrigger = containerRef.current?.contains(target) ?? false;
      const insideMenu = menuRef.current?.contains(target) ?? false;
      if (!insideTrigger && !insideMenu) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const handleReposition = () => {
      updateMenuPosition();
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen, updateMenuPosition]);

  const menuNode =
    isOpen && menuCoords ? (
      <ul
        ref={menuRef}
        className={[
          'mh-dropdown__menu',
          'mh-hoard-dropdown__menu--portal',
          'mh-scroll-subtle',
          menuCoords.openUpward ? 'mh-hoard-dropdown__menu--upward' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        style={{
          top: menuCoords.top !== undefined ? `${menuCoords.top}px` : undefined,
          bottom: menuCoords.bottom !== undefined ? `${menuCoords.bottom}px` : undefined,
          left: `${menuCoords.left}px`,
          width: `${menuCoords.width}px`,
        }}
        role="listbox"
        aria-labelledby={labelId}
      >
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
    ) : null;

  return (
    <div className="mh-dropdown" ref={containerRef}>
      <button
        ref={triggerRef}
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

      {menuNode && typeof document !== 'undefined'
        ? createPortal(menuNode, document.body)
        : menuNode}
    </div>
  );
}
