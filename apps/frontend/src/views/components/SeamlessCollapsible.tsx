import { useState, type ReactNode } from 'react';

export interface SeamlessCollapsibleProps {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

/**
 * V8 UX Rule: Collapsible features expand seamlessly inside the list with NO box
 * or border around the expanded content — only revealing the description text
 * above a flush bottom divider line.
 */
export function SeamlessCollapsible({
  title,
  defaultOpen = false,
  children,
}: SeamlessCollapsibleProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="mh-collapsible" data-expanded={isOpen ? 'true' : 'false'}>
      <button
        type="button"
        className="mh-collapsible__trigger"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <span>{title}</span>
        <span aria-hidden="true">{isOpen ? '▴' : '▾'}</span>
      </button>
      {isOpen && <div className="mh-collapsible__body">{children}</div>}
    </div>
  );
}
