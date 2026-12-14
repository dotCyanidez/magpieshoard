import { useState, type ReactNode } from 'react';

export type HoverTipPlacement = 'right' | 'left' | 'top' | 'bottom';

export interface GoldHoverTipProps {
  tip: string;
  placement?: HoverTipPlacement;
  block?: boolean;
  children: ReactNode;
}

/**
 * V8 UX Rule: Gold wash (#28241A) + gold border (#D6AB61) tooltip card on
 * hover/focus explaining D&D rules in plain English.
 */
export function GoldHoverTip({
  tip,
  placement = 'right',
  block = false,
  children,
}: GoldHoverTipProps) {
  const [visible, setVisible] = useState(false);

  return (
    <span
      className={block ? 'mh-hover-tip mh-hover-tip--block' : 'mh-hover-tip'}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && (
        <span role="tooltip" className={`mh-hover-tip__card mh-hover-tip__card--${placement}`}>
          {tip}
        </span>
      )}
    </span>
  );
}
