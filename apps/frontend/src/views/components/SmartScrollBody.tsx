import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export interface SmartScrollBodyProps {
  children: ReactNode;
  className?: string;
  /** Scrollbar visual tone: matches the page's existing scrollbar style ('subtle' by default, 'gold' where gold scrollbars are already used). */
  tone?: 'subtle' | 'gold';
  /** Minimum overflow in pixels before enabling a scrollbar (suppresses microscopic sub-pixel/line-height slack). */
  thresholdPx?: number;
}

/**
 * Scrollable panel body that stays visually inert (overflow-y: hidden) until
 * content genuinely exceeds the available height by more than `thresholdPx`.
 *
 * When scrolling activates, measures the exact native scrollbar width and
 * offsets the right margin into the parent panel's padding so inner items
 * (collapsibles, dropdowns, text) keep the exact same width with zero shift.
 */
export function SmartScrollBody({
  children,
  className = '',
  tone = 'subtle',
  thresholdPx = 8,
}: SmartScrollBodyProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const lastScrollbarWidthRef = useRef<number>(-1);
  const [needsScroll, setNeedsScroll] = useState(false);

  const syncScrollbarGutter = useCallback((active: boolean) => {
    const container = scrollRef.current;
    if (!container) return;
    const sbWidth = active
      ? Math.max(0, Math.min(18, container.offsetWidth - container.clientWidth))
      : 0;
    if (sbWidth !== lastScrollbarWidthRef.current) {
      lastScrollbarWidthRef.current = sbWidth;
      container.style.setProperty('--mh-sb-w', `${sbWidth}px`);
    }
  }, []);

  const measure = useCallback(() => {
    const container = scrollRef.current;
    const content = contentRef.current;
    if (!container || !content) return;
    const overflow = Math.max(
      container.scrollHeight - container.clientHeight,
      content.getBoundingClientRect().height - container.clientHeight,
    );
    const shouldScroll = overflow > thresholdPx;
    setNeedsScroll((prev) => (prev === shouldScroll ? prev : shouldScroll));
    syncScrollbarGutter(shouldScroll);
  }, [thresholdPx, syncScrollbarGutter]);

  useLayoutEffect(() => {
    syncScrollbarGutter(needsScroll);
    measure();
  });

  useEffect(() => {
    const container = scrollRef.current;
    const content = contentRef.current;
    if (!container || !content) return;

    measure();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }

    const observer = new ResizeObserver(() => {
      measure();
    });
    observer.observe(container);
    observer.observe(content);

    return () => observer.disconnect();
  }, [measure]);

  const classes = [
    'mh-panel__scroll',
    tone === 'gold' ? 'mh-scroll-gold' : 'mh-scroll-subtle',
    needsScroll ? 'mh-panel__scroll--active' : 'mh-panel__scroll--idle',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div ref={scrollRef} className={classes}>
      <div ref={contentRef} className="mh-panel__scroll-content">
        {children}
      </div>
    </div>
  );
}
