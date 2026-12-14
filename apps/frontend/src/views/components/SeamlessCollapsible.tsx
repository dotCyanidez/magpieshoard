import { useState, type ReactNode } from 'react';

export interface SeamlessCollapsibleProps {
  title: string;
  summary?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

/**
 * V8 UX Rule: Collapsible features show title + 1-line muted summary + gold chevron
 * when collapsed, and expand seamlessly inside the list with NO box or border around
 * the expanded description — only a flush bottom divider line.
 */
export function SeamlessCollapsible({
  title,
  summary,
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
        <span className="mh-collapsible__head">
          <span className="mh-collapsible__title">{title}</span>
          {summary && <span className="mh-collapsible__summary">{summary}</span>}
        </span>
        <span className="mh-collapsible__chevron" aria-hidden="true">
          {isOpen ? '⌃' : '⌄'}
        </span>
      </button>
      {isOpen && <div className="mh-collapsible__body">{children}</div>}
    </div>
  );
}
