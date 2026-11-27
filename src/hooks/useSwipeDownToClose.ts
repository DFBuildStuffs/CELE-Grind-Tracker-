import React, { useState, useRef, useCallback, useEffect, CSSProperties } from 'react';

export interface UseSwipeDownToCloseOptions {
  onClose: () => void;
  threshold?: number; // Minimum pixels to trigger close (default: 85px)
  velocityThreshold?: number; // Minimum downward velocity (default: 0.45 px/ms)
  enabled?: boolean;
}

export interface UseSwipeDownToCloseReturn {
  cardRef: (node: HTMLDivElement | null) => void;
  handleProps: {
    onTouchStart: (e: React.TouchEvent) => void;
    onTouchMove: (e: React.TouchEvent) => void;
    onTouchEnd: (e: React.TouchEvent) => void;
    onTouchCancel: (e: React.TouchEvent) => void;
    onPointerDown: (e: React.PointerEvent) => void;
    onPointerMove: (e: React.PointerEvent) => void;
    onPointerUp: (e: React.PointerEvent) => void;
    onPointerCancel: (e: React.PointerEvent) => void;
    style: CSSProperties;
  };
  cardStyle: CSSProperties;
  isDragging: boolean;
  isClosing: boolean;
  offsetY: number;
  reset: () => void;
}

export function useSwipeDownToClose({
  onClose,
  threshold = 85,
  velocityThreshold = 0.45,
  enabled = true,
}: UseSwipeDownToCloseOptions): UseSwipeDownToCloseReturn {
  const [offsetY, setOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const nodeRef = useRef<HTMLDivElement | null>(null);
  const startYRef = useRef(0);
  const startXRef = useRef(0);
  const currentYRef = useRef(0);
  const startTimeRef = useRef(0);
  const isTrackingRef = useRef(false);
  const isDirectHandleTouchRef = useRef(false);
  const hasTriggeredCloseRef = useRef(false);

  const reset = useCallback(() => {
    setOffsetY(0);
    setIsDragging(false);
    setIsClosing(false);
    isTrackingRef.current = false;
    isDirectHandleTouchRef.current = false;
    hasTriggeredCloseRef.current = false;
  }, []);

  const triggerClose = useCallback(() => {
    if (hasTriggeredCloseRef.current) return;
    hasTriggeredCloseRef.current = true;
    setIsClosing(true);
    setOffsetY(window.innerHeight || 600);
    setTimeout(() => {
      onClose();
      reset();
    }, 200);
  }, [onClose, reset]);

  const handleTouchStart = useCallback(
    (e: TouchEvent | React.TouchEvent, isFromHandle = false) => {
      if (!enabled || hasTriggeredCloseRef.current) return;
      const touch = e.touches[0];
      if (!touch) return;

      const target = e.target as HTMLElement | null;
      // Don't hijack if user taps inside an interactive form element (input, select, textarea)
      if (
        !isFromHandle &&
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      // If touching the modal body, only track if scrolled to top
      if (!isFromHandle && nodeRef.current && nodeRef.current.scrollTop > 5) {
        return;
      }

      startYRef.current = touch.clientY;
      startXRef.current = touch.clientX;
      currentYRef.current = touch.clientY;
      startTimeRef.current = Date.now();
      isTrackingRef.current = true;
      isDirectHandleTouchRef.current = isFromHandle;
    },
    [enabled]
  );

  const handleTouchMove = useCallback(
    (e: TouchEvent | React.TouchEvent) => {
      if (!isTrackingRef.current || hasTriggeredCloseRef.current) return;
      const touch = e.touches[0];
      if (!touch) return;

      const deltaY = touch.clientY - startYRef.current;
      const deltaX = touch.clientX - startXRef.current;

      // If horizontal gesture is dominant, do not treat as swipe-to-close
      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10) {
        isTrackingRef.current = false;
        setOffsetY(0);
        setIsDragging(false);
        return;
      }

      // If user is inside scrollable body and scrolled away from top, ignore
      if (!isDirectHandleTouchRef.current && nodeRef.current && nodeRef.current.scrollTop > 5) {
        isTrackingRef.current = false;
        setOffsetY(0);
        setIsDragging(false);
        return;
      }

      if (deltaY > 0) {
        // Downward drag
        currentYRef.current = touch.clientY;
        setIsDragging(true);
        setOffsetY(deltaY);
        // Prevent background bounce when dragging downward
        if (e.cancelable) {
          e.preventDefault();
        }
      } else {
        // Upward drag with rubber-band resistance
        const dampened = deltaY * 0.15;
        setOffsetY(dampened);
      }
    },
    []
  );

  const handleTouchEnd = useCallback(() => {
    if (!isTrackingRef.current || hasTriggeredCloseRef.current) return;
    isTrackingRef.current = false;
    setIsDragging(false);

    const deltaY = currentYRef.current - startYRef.current;
    const elapsedTime = Math.max(1, Date.now() - startTimeRef.current);
    const velocity = deltaY / elapsedTime;

    // Check if dragged past threshold or swiped fast enough
    if ((deltaY > threshold) || (deltaY > 40 && velocity > velocityThreshold)) {
      triggerClose();
    } else {
      // Snap back
      setOffsetY(0);
    }
  }, [threshold, velocityThreshold, triggerClose]);

  // Pointer event support for stylus and touch/mouse devices
  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!enabled || hasTriggeredCloseRef.current) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      startYRef.current = e.clientY;
      startXRef.current = e.clientX;
      currentYRef.current = e.clientY;
      startTimeRef.current = Date.now();
      isTrackingRef.current = true;
      isDirectHandleTouchRef.current = true;
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {}
    },
    [enabled]
  );

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isTrackingRef.current || hasTriggeredCloseRef.current) return;
    const deltaY = e.clientY - startYRef.current;
    const deltaX = e.clientX - startXRef.current;

    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 12) {
      isTrackingRef.current = false;
      setOffsetY(0);
      setIsDragging(false);
      return;
    }

    if (deltaY > 0) {
      currentYRef.current = e.clientY;
      setIsDragging(true);
      setOffsetY(deltaY);
    } else {
      setOffsetY(deltaY * 0.15);
    }
  }, []);

  const handlePointerUp = useCallback(() => {
    if (!isTrackingRef.current || hasTriggeredCloseRef.current) return;
    isTrackingRef.current = false;
    setIsDragging(false);

    const deltaY = currentYRef.current - startYRef.current;
    const elapsedTime = Math.max(1, Date.now() - startTimeRef.current);
    const velocity = deltaY / elapsedTime;

    if ((deltaY > threshold) || (deltaY > 40 && velocity > velocityThreshold)) {
      triggerClose();
    } else {
      setOffsetY(0);
    }
  }, [threshold, velocityThreshold, triggerClose]);

  // Attach card touch listeners to the outer container when scrolled to top
  const cardRef = useCallback(
    (node: HTMLDivElement | null) => {
      nodeRef.current = node;
      if (!node) return;

      const onTouchStart = (e: TouchEvent) => handleTouchStart(e, false);
      const onTouchMove = (e: TouchEvent) => handleTouchMove(e);
      const onTouchEnd = () => handleTouchEnd();

      node.addEventListener('touchstart', onTouchStart, { passive: true });
      node.addEventListener('touchmove', onTouchMove, { passive: false });
      node.addEventListener('touchend', onTouchEnd, { passive: true });
      node.addEventListener('touchcancel', onTouchEnd, { passive: true });

      return () => {
        node.removeEventListener('touchstart', onTouchStart);
        node.removeEventListener('touchmove', onTouchMove);
        node.removeEventListener('touchend', onTouchEnd);
        node.removeEventListener('touchcancel', onTouchEnd);
      };
    },
    [handleTouchStart, handleTouchMove, handleTouchEnd]
  );

  const cardStyle: CSSProperties = {
    transform: offsetY !== 0 ? `translate3d(0, ${offsetY}px, 0)` : undefined,
    opacity: isClosing
      ? 0
      : offsetY > 0
      ? Math.max(0.3, 1 - (offsetY / 400) * 0.6)
      : 1,
    transition: isDragging
      ? 'none'
      : isClosing
      ? 'transform 0.22s cubic-bezier(0.32, 1, 0.23, 1), opacity 0.22s ease-out'
      : 'transform 0.26s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.26s ease-out',
    willChange: isDragging || isClosing ? 'transform, opacity' : undefined,
  };

  const handleProps = {
    onTouchStart: (e: React.TouchEvent) => handleTouchStart(e, true),
    onTouchMove: handleTouchMove,
    onTouchEnd: handleTouchEnd,
    onTouchCancel: handleTouchEnd,
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: handlePointerUp,
    onPointerCancel: handlePointerUp,
    style: { touchAction: 'none' as const, userSelect: 'none' as const },
  };

  return {
    cardRef,
    handleProps,
    cardStyle,
    isDragging,
    isClosing,
    offsetY,
    reset,
  };
}
