import React, { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isLightTheme, isNightTheme } from '../themes/themeConfig';

export const ScrollToTop: React.FC = () => {
  const { activeThemeId } = useApp();
  const [isVisible, setIsVisible] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const isLight = isLightTheme(activeThemeId);
  const isNight = isNightTheme(activeThemeId);

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      
      if (scrollY > 280) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }

      if (docHeight > 0) {
        setScrollProgress(Math.min(100, Math.round((scrollY / docHeight) * 100)));
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  return (
    <button
      onClick={scrollToTop}
      aria-label="Scroll to top of page"
      title={`Back to top (${scrollProgress}%)`}
      className={`fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-40 p-2.5 sm:p-3 rounded-2xl border shadow-xl backdrop-blur-md flex items-center justify-center transition-all duration-300 cursor-pointer ${
        isVisible
          ? 'opacity-100 translate-y-0 pointer-events-auto scale-100'
          : 'opacity-0 translate-y-4 pointer-events-none scale-90'
      } ${
        isLight
          ? 'bg-[#fdfbf7]/90 border-[#ded7c8] text-[#28231d] hover:bg-white hover:border-amber-600/60 shadow-stone-400/20'
          : isNight
          ? 'bg-zinc-950/90 border-zinc-800 text-white hover:border-amber-500/60 shadow-black'
          : 'bg-[#131317]/90 border-zinc-800 text-zinc-200 hover:text-white hover:border-amber-500/50 shadow-black/60'
      }`}
    >
      <div className="relative flex items-center justify-center">
        <ArrowUp className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-amber-500 transition-transform group-hover:-translate-y-0.5" />
      </div>
      <span className="sr-only">Scroll to top</span>
    </button>
  );
};
