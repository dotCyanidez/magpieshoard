import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export type HoverTipPlacement = 'right' | 'left' | 'top' | 'bottom';

export interface GoldHoverTipProps {
  tip: string;
  placement?: HoverTipPlacement;
  block?: boolean;
  children: ReactNode;
}

const TIP_WIDTH = 260;
const MARGIN = 12;

/**
 * V8 UX Rule: Gold wash (#28241A) + gold border (#D6AB61) tooltip card on
 * hover/focus explaining D&D rules in plain English.
 * Uses a fixed portal to document.body so scrollable tables never clip the tooltip.
 */
export function GoldHoverTip({
  tip,
  placement = 'right',
  block = false,
  children,
}: GoldHoverTipProps) {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState<CSSProperties>({});
  const triggerRef = useRef<HTMLSpanElement>(null);

  const show = () => {
    const el = triggerRef.current;
    if (el && typeof window !== 'undefined') {
      const rect = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const clampLeft = (x: number) =>
        Math.min(Math.max(MARGIN, x), Math.max(MARGIN, vw - TIP_WIDTH - MARGIN));
      const clampTop = (y: number) => Math.min(Math.max(MARGIN, y), Math.max(MARGIN, vh - 96));

      if (placement === 'top') {
        setCoords({
          position: 'fixed',
          left: `${clampLeft(rect.left + rect.width / 2 - TIP_WIDTH / 2)}px`,
          bottom: `${Math.max(MARGIN, vh - rect.top + 10)}px`,
          top: 'auto',
          transform: 'none',
        });
      } else if (placement === 'bottom') {
        setCoords({
          position: 'fixed',
          left: `${clampLeft(rect.left + rect.width / 2 - TIP_WIDTH / 2)}px`,
          top: `${Math.min(vh - 80, rect.bottom + 10)}px`,
          transform: 'none',
        });
      } else if (placement === 'left') {
        setCoords({
          position: 'fixed',
          left: `${clampLeft(rect.left - TIP_WIDTH - 12)}px`,
          top: `${clampTop(rect.top + rect.height / 2 - 28)}px`,
          transform: 'none',
        });
      } else {
        setCoords({
          position: 'fixed',
          left: `${clampLeft(rect.right + 12)}px`,
          top: `${clampTop(rect.top + rect.height / 2 - 28)}px`,
          transform: 'none',
        });
      }
    }
    setVisible(true);
  };

  const hide = () => setVisible(false);

  const tooltipNode =
    visible && typeof document !== 'undefined'
      ? createPortal(
          <span role="tooltip" className="mh-hover-tip__card" style={coords}>
            {tip}
          </span>,
          document.body,
        )
      : null;

  return (
    <span
      ref={triggerRef}
      className={block ? 'mh-hover-tip mh-hover-tip--block' : 'mh-hover-tip'}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {tooltipNode}
    </span>
  );
}
