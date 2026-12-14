import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { GuidedTourSnapshot } from '../../viewmodels/guidedTourViewModel';

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface GuidedTourOverlayProps {
  state: GuidedTourSnapshot;
  onStartTour: () => void;
  onDismissWelcome: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
  onContinueToNextStep?: () => void;
}

const PAD = 8;
const CARD_WIDTH = 340;
const FALLBACK_CARD_HEIGHT = 260;
const VIEWPORT_MARGIN = 16;

function computeCardPosition(
  rect: RectBox | null,
  preferred: 'right' | 'left' | 'bottom' | 'top' = 'right',
  cardHeight: number = FALLBACK_CARD_HEIGHT,
): { top: number; left: number } {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 840;

  if (!rect) {
    return {
      top: Math.max(VIEWPORT_MARGIN, Math.round((vh - cardHeight) / 2)),
      left: Math.max(VIEWPORT_MARGIN, Math.round((vw - CARD_WIDTH) / 2)),
    };
  }

  const clampX = (x: number) =>
    Math.min(
      Math.max(VIEWPORT_MARGIN, x),
      Math.max(VIEWPORT_MARGIN, vw - CARD_WIDTH - VIEWPORT_MARGIN),
    );
  const clampY = (y: number) =>
    Math.min(
      Math.max(VIEWPORT_MARGIN, y),
      Math.max(VIEWPORT_MARGIN, vh - cardHeight - VIEWPORT_MARGIN),
    );

  const spaceRight = vw - (rect.left + rect.width + PAD);
  const spaceLeft = rect.left - PAD;
  const spaceBottom = vh - (rect.top + rect.height + PAD);
  const spaceTop = rect.top - PAD;

  const order: Array<'right' | 'left' | 'bottom' | 'top'> = [
    preferred,
    'right',
    'left',
    'bottom',
    'top',
  ];

  for (const side of order) {
    if (side === 'right' && spaceRight >= CARD_WIDTH + 24) {
      return { top: clampY(rect.top), left: clampX(rect.left + rect.width + PAD + 14) };
    }
    if (side === 'left' && spaceLeft >= CARD_WIDTH + 24) {
      return { top: clampY(rect.top), left: clampX(rect.left - PAD - CARD_WIDTH - 14) };
    }
    if (side === 'bottom' && spaceBottom >= cardHeight + 20) {
      return {
        top: clampY(rect.top + rect.height + PAD + 14),
        left: clampX(rect.left + rect.width / 2 - CARD_WIDTH / 2),
      };
    }
    if (side === 'top' && spaceTop >= cardHeight + 20) {
      return {
        top: clampY(rect.top - PAD - cardHeight - 14),
        left: clampX(rect.left + rect.width / 2 - CARD_WIDTH / 2),
      };
    }
  }

  return {
    top: clampY(vh - cardHeight - 24),
    left: clampX(vw - CARD_WIDTH - 24),
  };
}

function isEditableElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName.toUpperCase();
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    (el as HTMLElement).isContentEditable
  );
}

export function GuidedTourOverlay({
  state,
  onStartTour,
  onDismissWelcome,
  onNext,
  onPrev,
  onSkip,
  onContinueToNextStep,
}: GuidedTourOverlayProps) {
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [cardHeight, setCardHeight] = useState<number>(FALLBACK_CARD_HEIGHT);
  const cardRef = useRef<HTMLDivElement>(null);
  const stop = state.currentStop;

  const measureTarget = useCallback(() => {
    if (!state.isActive || !stop) {
      setTargetRect(null);
      return;
    }
    const el = document.querySelector(stop.targetSelector);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) {
      setTargetRect(null);
      return;
    }
    setTargetRect({
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
    });
  }, [state.isActive, stop]);

  useLayoutEffect(() => {
    if (!state.isActive || !cardRef.current) return;
    const measured = cardRef.current.getBoundingClientRect().height;
    if (measured > 0 && Math.abs(measured - cardHeight) > 1) {
      setCardHeight(measured);
    }
  }, [state.isActive, stop?.id, cardHeight]);

  useEffect(() => {
    if (!state.isActive || !stop) {
      setTargetRect(null);
      return;
    }

    let resizeObserver: ResizeObserver | null = null;
    let mutationObserver: MutationObserver | null = null;

    const attachToTarget = (): boolean => {
      const el = document.querySelector(stop.targetSelector);
      if (!el) return false;
      if (typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      measureTarget();
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver?.disconnect();
        resizeObserver = new ResizeObserver(() => measureTarget());
        resizeObserver.observe(el);
      }
      return true;
    };

    const found = attachToTarget();
    if (!found && typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(() => {
        if (attachToTarget()) {
          mutationObserver?.disconnect();
          mutationObserver = null;
        }
      });
      mutationObserver.observe(document.body, { childList: true, subtree: true });
    }

    const t1 = window.setTimeout(measureTarget, 150);
    const t2 = window.setTimeout(measureTarget, 450);

    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [state.isActive, stop, measureTarget]);

  useEffect(() => {
    if (!state.isActive && !state.showWelcomePrompt) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === 'Escape') {
        if (state.isActive) {
          onSkip();
        } else if (state.showWelcomePrompt) {
          onDismissWelcome();
        }
        return;
      }
      if (!state.isActive || isEditableElement(document.activeElement)) return;
      if (e.key === 'ArrowRight') {
        if (state.canGoNext) {
          onNext();
        } else if (state.isLastStopOnRoute && !state.isFinalStop && onContinueToNextStep) {
          onContinueToNextStep();
        }
      } else if (e.key === 'ArrowLeft' && state.canGoBack) {
        onPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    state.isActive,
    state.showWelcomePrompt,
    state.canGoNext,
    state.canGoBack,
    state.isLastStopOnRoute,
    state.isFinalStop,
    onSkip,
    onDismissWelcome,
    onNext,
    onPrev,
    onContinueToNextStep,
  ]);

  // Welcome Prompt (non-blocking floating card on first visit to Step I)
  if (state.showWelcomePrompt && !state.isActive) {
    return (
      <aside
        className="mh-tour-welcome"
        role="dialog"
        aria-modal="false"
        aria-label="Beginner guided tour welcome"
        data-testid="guided-tour-welcome"
      >
        <p className="mh-tour-card__eyebrow">NEW TO D&amp;D?</p>
        <h2 className="mh-tour-card__title">Take a quick guided tour</h2>
        <p className="mh-tour-card__body">
          First time creating a hero? We&apos;ll highlight one section at a time and explain
          everything in plain English — zero experience required.
        </p>
        <div className="mh-tour-welcome__actions">
          <button type="button" className="mh-btn-primary mh-tour-btn" onClick={onStartTour}>
            Start Guided Tour
          </button>
          <button type="button" className="mh-tour-link-btn" onClick={onDismissWelcome}>
            Skip
          </button>
        </div>
      </aside>
    );
  }

  if (!state.isActive || !stop) {
    return null;
  }

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 840;

  const cutTop = targetRect ? Math.max(0, targetRect.top - PAD) : 0;
  const cutLeft = targetRect ? Math.max(0, targetRect.left - PAD) : 0;
  const cutRight = targetRect ? Math.min(vw, targetRect.left + targetRect.width + PAD) : 0;
  const cutBottom = targetRect ? Math.min(vh, targetRect.top + targetRect.height + PAD) : 0;

  const cardPos = computeCardPosition(targetRect, stop.preferredPlacement, cardHeight);

  return (
    <div className="mh-tour-layer" aria-live="polite">
      {/* 4-panel visual scrim cutout (pointer-events: none so Continue, dropdowns, and modals stay 100% usable) */}
      {targetRect && (
        <>
          <div
            className="mh-tour-scrim"
            style={{ top: 0, left: 0, right: 0, height: `${cutTop}px` }}
            aria-hidden="true"
          />
          <div
            className="mh-tour-scrim"
            style={{ top: `${cutBottom}px`, left: 0, right: 0, bottom: 0 }}
            aria-hidden="true"
          />
          <div
            className="mh-tour-scrim"
            style={{
              top: `${cutTop}px`,
              left: 0,
              width: `${cutLeft}px`,
              height: `${Math.max(0, cutBottom - cutTop)}px`,
            }}
            aria-hidden="true"
          />
          <div
            className="mh-tour-scrim"
            style={{
              top: `${cutTop}px`,
              left: `${cutRight}px`,
              right: 0,
              height: `${Math.max(0, cutBottom - cutTop)}px`,
            }}
            aria-hidden="true"
          />
          <div
            className="mh-tour-spotlight"
            style={{
              top: `${cutTop}px`,
              left: `${cutLeft}px`,
              width: `${Math.max(0, cutRight - cutLeft)}px`,
              height: `${Math.max(0, cutBottom - cutTop)}px`,
            }}
            aria-hidden="true"
          />
        </>
      )}

      {/* Floating Hoard Dark Gold Explanation Card */}
      <div
        ref={cardRef}
        className="mh-tour-card"
        role="dialog"
        aria-modal="false"
        aria-label={stop.title}
        data-testid="guided-tour-card"
        style={{ top: `${cardPos.top}px`, left: `${cardPos.left}px`, width: `${CARD_WIDTH}px` }}
      >
        <div className="mh-tour-card__head">
          <span className="mh-tour-card__eyebrow">{stop.chapterLabel}</span>
          <span className="mh-tour-card__progress">
            {state.currentStopIndex + 1} / {state.totalStops}
          </span>
        </div>

        <h2 className="mh-tour-card__title">{stop.title}</h2>
        <p className="mh-tour-card__body">{stop.body}</p>

        {stop.tip && <p className="mh-tour-card__tip">{stop.tip}</p>}

        <div className="mh-tour-card__footer">
          <button type="button" className="mh-tour-link-btn" onClick={onSkip}>
            Skip tour
          </button>

          <div className="mh-tour-card__nav">
            {state.canGoBack && (
              <button type="button" className="mh-tour-back-btn" onClick={onPrev}>
                ← Back
              </button>
            )}

            {state.isFinalStop ? (
              <button type="button" className="mh-btn-primary mh-tour-btn" onClick={onNext}>
                Finish Tour ✓
              </button>
            ) : state.canGoNext ? (
              <button type="button" className="mh-btn-primary mh-tour-btn" onClick={onNext}>
                Next →
              </button>
            ) : onContinueToNextStep ? (
              <button
                type="button"
                className="mh-btn-primary mh-tour-btn"
                onClick={onContinueToNextStep}
              >
                Continue to next step →
              </button>
            ) : (
              <span className="mh-tour-action-hint">Continue to next step →</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
