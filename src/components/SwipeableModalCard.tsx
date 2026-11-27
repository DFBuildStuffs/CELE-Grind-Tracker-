import React, { forwardRef } from 'react';
import { useSwipeDownToClose } from '../hooks/useSwipeDownToClose';
import { SwipeDownHandle } from './SwipeDownHandle';

export interface SwipeableModalCardProps extends React.HTMLAttributes<HTMLDivElement> {
  onClose: () => void;
  isLight?: boolean;
  threshold?: number;
  showHandle?: boolean;
  className?: string;
  children: React.ReactNode;
}

export const SwipeableModalCard = forwardRef<HTMLDivElement, SwipeableModalCardProps>(
  (
    {
      onClose,
      isLight = false,
      threshold = 85,
      showHandle = true,
      className = '',
      style,
      children,
      ...rest
    },
    forwardedRef
  ) => {
    const { cardRef, handleProps, cardStyle } = useSwipeDownToClose({
      onClose,
      threshold,
    });

    const setMergedRef = (node: HTMLDivElement | null) => {
      cardRef(node);
      if (typeof forwardedRef === 'function') {
        forwardedRef(node);
      } else if (forwardedRef) {
        (forwardedRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
      }
    };

    return (
      <div
        ref={setMergedRef}
        style={{ ...cardStyle, ...style }}
        className={`relative ${className}`}
        onClick={(e) => e.stopPropagation()}
        {...rest}
      >
        {showHandle && (
          <SwipeDownHandle
            isLight={isLight}
            {...handleProps}
          />
        )}
        {children}
      </div>
    );
  }
);

SwipeableModalCard.displayName = 'SwipeableModalCard';
