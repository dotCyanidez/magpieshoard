import { useState, type ReactNode } from 'react';

export interface GoldHoverTipProps {
  tip: string;
  children: ReactNode;
}

/**
 * V8 UX Rule: Gold wash (#28241A) + gold border (#D6AB61) side tooltip card on
 * hover/focus explaining beginner D&D choices.
 */
export function GoldHoverTip({ tip, children }: GoldHoverTipProps) {
  const [visible, setVisible] = useState(false);

  return (
    <span
      className="mh-hover-tip"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && (
        <span role="tooltip" className="mh-hover-tip__card">
          {tip}
        </span>
      )}
    </span>
  );
}
