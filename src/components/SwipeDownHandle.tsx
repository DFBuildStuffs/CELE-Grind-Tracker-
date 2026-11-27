import React from 'react';

interface SwipeDownHandleProps extends React.HTMLAttributes<HTMLDivElement> {
  isLight?: boolean;
  label?: string;
}

export const SwipeDownHandle: React.FC<SwipeDownHandleProps> = ({
  isLight = false,
  label = 'Swipe down to close',
  className = '',
  ...props
}) => {
  return (
    <div
      {...props}
      className={`w-full pt-1 pb-2 flex flex-col items-center justify-center cursor-grab active:cursor-grabbing touch-none select-none group transition-opacity ${className}`}
      role="button"
      tabIndex={-1}
      aria-label={label}
      title={label}
    >
      <div
        className={`w-12 sm:w-14 h-1.5 rounded-full transition-all group-hover:scale-x-110 group-active:scale-95 ${
          isLight
            ? 'bg-[#ded7c8] group-hover:bg-amber-600/60 group-active:bg-amber-600'
            : 'bg-zinc-700 group-hover:bg-amber-500/60 group-active:bg-amber-500'
        }`}
      />
      <span className="sr-only">{label}</span>
    </div>
  );
};
